import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { useWeather } from '@/hooks/useWeather';
import { useFeelsLikeDelta } from '@/hooks/useFeelsLikeDelta';
import { useSystemBack } from '@/hooks/useSystemBack';
import { useAppStore } from '@/store/useAppStore';
import { InfoCard } from '@/components/InfoCard';
import { formatTemp, formatWind } from '@/lib/formatting';

export default function ConditionsScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  useSystemBack();
  const unit = useAppStore((s) => s.unit);
  const { data: weather, city } = useWeather();
  const computed = useFeelsLikeDelta(weather);

  const cur = computed?.current;
  const yest = computed?.yesterdaySameHour;

  const humidityFeel = (h: number) => {
    if (h < 30) return 'Dry air';
    if (h < 60) return 'Comfortable';
    if (h < 78) return 'Humid';
    return 'Muggy';
  };

  const dewPointFeel = (dpF: number) => {
    if (dpF < 45) return 'Crisp & dry';
    if (dpF < 60) return 'Pleasant';
    if (dpF < 68) return 'Noticeably sticky';
    return 'Oppressive moisture';
  };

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
            Conditions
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
            {city.name} · Why it feels the way it does
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 28 },
        ]}
      >
        {cur && (
          <>
            <View style={styles.grid}>
              <InfoCard
                style={styles.card}
                eyebrow="WIND SPEED"
                accentColor={theme.colors.cooler}
                title={formatWind(cur.windSpeedMph, unit)}
                subtitle={
                  yest
                    ? `Yesterday: ${formatWind(yest.windSpeedMph, unit)}`
                    : undefined
                }
              />
              <InfoCard
                style={styles.card}
                eyebrow="HUMIDITY"
                accentColor={theme.colors.warmer}
                title={`${Math.round(cur.humidity)}%`}
                subtitle={humidityFeel(cur.humidity)}
              />
            </View>

            <View style={styles.grid}>
              <InfoCard
                style={styles.card}
                eyebrow="DEW POINT"
                title={formatTemp(cur.dewPointF, unit, true)}
                subtitle={dewPointFeel(cur.dewPointF)}
              />
              <InfoCard
                style={styles.card}
                eyebrow="PRECIP CHANCE"
                title={`${Math.round(cur.precipProbability)}%`}
                subtitle={
                  cur.precipProbability >= 40
                    ? 'Pack rain protection'
                    : 'Mostly dry right now'
                }
              />
            </View>

            <InfoCard
              eyebrow="FEELS-LIKE BREAKDOWN"
              title={`Air ${formatTemp(cur.temperatureF, unit, true)} → Feels ${formatTemp(
                computed.currentEffectiveFeelsF,
                unit,
                true
              )}`}
              subtitle={computed.summary}
            />
          </>
        )}
      </ScrollView>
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
  content: {
    paddingHorizontal: 20,
    gap: 12,
  },
  grid: {
    flexDirection: 'row',
    gap: 12,
  },
  card: {
    flex: 1,
  },
});
