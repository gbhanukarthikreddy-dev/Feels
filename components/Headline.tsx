import React, { useEffect } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/hooks/useTheme';
import type { HeadlineResult } from '@/lib/types';

interface HeadlineProps {
  topCaption: string;
  headline: HeadlineResult;
  bottomCaption: string;
  compact?: boolean;
}

interface HeadlineLineProps {
  text: string;
  index: number;
  color: string;
  fontSize: number;
  lineHeight: number;
  fontFamily: string;
  animationKey: string;
}

const HeadlineLine = React.memo(function HeadlineLine({
  text,
  index,
  color,
  fontSize,
  lineHeight,
  fontFamily,
  animationKey,
}: HeadlineLineProps) {
  const translateY = useSharedValue(26);
  const opacity = useSharedValue(0);

  useEffect(() => {
    translateY.value = 26;
    opacity.value = 0;
    const delay = index * 70;
    translateY.value = withDelay(
      delay,
      withSpring(0, { damping: 18, stiffness: 195, mass: 0.85 })
    );
    opacity.value = withDelay(delay, withTiming(1, { duration: 250 }));
  }, [animationKey, index, translateY, opacity]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View style={[styles.lineWrap, animStyle]}>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.48}
        maxFontSizeMultiplier={1.1}
        style={[
          styles.heroLine,
          {
            color,
            fontSize,
            lineHeight,
            fontFamily,
          },
        ]}
      >
        {text}
      </Text>
    </Animated.View>
  );
});

export const Headline = React.memo(function Headline({
  topCaption,
  headline,
  bottomCaption,
  compact = false,
}: HeadlineProps) {
  const { theme } = useTheme();
  const { width } = useWindowDimensions();

  const accentColor =
    headline.direction === 'warmer'
      ? headline.magnitude === 'little'
        ? theme.colors.warmerMild
        : theme.colors.warmer
      : headline.direction === 'cooler'
      ? theme.colors.cooler
      : theme.colors.same;

  // Big editorial condensed display size matching Swiss Paper & Thermo Wall
  const baseFontSize = Math.min(
    compact ? 74 : 112,
    Math.round(width * (compact ? 0.19 : 0.275))
  );
  const lineHeight = Math.round(baseFontSize * 0.94);

  return (
    <View style={styles.container}>
      <Text
        maxFontSizeMultiplier={1.15}
        style={[
          styles.caption,
          {
            color: theme.colors.textMuted,
            fontFamily: theme.typography.bodySemiBold,
          },
        ]}
      >
        {topCaption}
      </Text>

      <View style={styles.linesContainer}>
        {headline.lines.map((line, i) => (
          <HeadlineLine
            key={`${line}-${i}`}
            text={line}
            index={i}
            color={accentColor}
            fontSize={baseFontSize}
            lineHeight={lineHeight}
            fontFamily={theme.typography.displayFont}
            animationKey={headline.headline}
          />
        ))}
      </View>

      <Text
        maxFontSizeMultiplier={1.15}
        style={[
          styles.caption,
          styles.bottomCaption,
          {
            color: theme.colors.textMuted,
            fontFamily: theme.typography.bodySemiBold,
          },
        ]}
      >
        {bottomCaption}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  caption: {
    fontSize: 11,
    letterSpacing: 2.2,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  bottomCaption: {
    marginTop: 8,
  },
  linesContainer: {
    marginTop: 6,
    width: '100%',
    alignItems: 'center',
  },
  lineWrap: {
    width: '100%',
    alignItems: 'center',
  },
  heroLine: {
    textTransform: 'uppercase',
    textAlign: 'center',
    letterSpacing: 0.4,
    includeFontPadding: false,
  },
});
