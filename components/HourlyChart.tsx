import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { Canvas, RoundedRect, BlurMask } from '@shopify/react-native-skia';
import { useTheme } from '@/hooks/useTheme';
import type { HourlyPoint } from '@/lib/types';

interface HourlyChartProps {
  hours: HourlyPoint[];
  currentHour: number;
  height?: number;
}

export const HourlyChart = React.memo(function HourlyChart({
  hours,
  currentHour,
  height = 68,
}: HourlyChartProps) {
  const { theme } = useTheme();
  const [width, setWidth] = useState(280);

  const slice = useMemo(() => hours.slice(0, 24), [hours]);

  const { minVal, range } = useMemo(() => {
    if (slice.length === 0) return { minVal: 0, range: 1 };
    let min = Infinity;
    let max = -Infinity;
    for (const h of slice) {
      if (h.apparentTemperatureF < min) min = h.apparentTemperatureF;
      if (h.apparentTemperatureF > max) max = h.apparentTemperatureF;
    }
    return { minVal: min, range: Math.max(4, max - min) };
  }, [slice]);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - width) > 1) setWidth(w);
  };

  const count = Math.max(1, slice.length);
  const gap = 4;
  const barWidth = Math.max(4, (width - gap * (count - 1)) / count);
  const minBarHeight = 10;
  const usableH = height - 8;

  return (
    <View style={styles.wrapper} onLayout={onLayout}>
      <Canvas style={{ width, height }}>
        {slice.map((pt, idx) => {
          const norm = (pt.apparentTemperatureF - minVal) / range;
          const barH = Math.max(minBarHeight, minBarHeight + norm * (usableH - minBarHeight));
          const x = idx * (barWidth + gap);
          const y = height - barH;
          const isCurrent = pt.hour === currentHour;

          return (
            <React.Fragment key={pt.time}>
              {isCurrent && (
                <RoundedRect
                  x={x - 1}
                  y={y - 1}
                  width={barWidth + 2}
                  height={barH + 2}
                  r={barWidth / 2}
                  color={theme.colors.chartBarActive}
                  opacity={0.45}
                >
                  <BlurMask blur={4} style="normal" />
                </RoundedRect>
              )}
              <RoundedRect
                x={x}
                y={y}
                width={barWidth}
                height={barH}
                r={Math.min(4, barWidth / 2)}
                color={
                  isCurrent
                    ? theme.colors.chartBarActive
                    : theme.colors.chartBar
                }
              />
            </React.Fragment>
          );
        })}
      </Canvas>

      <View style={styles.axisRow}>
        {['12A', '6A', '12P', '6P', '11P'].map((tick) => (
          <Text
            key={tick}
            style={[
              styles.axisText,
              {
                color: theme.colors.textMuted,
                fontFamily: theme.typography.bodyMedium,
              },
            ]}
          >
            {tick}
          </Text>
        ))}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  axisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  axisText: {
    fontSize: 10,
    letterSpacing: 0.6,
  },
});
