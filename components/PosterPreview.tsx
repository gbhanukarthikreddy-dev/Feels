import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { THEMES, ThemeName } from '@/theme/tokens';
import type { HeadlineResult, TempUnit } from '@/lib/types';
import { formatDelta, formatTemp } from '@/lib/formatting';

export type PosterFormat = 'story' | 'square';

export interface PosterData {
  city: string;
  topCaption: string;
  headline: HeadlineResult;
  comparisonCaption: string;
  feelsLikeF: number;
  referenceFeelsF: number;
  actualTempF: number;
  deltaF: number;
  conditionLabel: string;
  clothingTag: string;
  unit: TempUnit;
}

interface PosterPreviewProps {
  data: PosterData;
  format: PosterFormat;
  posterTheme: ThemeName;
  captureRef?: React.RefObject<React.ComponentRef<typeof View> | null>;
}

const MIN_TEMP_F = 5;
const MAX_TEMP_F = 104;

export const PosterPreview = React.memo(function PosterPreview({
  data,
  format,
  posterTheme,
  captureRef,
}: PosterPreviewProps) {
  const t = THEMES[posterTheme];
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  useEffect(() => {
    scale.value = withSequence(
      withTiming(0.95, { duration: 100 }),
      withSpring(1, { damping: 16, stiffness: 220 })
    );
    opacity.value = withSequence(
      withTiming(0.7, { duration: 85 }),
      withTiming(1, { duration: 170 })
    );
  }, [format, posterTheme, scale, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const isStory = format === 'story';
  const cardWidth = isStory ? 204 : 254;
  const cardHeight = isStory ? 362 : 254;

  const accentColor =
    data.headline.direction === 'warmer'
      ? data.headline.magnitude === 'little'
        ? t.colors.warmerMild
        : t.colors.warmer
      : data.headline.direction === 'cooler'
      ? t.colors.cooler
      : t.colors.same;

  const markerLeftPct = Math.max(
    4,
    Math.min(96, ((data.feelsLikeF - MIN_TEMP_F) / (MAX_TEMP_F - MIN_TEMP_F)) * 100)
  );
  const markerColor = posterTheme === 'swissPaper' ? '#12151C' : '#FFFFFF';

  return (
    <Animated.View style={[styles.outerWrap, animatedStyle]}>
      <View style={styles.shadowWrap}>
        <View
          ref={captureRef}
          collapsable={false}
          style={[
            styles.poster,
            {
              width: cardWidth,
              height: cardHeight,
              backgroundColor: t.colors.background,
              borderColor: t.colors.border,
            },
          ]}
        >
          <LinearGradient
            colors={t.colors.backgroundGradient}
            locations={[0, 0.5, 1]}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={StyleSheet.absoluteFill}
          />

          {/* Top city header */}
          <View style={styles.topRow}>
            <Text
              numberOfLines={1}
              style={[
                styles.city,
                {
                  color: t.colors.textPrimary,
                  fontFamily: t.typography.bodyBold,
                },
              ]}
            >
              {data.city}
            </Text>
            <Text
              style={[
                styles.cond,
                {
                  color: accentColor,
                  fontFamily: t.typography.bodyBold,
                },
              ]}
            >
              {data.conditionLabel}
            </Text>
          </View>

          {/* Center typographic headline (centered like Panel 5) */}
          <View style={styles.center}>
            <Text
              style={[
                styles.caption,
                {
                  color: t.colors.textMuted,
                  fontFamily: t.typography.bodySemiBold,
                },
              ]}
            >
              {data.topCaption}
            </Text>
            <View style={styles.lines}>
              {data.headline.lines.map((line, i) => (
                <Text
                  key={`${line}-${i}`}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.45}
                  style={[
                    styles.heroText,
                    {
                      color: accentColor,
                      fontFamily: t.typography.displayFont,
                      fontSize: isStory ? 44 : 38,
                      lineHeight: isStory ? 42 : 36,
                    },
                  ]}
                >
                  {line}
                </Text>
              ))}
            </View>
            <Text
              style={[
                styles.caption,
                {
                  color: t.colors.textMuted,
                  fontFamily: t.typography.bodySemiBold,
                  marginTop: 4,
                },
              ]}
            >
              {data.comparisonCaption}
            </Text>
          </View>

          {/* Bottom readout + mini spectrum bar */}
          <View style={styles.footer}>
            <View style={styles.footerRow}>
              <Text
                style={[
                  styles.bigTemp,
                  {
                    color: t.colors.textPrimary,
                    fontFamily: t.typography.bodyBold,
                  },
                ]}
              >
                {formatTemp(data.feelsLikeF, data.unit)}
              </Text>
              <View style={styles.footerRight}>
                <Text
                  style={[
                    styles.delta,
                    {
                      color: accentColor,
                      fontFamily: t.typography.bodyBold,
                    },
                  ]}
                >
                  {formatDelta(data.deltaF, data.unit)}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.clothing,
                    {
                      color: t.colors.textMuted,
                      fontFamily: t.typography.bodyBold,
                    },
                  ]}
                >
                  {data.clothingTag}
                </Text>
              </View>
            </View>

            {/* Mini spectrum bar */}
            <View style={styles.miniBarWrap}>
              <LinearGradient
                colors={['#7A63E6', '#67A5F5', '#C7CCD6', '#F4C453', '#E8614E']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.miniBar}
              />
              <View
                style={[
                  styles.miniMarker,
                  {
                    left: `${markerLeftPct}%`,
                    backgroundColor: markerColor,
                  },
                ]}
              />
            </View>
          </View>
        </View>
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  outerWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  shadowWrap: {
    borderRadius: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 10,
  },
  poster: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  city: {
    fontSize: 8.5,
    letterSpacing: 1.1,
    flex: 1,
  },
  cond: {
    fontSize: 8,
    letterSpacing: 1.0,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  caption: {
    fontSize: 7.5,
    letterSpacing: 1.6,
    textAlign: 'center',
  },
  lines: {
    marginTop: 4,
    width: '100%',
    alignItems: 'center',
  },
  heroText: {
    textTransform: 'uppercase',
    textAlign: 'center',
    includeFontPadding: false,
  },
  footer: {
    gap: 8,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  bigTemp: {
    fontSize: 28,
    lineHeight: 30,
    letterSpacing: -1,
  },
  footerRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  delta: {
    fontSize: 10,
  },
  clothing: {
    fontSize: 7,
    letterSpacing: 0.8,
    marginTop: 1,
  },
  miniBarWrap: {
    height: 10,
    justifyContent: 'center',
    position: 'relative',
  },
  miniBar: {
    height: 4,
    borderRadius: 2,
    width: '100%',
  },
  miniMarker: {
    position: 'absolute',
    width: 2.5,
    height: 9,
    borderRadius: 1.25,
    marginLeft: -1.25,
  },
});
