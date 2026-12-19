import React, { useCallback, useMemo, useState } from 'react';
import {
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FlashList } from '@shopify/flash-list';
import {
  Canvas,
  Path,
  Circle,
  LinearGradient as SkiaLinearGradient,
  vec,
} from '@shopify/react-native-skia';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { useWeather } from '@/hooks/useWeather';
import { useSystemBack } from '@/hooks/useSystemBack';
import { useAppStore } from '@/store/useAppStore';
import {
  formatDelta,
  formatHourShort,
  formatTemp,
  getWeatherIconName,
} from '@/lib/formatting';
import type { HourlyPoint } from '@/lib/types';

interface HourlyRowItem {
  today: HourlyPoint;
  yesterday: HourlyPoint | undefined;
  deltaF: number;
  isCurrent: boolean;
}

export default function HourlyCurveScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  useSystemBack();
  const unit = useAppStore((s) => s.unit);
  const { data: weather, city } = useWeather();
  const [chartWidth, setChartWidth] = useState(320);

  const todayHours = useMemo(
    () => (weather ? weather.hourly.filter((h) => h.dayOffset === 0) : []),
    [weather]
  );
  const yesterdayHours = useMemo(
    () => (weather ? weather.hourly.filter((h) => h.dayOffset === -1) : []),
    [weather]
  );
  const currentHour = weather
    ? weather.hourly[weather.currentHourIndex]?.hour ?? -1
    : -1;

  const rows = useMemo<HourlyRowItem[]>(
    () =>
      todayHours.map((pt, idx) => {
        const yest = yesterdayHours[idx];
        const deltaF = yest
          ? Number((pt.apparentTemperatureF - yest.apparentTemperatureF).toFixed(1))
          : 0;
        return {
          today: pt,
          yesterday: yest,
          deltaF,
          isCurrent: pt.hour === currentHour,
        };
      }),
    [todayHours, yesterdayHours, currentHour]
  );

  const chartHeight = 160;
  const padX = 14;
  const padY = 18;

  const { todayPath, yestPath, currentDot } = useMemo(() => {
    const empty = {
      todayPath: '',
      yestPath: '',
      currentDot: null as { x: number; y: number } | null,
    };
    if (todayHours.length < 2) return empty;

    const allTemps = [
      ...todayHours.map((h) => h.apparentTemperatureF),
      ...yesterdayHours.map((h) => h.apparentTemperatureF),
    ];
    const minT = Math.min(...allTemps);
    const maxT = Math.max(...allTemps);
    const range = Math.max(4, maxT - minT);

    const usableW = Math.max(40, chartWidth - padX * 2);
    const usableH = chartHeight - padY * 2;

    const toXY = (idx: number, temp: number, total: number) => ({
      x: padX + (idx / Math.max(1, total - 1)) * usableW,
      y: padY + (1 - (temp - minT) / range) * usableH,
    });

    const buildSvgPath = (pts: HourlyPoint[]) =>
      pts
        .map((h, i) => {
          const { x, y } = toXY(i, h.apparentTemperatureF, pts.length);
          return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
        })
        .join(' ');

    const curIdx = todayHours.findIndex((h) => h.hour === currentHour);
    const dot =
      curIdx >= 0
        ? toXY(curIdx, todayHours[curIdx].apparentTemperatureF, todayHours.length)
        : null;

    return {
      todayPath: buildSvgPath(todayHours),
      yestPath: yesterdayHours.length >= 2 ? buildSvgPath(yesterdayHours) : '',
      currentDot: dot,
    };
  }, [todayHours, yesterdayHours, chartWidth, currentHour]);

  const onChartLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - chartWidth) > 1) setChartWidth(w);
  };

  const renderItem = useCallback(
    ({ item }: { item: HourlyRowItem }) => {
      const isWarm = item.deltaF >= 1.5;
      const isCool = item.deltaF <= -1.5;
      const deltaColor = isWarm
        ? theme.colors.warmer
        : isCool
        ? theme.colors.cooler
        : theme.colors.textMuted;

      return (
        <View
          style={[
            styles.row,
            {
              borderBottomColor: theme.colors.border,
              backgroundColor: item.isCurrent ? theme.colors.surface : 'transparent',
            },
          ]}
        >
          <Text
            style={[
              styles.hourText,
              {
                color: item.isCurrent
                  ? theme.colors.accent
                  : theme.colors.textPrimary,
                fontFamily: item.isCurrent
                  ? theme.typography.bodyBold
                  : theme.typography.bodyMedium,
              },
            ]}
          >
            {item.isCurrent ? 'Now' : formatHourShort(item.today.hour)}
          </Text>

          <Ionicons
            name={getWeatherIconName(
              item.today.weatherCode,
              item.today.hour < 6 || item.today.hour >= 20
            )}
            size={18}
            color={theme.colors.textSecondary}
          />

          <Text
            style={[
              styles.tempText,
              {
                color: theme.colors.textPrimary,
                fontFamily: theme.typography.bodyBold,
              },
            ]}
          >
            {formatTemp(item.today.apparentTemperatureF, unit)}
          </Text>

          <Text
            style={[
              styles.actualSub,
              {
                color: theme.colors.textMuted,
                fontFamily: theme.typography.bodyRegular,
              },
            ]}
          >
            Air {formatTemp(item.today.temperatureF, unit)}
          </Text>

          <Text
            style={[
              styles.deltaText,
              { color: deltaColor, fontFamily: theme.typography.bodySemiBold },
            ]}
          >
            {formatDelta(item.deltaF, unit)}
          </Text>
        </View>
      );
    },
    [theme, unit]
  );

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <LinearGradient
        colors={theme.colors.backgroundGradient}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable
          onPress={() => router.back()}
          style={[
            styles.backBtn,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <Ionicons name="chevron-back" size={20} color={theme.colors.textPrimary} />
        </Pressable>
        <View>
          <Text
            style={[
              styles.headerTitle,
              {
                color: theme.colors.textPrimary,
                fontFamily: theme.typography.bodyBold,
              },
            ]}
          >
            Hourly Curve
          </Text>
          <Text
            style={[
              styles.headerSub,
              {
                color: theme.colors.textSecondary,
                fontFamily: theme.typography.bodyRegular,
              },
            ]}
          >
            {city.name} · Today vs Yesterday
          </Text>
        </View>
      </View>

      {/* Skia dual-curve comparison chart */}
      <View
        onLayout={onChartLayout}
        style={[
          styles.chartCard,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          },
        ]}
      >
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.colors.warmer }]} />
            <Text
              style={[
                styles.legendLabel,
                { color: theme.colors.textPrimary, fontFamily: theme.typography.bodyMedium },
              ]}
            >
              Today feels-like
            </Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.colors.textMuted }]} />
            <Text
              style={[
                styles.legendLabel,
                { color: theme.colors.textSecondary, fontFamily: theme.typography.bodyMedium },
              ]}
            >
              Yesterday
            </Text>
          </View>
        </View>

        <Canvas style={{ width: chartWidth - 24, height: chartHeight }}>
          {yestPath ? (
            <Path
              path={yestPath}
              style="stroke"
              strokeWidth={2}
              color={theme.colors.textMuted}
              opacity={0.45}
            />
          ) : null}
          {todayPath ? (
            <Path path={todayPath} style="stroke" strokeWidth={3} strokeCap="round">
              <SkiaLinearGradient
                start={vec(0, 0)}
                end={vec(chartWidth, 0)}
                colors={[theme.colors.cooler, theme.colors.warmer]}
              />
            </Path>
          ) : null}
          {currentDot && (
            <>
              <Circle
                cx={currentDot.x}
                cy={currentDot.y}
                r={7}
                color={theme.colors.background}
              />
              <Circle
                cx={currentDot.x}
                cy={currentDot.y}
                r={4.5}
                color={theme.colors.warmer}
              />
            </>
          )}
        </Canvas>
      </View>

      <View style={styles.listWrap}>
        <FlashList
          data={rows}
          renderItem={renderItem}
          keyExtractor={(item) => item.today.time}
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
  },
  headerSub: {
    fontSize: 12,
    marginTop: 1,
  },
  chartCard: {
    marginHorizontal: 20,
    borderWidth: 1,
    borderRadius: 20,
    padding: 12,
    marginBottom: 14,
  },
  legendRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 6,
    paddingHorizontal: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    fontSize: 11,
  },
  listWrap: {
    flex: 1,
    paddingHorizontal: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
  },
  hourText: {
    width: 58,
    fontSize: 14,
  },
  tempText: {
    width: 48,
    textAlign: 'right',
    fontSize: 16,
  },
  actualSub: {
    width: 66,
    textAlign: 'right',
    fontSize: 12,
  },
  deltaText: {
    width: 72,
    textAlign: 'right',
    fontSize: 13,
  },
});
