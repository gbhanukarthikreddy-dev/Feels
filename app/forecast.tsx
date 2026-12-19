import React, { useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FlashList } from '@shopify/flash-list';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { useWeather } from '@/hooks/useWeather';
import { useSystemBack } from '@/hooks/useSystemBack';
import { useAppStore } from '@/store/useAppStore';
import {
  formatDelta,
  formatTemp,
  formatWeekday,
  getWeatherConditionLabel,
  getWeatherIconName,
} from '@/lib/formatting';
import type { DailyPoint } from '@/lib/types';

interface ForecastRow {
  day: DailyPoint;
  deltaFromPrevF: number;
}

export default function SevenDayForecastScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  useSystemBack();
  const unit = useAppStore((s) => s.unit);
  const { data: weather, city } = useWeather();

  const rows = useMemo<ForecastRow[]>(() => {
    if (!weather) return [];
    // daily[0] is yesterday, daily[1..7] is today + next 6 days
    return weather.daily.slice(1).map((day, idx) => {
      const prev = weather.daily[idx]; // day before
      const deltaFromPrevF = prev
        ? Number((day.apparentMaxF - prev.apparentMaxF).toFixed(1))
        : 0;
      return { day, deltaFromPrevF };
    });
  }, [weather]);

  const renderItem = useCallback(
    ({ item }: { item: ForecastRow }) => {
      const isWarm = item.deltaFromPrevF >= 1.5;
      const isCool = item.deltaFromPrevF <= -1.5;
      const badgeBg = isWarm
        ? theme.colors.warmerSoft
        : isCool
        ? theme.colors.coolerSoft
        : theme.colors.sameSoft;
      const badgeFg = isWarm
        ? theme.colors.warmer
        : isCool
        ? theme.colors.cooler
        : theme.colors.textSecondary;

      return (
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <View style={styles.leftCol}>
            <Text
              style={[
                styles.dayTitle,
                {
                  color: theme.colors.textPrimary,
                  fontFamily: theme.typography.bodyBold,
                },
              ]}
            >
              {formatWeekday(item.day.date, item.day.dayOffset)}
            </Text>
            <Text
              style={[
                styles.condText,
                {
                  color: theme.colors.textSecondary,
                  fontFamily: theme.typography.bodyMedium,
                },
              ]}
            >
              {getWeatherConditionLabel(item.day.weatherCode)}
              {item.day.precipProbabilityMax >= 20
                ? ` · ${Math.round(item.day.precipProbabilityMax)}% precip`
                : ''}
            </Text>
          </View>

          <Ionicons
            name={getWeatherIconName(item.day.weatherCode)}
            size={22}
            color={theme.colors.textPrimary}
            style={{ marginHorizontal: 10 }}
          />

          <View style={styles.rightCol}>
            <Text
              style={[
                styles.hiLo,
                {
                  color: theme.colors.textPrimary,
                  fontFamily: theme.typography.bodyBold,
                },
              ]}
            >
              {formatTemp(item.day.apparentMaxF, unit)}{' '}
              <Text style={{ color: theme.colors.textMuted }}>
                / {formatTemp(item.day.apparentMinF, unit)}
              </Text>
            </Text>
            <View style={[styles.badge, { backgroundColor: badgeBg }]}>
              <Text
                style={[
                  styles.badgeText,
                  { color: badgeFg, fontFamily: theme.typography.bodyBold },
                ]}
              >
                {formatDelta(item.deltaFromPrevF, unit)} vs prev
              </Text>
            </View>
          </View>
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
            7-Day Forecast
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
            {city.name} · Feels-like highs &amp; daily shifts
          </Text>
        </View>
      </View>

      <View style={styles.listWrap}>
        <FlashList
          data={rows}
          renderItem={renderItem}
          keyExtractor={(item) => item.day.date}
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
  listWrap: {
    flex: 1,
    paddingHorizontal: 20,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
  },
  leftCol: {
    flex: 1,
  },
  dayTitle: {
    fontSize: 16,
  },
  condText: {
    fontSize: 11,
    marginTop: 3,
    letterSpacing: 0.5,
  },
  rightCol: {
    alignItems: 'flex-end',
    gap: 5,
  },
  hiLo: {
    fontSize: 16,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10,
  },
});
