import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BackHandler,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import {
  THEME_BG_TRIPLES,
  interpolateThemeColor,
} from '@/theme/ThemeContext';
import { useAppStore } from '@/store/useAppStore';
import { useWeather } from '@/hooks/useWeather';
import { useFeelsLikeDelta } from '@/hooks/useFeelsLikeDelta';
import { Headline } from '@/components/Headline';
import { AnimatedNumber } from '@/components/AnimatedNumber';
import { TempBar } from '@/components/TempBar';
import { SegmentedControl } from '@/components/SegmentedControl';
import { SkeletonShimmer } from '@/components/SkeletonShimmer';
import { DetailsSheet, DetailsSheetData } from '@/components/DetailsSheet';
import { CitySearchSheet } from '@/components/CitySearchSheet';
import { SettingsSheet } from '@/components/SettingsSheet';
import { SharePosterSheet } from '@/components/SharePosterSheet';
import {
  convertTemp,
  formatDelta,
  formatTemp,
  formatUpdatedTime,
  formatWind,
} from '@/lib/formatting';

export default function HomeScreen() {
  const { theme, themeProgress } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  const unit = useAppStore((s) => s.unit);
  const activity = useAppStore((s) => s.activity);
  const compareTarget = useAppStore((s) => s.compareTarget);
  const setCompareTarget = useAppStore((s) => s.setCompareTarget);
  const compareMode = useAppStore((s) => s.compareMode);
  const setCompareMode = useAppStore((s) => s.setCompareMode);

  const { data: weather, isLoading, isError, refetch, city } = useWeather();
  const computed = useFeelsLikeDelta(weather);

  const [citySheetOpen, setCitySheetOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  // 0 = Home focused, 1 = Details sheet expanded
  const sheetProgress = useSharedValue(0);
  const swipeStart = React.useRef(0);

  // Swipe up OR pull down on Home reveals Details sheet smoothly via Reanimated
  const homeSwipeGesture = Gesture.Pan()
    .activeOffsetY([-18, 18])
    .failOffsetX([-20, 20])
    .onBegin(() => {
      swipeStart.current = sheetProgress.value;
    })
    .onUpdate((e) => {
      const distance = Math.abs(e.translationY);
      const next = Math.min(1, swipeStart.current + distance / (height * 0.45));
      sheetProgress.value = next;
    })
    .onEnd((e) => {
      const shouldOpen =
        Math.abs(e.velocityY) > 450 || sheetProgress.value > 0.25;
      sheetProgress.value = withSpring(shouldOpen ? 1 : 0, {
        damping: 22,
        stiffness: 210,
        mass: 0.85,
      });
    });

  const openDetails = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    sheetProgress.value = withSpring(1, {
      damping: 22,
      stiffness: 210,
      mass: 0.85,
    });
  }, [sheetProgress]);

  // Android system Back button collapses DetailsSheet back to Home hero instead of exiting
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (sheetProgress.value > 0.15) {
        sheetProgress.value = withSpring(0, {
          damping: 22,
          stiffness: 210,
          mass: 0.85,
        });
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [sheetProgress]);

  const rootBgStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateThemeColor(
      themeProgress.value,
      THEME_BG_TRIPLES
    ),
  }));

  const homeContentStyle = useAnimatedStyle(() => {
    const scale = interpolate(
      sheetProgress.value,
      [0, 1],
      [1, 0.94],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      sheetProgress.value,
      [0, 0.8],
      [1, 0.4],
      Extrapolation.CLAMP
    );
    return {
      transform: [{ scale }],
      opacity,
    };
  });

  const detailsData = useMemo<DetailsSheetData | null>(() => {
    if (!computed) return null;
    return {
      summary: computed.summary,
      timeline: computed.timeline,
      todayHours: computed.todayHours,
      currentHour: computed.current.hour,
      swingF: computed.swingF,
      todayLowF: computed.todayLowF,
      todayHighF: computed.todayHighF,
      peakHourLabel: computed.peakHourLabel,
      bestOutside: computed.bestOutside,
      hourlyRangeLabel: `${formatTemp(computed.todayLowF, unit)} – ${formatTemp(
        computed.todayHighF,
        unit
      )}`,
      conditionsMetaLabel: `${formatWind(
        computed.current.windSpeedMph,
        unit
      )} · ${Math.round(computed.current.humidity)}%`,
    };
  }, [computed, unit]);

  const deltaAccentColor = useMemo(() => {
    if (!computed) return theme.colors.textSecondary;
    if (computed.headline.direction === 'warmer') {
      return computed.headline.magnitude === 'little'
        ? theme.colors.warmerMild
        : theme.colors.warmer;
    }
    if (computed.headline.direction === 'cooler') {
      return theme.colors.cooler;
    }
    return theme.colors.same;
  }, [computed, theme]);

  const cityHeaderText = useMemo(() => {
    if (city.admin1 && city.admin1.toLowerCase() !== city.name.toLowerCase()) {
      const shortAdmin = city.admin1.length <= 3 ? city.admin1 : city.admin1.slice(0, 14);
      return `${city.name}, ${shortAdmin}`.toUpperCase();
    }
    return city.name.toUpperCase();
  }, [city]);

  const handleToggleCompareTarget = useCallback(
    (target: 'yesterday' | 'tomorrow') => {
      if (target !== compareTarget) {
        Haptics.selectionAsync();
        setCompareTarget(target);
      }
    },
    [compareTarget, setCompareTarget]
  );

  return (
    <Animated.View style={[styles.root, rootBgStyle]}>
      <LinearGradient
        colors={theme.colors.backgroundGradient}
        locations={[0, 0.45, 1]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <GestureDetector gesture={homeSwipeGesture}>
        <Animated.View
          style={[
            styles.homeContainer,
            {
              paddingTop: insets.top + 10,
              paddingBottom: insets.bottom + 64,
            },
            homeContentStyle,
          ]}
        >
          {/* TOP BAR (matches Swiss Paper editorial header) */}
          <View style={styles.topBar}>
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                setCitySheetOpen(true);
              }}
              style={styles.cityTrigger}
              hitSlop={8}
            >
              <View style={styles.cityTitleRow}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.cityName,
                    {
                      color: theme.colors.textPrimary,
                      fontFamily: theme.typography.bodyBold,
                    },
                  ]}
                >
                  {cityHeaderText}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={14}
                  color={theme.colors.textSecondary}
                />
              </View>
              <View style={styles.updatedRow}>
                <Ionicons
                  name="refresh"
                  size={10}
                  color={theme.colors.textMuted}
                />
                <Text
                  style={[
                    styles.updatedCaption,
                    {
                      color: theme.colors.textMuted,
                      fontFamily: theme.typography.bodyMedium,
                    },
                  ]}
                >
                  {weather
                    ? `Updated ${formatUpdatedTime(weather.fetchedAt)}`
                    : isError
                    ? 'Offline · Tap to retry'
                    : 'Updating...'}
                </Text>
              </View>
            </Pressable>

            {/* Grouped pill icon bar matching Panel 1 */}
            <View
              style={[
                styles.actionPill,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <Pressable
                onPress={openDetails}
                style={styles.pillIconBtn}
                accessibilityLabel="Expand details"
                hitSlop={4}
              >
                <Ionicons
                  name="expand-outline"
                  size={16}
                  color={theme.colors.textPrimary}
                />
              </Pressable>
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setShareOpen(true);
                }}
                style={styles.pillIconBtn}
                accessibilityLabel="Share weather poster"
                hitSlop={4}
              >
                <Ionicons
                  name="share-outline"
                  size={16}
                  color={theme.colors.textPrimary}
                />
              </Pressable>
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync();
                  setSettingsOpen(true);
                }}
                style={styles.pillIconBtn}
                accessibilityLabel="Open settings"
                hitSlop={4}
              >
                <Ionicons
                  name="options-outline"
                  size={16}
                  color={theme.colors.textPrimary}
                />
              </Pressable>
            </View>
          </View>

          {/* CENTER HERO */}
          <View style={styles.heroArea}>
            {isLoading && !computed ? (
              <View style={styles.heroSkeleton}>
                <SkeletonShimmer width={130} height={12} borderRadius={6} />
                <SkeletonShimmer width="82%" height={84} borderRadius={14} />
                <SkeletonShimmer width="76%" height={84} borderRadius={14} />
                <SkeletonShimmer width={180} height={12} borderRadius={6} />
              </View>
            ) : computed ? (
              <Headline
                topCaption={computed.topCaption}
                headline={computed.headline}
                bottomCaption={computed.comparisonCaption}
              />
            ) : (
              <Pressable onPress={() => refetch()} style={styles.errorBox}>
                <Text
                  style={[
                    styles.errorHeading,
                    {
                      color: theme.colors.textPrimary,
                      fontFamily: theme.typography.displayFont,
                    },
                  ]}
                >
                  OFFLINE
                </Text>
                <Text
                  style={[
                    styles.errorSub,
                    {
                      color: theme.colors.textSecondary,
                      fontFamily: theme.typography.bodyRegular,
                    },
                  ]}
                >
                  Could not load forecast. Tap to try again.
                </Text>
              </Pressable>
            )}
          </View>

          {/* BOTTOM SECTION */}
          <View style={styles.bottomSection}>
            {/* Centered Compare today to toggle */}
            <View style={styles.compareBlock}>
              <Text
                style={[
                  styles.compareLabel,
                  {
                    color: theme.colors.textMuted,
                    fontFamily: theme.typography.bodyMedium,
                  },
                ]}
              >
                Compare today to:
              </Text>
              <View style={styles.compareToggles}>
                {(['yesterday', 'tomorrow'] as const).map((target) => {
                  const active = compareTarget === target;
                  return (
                    <Pressable
                      key={target}
                      onPress={() => handleToggleCompareTarget(target)}
                      style={styles.comparePill}
                      hitSlop={8}
                    >
                      <View
                        style={[
                          styles.compareDot,
                          {
                            backgroundColor: active
                              ? deltaAccentColor
                              : theme.colors.borderStrong,
                          },
                        ]}
                      />
                      <Text
                        style={[
                          styles.compareOptionText,
                          {
                            color: active
                              ? theme.colors.textPrimary
                              : theme.colors.textMuted,
                            fontFamily: active
                              ? theme.typography.bodySemiBold
                              : theme.typography.bodyMedium,
                          },
                        ]}
                      >
                        {target === 'yesterday' ? 'Yesterday' : 'Tomorrow'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Feels-like readout + Actual + Right-aligned Delta, Condition & Clothing */}
            {isLoading && !computed ? (
              <View style={{ gap: 12 }}>
                <SkeletonShimmer width="100%" height={72} borderRadius={14} />
                <SkeletonShimmer width="100%" height={18} borderRadius={8} />
              </View>
            ) : computed ? (
              <>
                <View style={styles.metricsRow}>
                  <View style={styles.tempBlock}>
                    <Text
                      style={[
                        styles.feelsLabel,
                        {
                          color: theme.colors.textMuted,
                          fontFamily: theme.typography.bodyBold,
                        },
                      ]}
                    >
                      FEELS LIKE
                      {activity !== 'casual' ? (
                        <Text style={{ color: deltaAccentColor }}>
                          {` · ${activity.toUpperCase()}`}
                        </Text>
                      ) : null}
                    </Text>

                    <AnimatedNumber
                      value={convertTemp(computed.activeFeelsF, unit)}
                      suffix="°"
                      style={[
                        styles.bigTemp,
                        {
                          color: theme.colors.textPrimary,
                          fontFamily: theme.typography.bodyBold,
                        },
                      ]}
                    />

                    <Text
                      style={[
                        styles.actualText,
                        {
                          color: theme.colors.textMuted,
                          fontFamily: theme.typography.bodyMedium,
                        },
                      ]}
                    >
                      Actual {formatTemp(computed.actualTempF, unit)}
                    </Text>
                  </View>

                  <View style={styles.tagsBlock}>
                    <Text
                      style={[
                        styles.deltaText,
                        {
                          color: deltaAccentColor,
                          fontFamily: theme.typography.bodyBold,
                        },
                      ]}
                    >
                      {formatDelta(computed.deltaF, unit)}
                    </Text>
                    <Text
                      style={[
                        styles.conditionLabel,
                        {
                          color: theme.colors.textMuted,
                          fontFamily: theme.typography.bodyBold,
                        },
                      ]}
                    >
                      {computed.conditionLabel}
                    </Text>
                    <Text
                      numberOfLines={2}
                      style={[
                        styles.clothingText,
                        {
                          color: deltaAccentColor,
                          fontFamily: theme.typography.bodyBold,
                        },
                      ]}
                    >
                      {computed.clothing.tag}
                    </Text>
                  </View>
                </View>

                {/* Clean 5-zone Skia Gradient Temperature Bar */}
                <TempBar
                  currentFeelsF={computed.activeFeelsF}
                  referenceFeelsF={computed.referenceFeelsF}
                  unit={unit}
                />
              </>
            ) : null}

            {/* Segmented Control: SAME TIME vs HIGH */}
            <SegmentedControl
              variant="solid"
              value={compareMode}
              onChange={setCompareMode}
              options={[
                { value: 'sameTime', label: 'SAME TIME' },
                { value: 'high', label: 'HIGH' },
              ]}
            />
          </View>
        </Animated.View>
      </GestureDetector>

      {/* SCREEN 2: DRAGGABLE DETAILS SHEET */}
      <DetailsSheet progress={sheetProgress} data={detailsData} />

      {/* MODALS / SHEETS */}
      <CitySearchSheet
        visible={citySheetOpen}
        onClose={() => setCitySheetOpen(false)}
      />
      <SettingsSheet
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
      <SharePosterSheet
        visible={shareOpen}
        onClose={() => setShareOpen(false)}
        city={cityHeaderText}
        computed={computed}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  homeContainer: {
    flex: 1,
    paddingHorizontal: 22,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  cityTrigger: {
    flex: 1,
  },
  cityTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cityName: {
    fontSize: 13,
    letterSpacing: 1.1,
  },
  updatedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  updatedCaption: {
    fontSize: 10.5,
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: 6,
    height: 34,
    gap: 2,
  },
  pillIconBtn: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
  },
  heroArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 10,
  },
  heroSkeleton: {
    width: '100%',
    alignItems: 'center',
    gap: 12,
  },
  errorBox: {
    alignItems: 'center',
    gap: 8,
  },
  errorHeading: {
    fontSize: 56,
  },
  errorSub: {
    fontSize: 14,
  },
  bottomSection: {
    gap: 12,
  },
  compareBlock: {
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  compareLabel: {
    fontSize: 11,
  },
  compareToggles: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  comparePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  compareDot: {
    width: 5.5,
    height: 5.5,
    borderRadius: 3,
  },
  compareOptionText: {
    fontSize: 12,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  tempBlock: {
    flexShrink: 0,
  },
  feelsLabel: {
    fontSize: 10,
    letterSpacing: 1.4,
    marginBottom: 2,
  },
  bigTemp: {
    fontSize: 52,
    lineHeight: 56,
    letterSpacing: -2,
    minWidth: 72,
  },
  actualText: {
    fontSize: 11.5,
    marginTop: 2,
  },
  tagsBlock: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    gap: 4,
    paddingBottom: 2,
  },
  deltaText: {
    fontSize: 15,
    letterSpacing: -0.2,
  },
  conditionLabel: {
    fontSize: 10,
    letterSpacing: 1.2,
  },
  clothingText: {
    fontSize: 10,
    letterSpacing: 1.0,
    textAlign: 'right',
    maxWidth: 190,
  },
});
