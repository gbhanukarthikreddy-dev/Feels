import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/hooks/useTheme';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** 'solid' = high-contrast dark/light active pill (Home); 'light' = clean elevated card pill (Sheets) */
  variant?: 'solid' | 'light';
}

const PADDING = 3;

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  variant = 'solid',
}: SegmentedControlProps<T>) {
  const { theme } = useTheme();
  const [containerWidth, setContainerWidth] = useState(0);
  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const translateX = useSharedValue(0);

  const segmentWidth =
    containerWidth > 0 ? (containerWidth - PADDING * 2) / options.length : 0;

  useEffect(() => {
    if (segmentWidth > 0) {
      translateX.value = withSpring(activeIndex * segmentWidth, {
        damping: 20,
        stiffness: 240,
        mass: 0.7,
      });
    }
  }, [activeIndex, segmentWidth, translateX]);

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const onLayout = (e: LayoutChangeEvent) => {
    setContainerWidth(e.nativeEvent.layout.width);
  };

  const pillBg =
    variant === 'solid'
      ? theme.colors.pillActiveBg
      : theme.name === 'swissPaper'
      ? '#FFFFFF'
      : theme.colors.surfaceElevated;

  const activeTextColor =
    variant === 'solid'
      ? theme.colors.pillActiveText
      : theme.colors.textPrimary;

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radii.pill,
        },
      ]}
    >
      {segmentWidth > 0 && (
        <Animated.View
          style={[
            styles.pill,
            {
              width: segmentWidth,
              backgroundColor: pillBg,
              borderRadius: theme.radii.pill,
            },
            variant === 'light' && styles.lightPillShadow,
            pillStyle,
          ]}
        />
      )}

      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            style={styles.segment}
            onPress={() => {
              if (!isActive) {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onChange(opt.value);
              }
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                variant === 'solid' ? styles.solidLabel : styles.lightLabel,
                {
                  color: isActive ? activeTextColor : theme.colors.textSecondary,
                  fontFamily: isActive
                    ? theme.typography.bodyBold
                    : theme.typography.bodySemiBold,
                },
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: PADDING,
    borderWidth: StyleSheet.hairlineWidth,
    position: 'relative',
    height: 40,
  },
  pill: {
    position: 'absolute',
    top: PADDING,
    bottom: PADDING,
    left: PADDING,
  },
  lightPillShadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  label: {
    fontSize: 11,
  },
  solidLabel: {
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  lightLabel: {
    letterSpacing: 0.2,
    fontSize: 12,
  },
});
