import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import type { ActivityType } from '@/lib/types';

interface ActivityTabsProps {
  value: ActivityType;
  onChange: (value: ActivityType) => void;
}

const ACTIVITIES: {
  value: ActivityType;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { value: 'casual', label: 'Casual', icon: 'person-outline' },
  { value: 'walk', label: 'Walk', icon: 'walk-outline' },
  { value: 'run', label: 'Run', icon: 'fitness-outline' },
  { value: 'bike', label: 'Bike', icon: 'bicycle-outline' },
];

const PADDING = 3;

export const ActivityTabs = React.memo(function ActivityTabs({
  value,
  onChange,
}: ActivityTabsProps) {
  const { theme } = useTheme();
  const [width, setWidth] = useState(0);
  const activeIdx = Math.max(
    0,
    ACTIVITIES.findIndex((a) => a.value === value)
  );
  const translateX = useSharedValue(0);

  const tabWidth = width > 0 ? (width - PADDING * 2) / ACTIVITIES.length : 0;

  useEffect(() => {
    if (tabWidth > 0) {
      translateX.value = withSpring(activeIdx * tabWidth, {
        damping: 19,
        stiffness: 230,
        mass: 0.75,
      });
    }
  }, [activeIdx, tabWidth, translateX]);

  const highlightStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const onLayout = (e: LayoutChangeEvent) => {
    setWidth(e.nativeEvent.layout.width);
  };

  return (
    <View onLayout={onLayout} style={styles.container}>
      {tabWidth > 0 && (
        <Animated.View
          style={[
            styles.highlight,
            {
              width: tabWidth,
              backgroundColor: theme.colors.warmerSoft,
              borderRadius: theme.radii.pill,
            },
            highlightStyle,
          ]}
        />
      )}

      {ACTIVITIES.map((act) => {
        const isActive = act.value === value;
        return (
          <Pressable
            key={act.value}
            style={styles.tab}
            onPress={() => {
              if (!isActive) {
                Haptics.selectionAsync();
                onChange(act.value);
              }
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
          >
            <Ionicons
              name={act.icon}
              size={14}
              color={isActive ? theme.colors.warmer : theme.colors.textMuted}
            />
            <Text
              style={[
                styles.label,
                {
                  color: isActive
                    ? theme.colors.textPrimary
                    : theme.colors.textMuted,
                  fontFamily: isActive
                    ? theme.typography.bodySemiBold
                    : theme.typography.bodyMedium,
                },
              ]}
            >
              {act.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: PADDING,
    height: 38,
    position: 'relative',
  },
  highlight: {
    position: 'absolute',
    top: PADDING,
    bottom: PADDING,
    left: PADDING,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    zIndex: 1,
  },
  label: {
    fontSize: 12,
  },
});
