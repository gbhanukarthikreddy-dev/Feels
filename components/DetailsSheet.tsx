import React, { useCallback } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  Extrapolation,
  FadeIn,
  LinearTransition,
  SharedValue,
  interpolate,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import {
  THEME_BORDER_TRIPLES,
  THEME_SURFACE_ELEVATED_TRIPLES,
  interpolateThemeColor,
} from '@/theme/ThemeContext';
import { FeedbackChoice, useAppStore } from '@/store/useAppStore';
import { ActivityTabs } from './ActivityTabs';
import { HourlyChart } from './HourlyChart';
import { formatDelta, formatSwing, formatTemp } from '@/lib/formatting';
import type { BestOutsideWindow, HourlyPoint, TimelineSlot } from '@/lib/types';

export interface DetailsSheetData {
  summary: string;
  timeline: TimelineSlot[];
  todayHours: HourlyPoint[];
  currentHour: number;
  swingF: number;
  todayLowF: number;
  todayHighF: number;
  peakHourLabel: string;
  bestOutside: BestOutsideWindow;
  hourlyRangeLabel?: string;
  conditionsMetaLabel?: string;
}

interface DetailsSheetProps {
  /** 0 = collapsed peek at bottom, 1 = expanded full sheet */
  progress: SharedValue<number>;
  data: DetailsSheetData | null;
}

const FEEDBACK_CHIPS: { value: FeedbackChoice; label: string }[] = [
  { value: 'colder', label: 'Colder' },
  { value: 'spot_on', label: 'Spot On' },
  { value: 'warmer', label: 'Warmer' },
];

export const DetailsSheet = React.memo(function DetailsSheet({
  progress,
  data,
}: DetailsSheetProps) {
  const { theme, themeProgress } = useTheme();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const unit = useAppStore((s) => s.unit);
  const activity = useAppStore((s) => s.activity);
  const setActivity = useAppStore((s) => s.setActivity);
  const lastFeedback = useAppStore((s) => s.lastFeedback);
  const personalOffsetF = useAppStore((s) => s.personalOffsetF);
  const recordFeedback = useAppStore((s) => s.recordFeedback);

  const sheetHeight = height - Math.max(insets.top + 8, 44);
  const peekHeight = 46 + insets.bottom;
  const maxTranslate = Math.max(100, sheetHeight - peekHeight);

  const panStart = React.useRef(0);

  const handleDragGesture = Gesture.Pan()
    .onBegin(() => {
      panStart.current = progress.value;
    })
    .onUpdate((e) => {
      const next = panStart.current - e.translationY / maxTranslate;
      progress.value = Math.max(0, Math.min(1, next));
    })
    .onEnd((e) => {
      const shouldOpen =
        e.velocityY < -400 || (e.velocityY <= 400 && progress.value > 0.42);
      progress.value = withSpring(shouldOpen ? 1 : 0, {
        damping: 22,
        stiffness: 210,
        mass: 0.85,
      });
    });

  const toggleSheet = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const next = progress.value > 0.5 ? 0 : 1;
    progress.value = withSpring(next, {
      damping: 22,
      stiffness: 210,
      mass: 0.85,
    });
  }, [progress]);

  const sheetAnimatedStyle = useAnimatedStyle(() => {
    const translateY = interpolate(
      progress.value,
      [0, 1],
      [maxTranslate, 0],
      Extrapolation.CLAMP
    );
    return {
      transform: [{ translateY }],
      backgroundColor: interpolateThemeColor(
        themeProgress.value,
        THEME_SURFACE_ELEVATED_TRIPLES
      ),
      borderColor: interpolateThemeColor(
        themeProgress.value,
        THEME_BORDER_TRIPLES
      ),
    };
  }, [maxTranslate]);

  const contentOpacityStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0.05, 0.35], [0, 1], Extrapolation.CLAMP),
  }));

  const handleFeedback = useCallback(
    (choice: FeedbackChoice) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      recordFeedback(choice);
    },
    [recordFeedback]
  );

  const handleNavigate = useCallback(
    (route: '/hourly' | '/forecast' | '/conditions' | '/nationwide') => {
      Haptics.selectionAsync();
      router.push(route);
    },
    [router]
  );

  const navRows: {
    route: '/hourly' | '/forecast' | '/conditions' | '/nationwide';
    title: string;
    subtitle: string;
    meta?: string;
    icon: keyof typeof Ionicons.glyphMap;
  }[] = [
    {
      route: '/hourly',
      title: 'Hourly Curve',
      subtitle: 'Today vs. yesterday',
      meta: data?.hourlyRangeLabel,
      icon: 'trending-up-outline',
    },
    {
      route: '/forecast',
      title: '7-Day Forecast',
      subtitle: 'Compare the week ahead',
      meta: '7 days',
      icon: 'calendar-outline',
    },
    {
      route: '/conditions',
      title: 'Conditions',
      subtitle: 'Wind, humidity & dew point',
      meta: data?.conditionsMetaLabel,
      icon: 'water-outline',
    },
    {
      route: '/nationwide',
      title: 'Nationwide Shifts',
      subtitle: 'Biggest 24-hour temperature swings',
      icon: 'globe-outline',
    },
  ];

  return (
    <Animated.View
      style={[styles.sheet, { height: sheetHeight }, sheetAnimatedStyle]}
    >
      {/* Draggable Handle Header */}
      <GestureDetector gesture={handleDragGesture}>
        <Pressable onPress={toggleSheet} style={styles.handleArea}>
          <View
            style={[
              styles.handleBar,
              { backgroundColor: theme.colors.sheetHandle },
            ]}
          />
          <Text
            style={[
              styles.peekLabel,
              {
                color: theme.colors.textMuted,
                fontFamily: theme.typography.bodySemiBold,
              },
            ]}
          >
            SWIPE UP FOR TIMELINE &amp; DETAILS
          </Text>
        </Pressable>
      </GestureDetector>

      <Animated.View style={[styles.bodyWrap, contentOpacityStyle]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(36, insets.bottom + 24) },
          ]}
        >
          {/* Activity Tabs */}
          <ActivityTabs value={activity} onChange={setActivity} />

          {/* Natural-language summary */}
          {data && (
            <Animated.View
              key={`${activity}-${data.summary}`}
              entering={FadeIn.duration(220)}
              layout={LinearTransition.springify().damping(18)}
              style={styles.summaryRow}
            >
              <Text
                style={[
                  styles.summaryText,
                  {
                    color: theme.colors.textPrimary,
                    fontFamily: theme.typography.bodyRegular,
                  },
                ]}
              >
                {data.summary}
              </Text>
            </Animated.View>
          )}

          {/* Today's Timeline Card (matches Panels 2 & 3) */}
          {data && (
            <View
              style={[
                styles.timelineCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radii.lg,
                },
              ]}
            >
              <Text
                style={[
                  styles.cardEyebrow,
                  {
                    color: theme.colors.textMuted,
                    fontFamily: theme.typography.bodyBold,
                  },
                ]}
              >
                TODAY&apos;S TIMELINE
              </Text>

              <View style={styles.timelineCols}>
                {data.timeline.map((slot) => (
                  <View key={slot.label} style={styles.timelineCol}>
                    <View style={styles.slotHeader}>
                      <Text
                        style={[
                          styles.slotLabel,
                          {
                            color: theme.colors.textMuted,
                            fontFamily: theme.typography.bodyBold,
                          },
                        ]}
                      >
                        {slot.label.toUpperCase()}
                      </Text>
                      <Text
                        style={[
                          styles.slotTime,
                          {
                            color: theme.colors.textMuted,
                            fontFamily: theme.typography.bodyMedium,
                          },
                        ]}
                      >
                        {slot.hourLabel}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.slotTemp,
                        {
                          color: theme.colors.textPrimary,
                          fontFamily: theme.typography.bodyBold,
                        },
                      ]}
                    >
                      {formatTemp(slot.feelsLikeF, unit)}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.slotClothing,
                        {
                          color: theme.colors.textSecondary,
                          fontFamily: theme.typography.bodyRegular,
                        },
                      ]}
                    >
                      {slot.clothing}
                    </Text>
                  </View>
                ))}
              </View>

              <View style={styles.chartWrap}>
                <HourlyChart
                  hours={data.todayHours}
                  currentHour={data.currentHour}
                  height={58}
                />
              </View>
            </View>
          )}

          {/* Side-by-side Info Cards: DRESS IN LAYERS & BEST OUTSIDE */}
          {data && (
            <View style={styles.twoColRow}>
              <View
                style={[
                  styles.miniCard,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                    borderRadius: theme.radii.lg,
                  },
                ]}
              >
                <View style={styles.miniEyebrowRow}>
                  <Ionicons
                    name="layers-outline"
                    size={12}
                    color={theme.colors.warmerMild}
                  />
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.miniEyebrow,
                      {
                        color: theme.colors.warmerMild,
                        fontFamily: theme.typography.bodyBold,
                      },
                    ]}
                  >
                    DRESS IN LAYERS
                  </Text>
                </View>
                <Text
                  style={[
                    styles.miniTitle,
                    {
                      color: theme.colors.textPrimary,
                      fontFamily: theme.typography.bodyBold,
                    },
                  ]}
                >
                  {formatSwing(data.swingF, unit)} swing today
                </Text>
                <Text
                  style={[
                    styles.miniSub,
                    {
                      color: theme.colors.textSecondary,
                      fontFamily: theme.typography.bodyRegular,
                    },
                  ]}
                >
                  {formatTemp(data.todayLowF, unit)} to{' '}
                  {formatTemp(data.todayHighF, unit)} by {data.peakHourLabel}
                </Text>
              </View>

              <View
                style={[
                  styles.miniCard,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                    borderRadius: theme.radii.lg,
                  },
                ]}
              >
                <View style={styles.miniEyebrowRow}>
                  <Ionicons name="sunny-outline" size={12} color="#2E9E6B" />
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.miniEyebrow,
                      {
                        color: '#2E9E6B',
                        fontFamily: theme.typography.bodyBold,
                      },
                    ]}
                  >
                    BEST OUTSIDE
                  </Text>
                </View>
                <Text
                  style={[
                    styles.miniTitle,
                    {
                      color: theme.colors.textPrimary,
                      fontFamily: theme.typography.bodyBold,
                    },
                  ]}
                >
                  {data.bestOutside.windowLabel}
                </Text>
                <Text
                  numberOfLines={2}
                  style={[
                    styles.miniSub,
                    {
                      color: theme.colors.textSecondary,
                      fontFamily: theme.typography.bodyRegular,
                    },
                  ]}
                >
                  Feels {formatTemp(data.bestOutside.avgFeelsLikeF, unit)} ·{' '}
                  {data.bestOutside.reason.toLowerCase()}
                </Text>
              </View>
            </View>
          )}

          {/* Inline "Feel right?" feedback row (matches Panels 2 & 3) */}
          <View style={styles.feedbackRow}>
            <View>
              <Text
                style={[
                  styles.feedbackLabel,
                  {
                    color: theme.colors.textSecondary,
                    fontFamily: theme.typography.bodyMedium,
                  },
                ]}
              >
                Feel right?
              </Text>
              {personalOffsetF !== 0 && (
                <Text
                  style={[
                    styles.offsetCaption,
                    {
                      color: theme.colors.textMuted,
                      fontFamily: theme.typography.bodyRegular,
                    },
                  ]}
                >
                  Offset {formatDelta(personalOffsetF, unit)}
                </Text>
              )}
            </View>

            <View style={styles.chipRow}>
              {FEEDBACK_CHIPS.map((chip) => {
                const isSelected = lastFeedback?.choice === chip.value;
                return (
                  <Pressable
                    key={chip.value}
                    onPress={() => handleFeedback(chip.value)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: isSelected
                          ? theme.colors.warmerSoft
                          : 'transparent',
                        borderColor: isSelected
                          ? theme.colors.warmer
                          : theme.colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipLabel,
                        {
                          color: isSelected
                            ? theme.colors.textPrimary
                            : theme.colors.textSecondary,
                          fontFamily: isSelected
                            ? theme.typography.bodySemiBold
                            : theme.typography.bodyMedium,
                        },
                      ]}
                    >
                      {chip.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Navigation List Rows with right-aligned live meta values */}
          <View
            style={[
              styles.navList,
              {
                borderTopColor: theme.colors.border,
              },
            ]}
          >
            {navRows.map((row, idx) => (
              <Pressable
                key={row.route}
                onPress={() => handleNavigate(row.route)}
                style={({ pressed }) => [
                  styles.navRow,
                  idx < navRows.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: theme.colors.border,
                  },
                  pressed && { opacity: 0.65 },
                ]}
              >
                <Ionicons
                  name={row.icon}
                  size={18}
                  color={theme.colors.textMuted}
                  style={styles.navIcon}
                />
                <View style={styles.navTextWrap}>
                  <Text
                    style={[
                      styles.navTitle,
                      {
                        color: theme.colors.textPrimary,
                        fontFamily: theme.typography.bodySemiBold,
                      },
                    ]}
                  >
                    {row.title}
                  </Text>
                  <Text
                    style={[
                      styles.navSubtitle,
                      {
                        color: theme.colors.textMuted,
                        fontFamily: theme.typography.bodyRegular,
                      },
                    ]}
                  >
                    {row.subtitle}
                  </Text>
                </View>

                {row.meta ? (
                  <Text
                    style={[
                      styles.navMeta,
                      {
                        color: theme.colors.textSecondary,
                        fontFamily: theme.typography.bodyMedium,
                      },
                    ]}
                  >
                    {row.meta}
                  </Text>
                ) : null}

                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={theme.colors.textMuted}
                />
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </Animated.View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    elevation: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
  },
  handleArea: {
    paddingTop: 9,
    paddingBottom: 10,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    marginBottom: 6,
  },
  peekLabel: {
    fontSize: 9.5,
    letterSpacing: 1.5,
  },
  bodyWrap: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 2,
    gap: 14,
  },
  summaryRow: {
    paddingHorizontal: 2,
  },
  summaryText: {
    fontSize: 14.5,
    lineHeight: 21,
  },
  timelineCard: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
  },
  cardEyebrow: {
    fontSize: 10,
    letterSpacing: 1.4,
    marginBottom: 10,
  },
  timelineCols: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  timelineCol: {
    flex: 1,
  },
  slotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  slotLabel: {
    fontSize: 9.5,
    letterSpacing: 0.8,
  },
  slotTime: {
    fontSize: 9.5,
  },
  slotTemp: {
    fontSize: 21,
    marginTop: 3,
    letterSpacing: -0.5,
  },
  slotClothing: {
    fontSize: 10.5,
    marginTop: 2,
  },
  chartWrap: {
    marginTop: 2,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  miniCard: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 13,
  },
  miniEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 6,
  },
  miniEyebrow: {
    fontSize: 9.5,
    letterSpacing: 1.1,
  },
  miniTitle: {
    fontSize: 15.5,
    letterSpacing: -0.2,
  },
  miniSub: {
    fontSize: 11,
    lineHeight: 15,
    marginTop: 3,
  },
  feedbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
    gap: 10,
  },
  feedbackLabel: {
    fontSize: 13,
  },
  offsetCaption: {
    fontSize: 10,
    marginTop: 1,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chipLabel: {
    fontSize: 12,
  },
  navList: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 12,
  },
  navIcon: {
    width: 22,
  },
  navTextWrap: {
    flex: 1,
  },
  navTitle: {
    fontSize: 14.5,
  },
  navSubtitle: {
    fontSize: 11.5,
    marginTop: 1,
  },
  navMeta: {
    fontSize: 12,
    marginRight: 2,
  },
});
