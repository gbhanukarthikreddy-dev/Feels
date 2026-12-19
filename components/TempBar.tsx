import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import {
  Canvas,
  Line,
  LinearGradient,
  RoundedRect,
  vec,
} from '@shopify/react-native-skia';
import {
  useDerivedValue,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useTheme } from '@/hooks/useTheme';
import type { TempUnit } from '@/lib/types';

interface TempBarProps {
  currentFeelsF: number;
  referenceFeelsF: number;
  referenceLabel?: string;
  unit?: TempUnit;
  compact?: boolean;
}

// Spectrum range: -15°C (5°F) to 40°C (104°F)
const MIN_TEMP_F = 5;
const MAX_TEMP_F = 104;

function clamp01(v: number) {
  return Math.max(0.02, Math.min(0.98, v));
}

export const TempBar = React.memo(function TempBar({
  currentFeelsF,
  referenceFeelsF,
  compact = false,
}: TempBarProps) {
  const { theme } = useTheme();
  const [width, setWidth] = useState(300);

  const currentNorm = clamp01(
    (currentFeelsF - MIN_TEMP_F) / (MAX_TEMP_F - MIN_TEMP_F)
  );
  const refNorm = clamp01(
    (referenceFeelsF - MIN_TEMP_F) / (MAX_TEMP_F - MIN_TEMP_F)
  );

  const currentPos = useSharedValue(currentNorm);
  const refPos = useSharedValue(refNorm);

  useEffect(() => {
    currentPos.value = withSpring(currentNorm, {
      damping: 17,
      stiffness: 175,
      mass: 0.8,
    });
  }, [currentNorm, currentPos]);

  useEffect(() => {
    refPos.value = withSpring(refNorm, {
      damping: 19,
      stiffness: 185,
    });
  }, [refNorm, refPos]);

  const barHeight = compact ? 4.5 : 6;
  const canvasHeight = compact ? 16 : 22;
  const padX = 2;
  const usableWidth = Math.max(40, width - padX * 2);
  const barY = (canvasHeight - barHeight) / 2;

  const currentX = useDerivedValue(
    () => padX + currentPos.value * usableWidth,
    [usableWidth]
  );
  const refX = useDerivedValue(
    () => padX + refPos.value * usableWidth,
    [usableWidth]
  );

  const markerW = compact ? 2.6 : 3.4;
  const markerH = compact ? 11 : 16;
  const markerX = useDerivedValue(() => currentX.value - markerW / 2);
  const markerY = (canvasHeight - markerH) / 2;

  const refP1 = useDerivedValue(() => vec(refX.value, barY - 3));
  const refP2 = useDerivedValue(() => vec(refX.value, barY + barHeight + 3));

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - width) > 1) {
      setWidth(w);
    }
  };

  const markerColor = theme.name === 'swissPaper' ? '#12151C' : '#FFFFFF';
  const tickColor =
    theme.name === 'swissPaper'
      ? 'rgba(17, 19, 24, 0.42)'
      : 'rgba(255, 255, 255, 0.48)';

  return (
    <View style={styles.wrapper} onLayout={onLayout}>
      <Canvas style={{ width, height: canvasHeight }}>
        {/* 5-zone color spectrum matching Swiss Paper & Obsidian reference */}
        <RoundedRect
          x={padX}
          y={barY}
          width={usableWidth}
          height={barHeight}
          r={barHeight / 2}
        >
          <LinearGradient
            start={vec(padX, 0)}
            end={vec(padX + usableWidth, 0)}
            colors={['#7A63E6', '#67A5F5', '#C7CCD6', '#F4C453', '#E8614E']}
            positions={[0, 0.24, 0.5, 0.75, 1]}
          />
        </RoundedRect>

        {/* Subtle reference (Yesterday/Tomorrow) tick */}
        <Line
          p1={refP1}
          p2={refP2}
          color={tickColor}
          strokeWidth={1.6}
          strokeCap="round"
        />

        {/* Crisp vertical pill indicator for current feels-like */}
        <RoundedRect
          x={markerX}
          y={markerY}
          width={markerW}
          height={markerH}
          r={markerW / 2}
          color={markerColor}
        />
      </Canvas>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
});
