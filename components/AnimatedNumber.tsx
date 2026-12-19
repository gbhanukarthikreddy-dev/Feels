import React, { useEffect } from 'react';
import { StyleProp, StyleSheet, TextInput, TextStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

Animated.addWhitelistedNativeProps({ text: true });

interface AnimatedNumberProps {
  value: number;
  suffix?: string;
  prefix?: string;
  decimals?: number;
  style?: StyleProp<TextStyle>;
  duration?: number;
}

/**
 * Counts up/down smoothly on the UI thread via Reanimated shared values
 * without triggering React re-renders per frame.
 */
export const AnimatedNumber = React.memo(function AnimatedNumber({
  value,
  suffix = '°',
  prefix = '',
  decimals = 0,
  style,
  duration = 520,
}: AnimatedNumberProps) {
  const animatedVal = useSharedValue(value);

  useEffect(() => {
    animatedVal.value = withTiming(value, {
      duration,
      easing: Easing.out(Easing.cubic),
    });
  }, [value, duration, animatedVal]);

  const animatedProps = useAnimatedProps(() => {
    const num =
      decimals > 0
        ? animatedVal.value.toFixed(decimals)
        : Math.round(animatedVal.value).toString();
    return {
      text: `${prefix}${num}${suffix}`,
      defaultValue: `${prefix}${num}${suffix}`,
    };
  });

  const initialText = `${prefix}${
    decimals > 0 ? value.toFixed(decimals) : Math.round(value)
  }${suffix}`;

  return (
    <AnimatedTextInput
      underlineColorAndroid="transparent"
      editable={false}
      scrollEnabled={false}
      pointerEvents="none"
      allowFontScaling={false}
      value={initialText}
      animatedProps={animatedProps}
      style={[styles.input, style]}
    />
  );
});

const styles = StyleSheet.create({
  input: {
    padding: 0,
    margin: 0,
    includeFontPadding: false,
  },
});
