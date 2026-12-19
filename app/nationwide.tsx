import React, { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FlashList } from '@shopify/flash-list';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { useNationwideShifts } from '@/hooks/useWeather';
import { useSystemBack } from '@/hooks/useSystemBack';
import { useAppStore } from '@/store/useAppStore';
import { SkeletonShimmer } from '@/components/SkeletonShimmer';
import { getDeltaHeadline } from '@/lib/feelsLike';
import { formatDelta, formatTemp } from '@/lib/formatting';
import type { NationwideCityShift } from '@/lib/types';

export default function NationwideShiftsScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  useSystemBack();
  const unit = useAppStore((s) => s.unit);
  const setSelectedCity = useAppStore((s) => s.setSelectedCity);
  const { data: shifts, isLoading } = useNationwideShifts();

  const handleSelectCity = useCallback(
    (item: NationwideCityShift) => {
      Haptics.selectionAsync();
      setSelectedCity({
        id: `us-${item.id}`,
        name: item.name,
        admin1: item.state,
        country: 'United States',
        latitude: item.latitude,
        longitude: item.longitude,
        timezone: 'auto',
      });
      router.back();
    },
    [setSelectedCity, router]
  );

  const renderItem = useCallback(
    ({ item }: { item: NationwideCityShift }) => {
      const hl = getDeltaHeadline(item.deltaF);
      const color =
        hl.direction === 'warmer'
          ? theme.colors.warmer
          : hl.direction === 'cooler'
          ? theme.colors.cooler
          : theme.colors.textSecondary;
      const bg =
        hl.direction === 'warmer'
          ? theme.colors.warmerSoft
          : hl.direction === 'cooler'
          ? theme.colors.coolerSoft
          : theme.colors.sameSoft;

      return (
        <Pressable
          onPress={() => handleSelectCity(item)}
          style={({ pressed }) => [
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <View style={styles.leftCol}>
            <Text
              style={[
                styles.cityTitle,
                {
                  color: theme.colors.textPrimary,
                  fontFamily: theme.typography.bodyBold,
                },
              ]}
            >
              {item.name}, {item.state}
            </Text>
            <Text
              style={[
                styles.hlSub,
                { color, fontFamily: theme.typography.bodyBold },
              ]}
            >
              {hl.headline}
            </Text>
          </View>

          <View style={styles.rightCol}>
            <Text
              style={[
                styles.tempNow,
                {
                  color: theme.colors.textPrimary,
                  fontFamily: theme.typography.bodyBold,
                },
              ]}
            >
              {formatTemp(item.todayFeelsLikeF, unit)}
            </Text>
            <View style={[styles.badge, { backgroundColor: bg }]}>
              <Text
                style={[
                  styles.badgeText,
                  { color, fontFamily: theme.typography.bodyBold },
                ]}
              >
                {formatDelta(item.deltaF, unit)}
              </Text>
            </View>
          </View>
        </Pressable>
      );
    },
    [theme, unit, handleSelectCity]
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
            Nationwide Shifts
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
            Biggest 24-hour feels-like swings · Tap to view
          </Text>
        </View>
      </View>

      <View style={styles.listWrap}>
        {isLoading && !shifts ? (
          <View style={{ gap: 10 }}>
            <SkeletonShimmer width="100%" height={74} borderRadius={18} />
            <SkeletonShimmer width="100%" height={74} borderRadius={18} />
            <SkeletonShimmer width="100%" height={74} borderRadius={18} />
            <SkeletonShimmer width="100%" height={74} borderRadius={18} />
          </View>
        ) : (
          <FlashList
            data={shifts ?? []}
            renderItem={renderItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          />
        )}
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
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
  },
  leftCol: {
    flex: 1,
  },
  cityTitle: {
    fontSize: 16,
  },
  hlSub: {
    fontSize: 11,
    letterSpacing: 1.2,
    marginTop: 4,
  },
  rightCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  tempNow: {
    fontSize: 20,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 11,
  },
});
