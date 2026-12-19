import React, { useCallback, useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { CityLocation, useAppStore } from '@/store/useAppStore';
import { searchCities } from '@/lib/api';
import { SkeletonShimmer } from './SkeletonShimmer';

interface CitySearchSheetProps {
  visible: boolean;
  onClose: () => void;
}

export const CitySearchSheet = React.memo(function CitySearchSheet({
  visible,
  onClose,
}: CitySearchSheetProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const selectedCity = useAppStore((s) => s.selectedCity);
  const savedCities = useAppStore((s) => s.savedCities);
  const setSelectedCity = useAppStore((s) => s.setSelectedCity);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      setQuery('');
      setResults([]);
      setLocationError(null);
      return;
    }
  }, [visible]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const found = await searchCities(trimmed);
        if (!cancelled) setResults(found);
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const handleSelectCity = useCallback(
    (city: CityLocation) => {
      Haptics.selectionAsync();
      setSelectedCity(city);
      onClose();
    },
    [setSelectedCity, onClose]
  );

  const handleUseCurrentLocation = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLocating(true);
    setLocationError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationError('Location permission denied. Search for a city below.');
        return;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      let cityName = 'Current Location';
      let admin1: string | undefined;
      let country = '';

      try {
        const rev = await Location.reverseGeocodeAsync({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        if (rev[0]) {
          cityName = rev[0].city || rev[0].subregion || rev[0].district || cityName;
          admin1 = rev[0].region ?? undefined;
          country = rev[0].country ?? '';
        }
      } catch {
        // Fallback to "Current Location"
      }

      const loc: CityLocation = {
        id: `gps-${pos.coords.latitude.toFixed(2)}-${pos.coords.longitude.toFixed(2)}`,
        name: cityName,
        admin1,
        country,
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        timezone: 'auto',
        isCurrentLocation: true,
      };
      setSelectedCity(loc);
      onClose();
    } catch {
      setLocationError('Could not determine your location right now.');
    } finally {
      setLocating(false);
    }
  }, [setSelectedCity, onClose]);

  const listData = query.trim().length >= 2 ? results : savedCities;

  const renderItem = useCallback(
    ({ item }: { item: CityLocation }) => {
      const isSelected = item.id === selectedCity.id;
      return (
        <Pressable
          onPress={() => handleSelectCity(item)}
          style={[
            styles.cityRow,
            {
              borderBottomColor: theme.colors.border,
              backgroundColor: isSelected ? theme.colors.surface : 'transparent',
            },
          ]}
        >
          <View style={styles.cityTextWrap}>
            <View style={styles.cityNameLine}>
              {item.isCurrentLocation && (
                <Ionicons
                  name="navigate"
                  size={13}
                  color={theme.colors.accent}
                  style={{ marginRight: 6 }}
                />
              )}
              <Text
                style={[
                  styles.cityName,
                  {
                    color: theme.colors.textPrimary,
                    fontFamily: theme.typography.bodySemiBold,
                  },
                ]}
              >
                {item.name}
              </Text>
            </View>
            <Text
              style={[
                styles.cityMeta,
                {
                  color: theme.colors.textSecondary,
                  fontFamily: theme.typography.bodyRegular,
                },
              ]}
            >
              {[item.admin1, item.country].filter(Boolean).join(', ')}
            </Text>
          </View>
          {isSelected && (
            <Ionicons name="checkmark-circle" size={20} color={theme.colors.accent} />
          )}
        </Pressable>
      );
    },
    [selectedCity.id, theme, handleSelectCity]
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[
            styles.sheet,
            {
              backgroundColor: theme.colors.surfaceElevated,
              borderColor: theme.colors.border,
              paddingBottom: Math.max(20, insets.bottom + 12),
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: theme.colors.sheetHandle }]} />
          <View style={styles.header}>
            <Text
              style={[
                styles.title,
                {
                  color: theme.colors.textPrimary,
                  fontFamily: theme.typography.bodyBold,
                },
              ]}
            >
              Choose City
            </Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Text
                style={[
                  styles.doneBtn,
                  {
                    color: theme.colors.accent,
                    fontFamily: theme.typography.bodySemiBold,
                  },
                ]}
              >
                Done
              </Text>
            </Pressable>
          </View>

          <View
            style={[
              styles.searchBox,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Ionicons name="search" size={18} color={theme.colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search any city..."
              placeholderTextColor={theme.colors.textMuted}
              style={[
                styles.input,
                {
                  color: theme.colors.textPrimary,
                  fontFamily: theme.typography.bodyRegular,
                },
              ]}
              returnKeyType="search"
              autoCorrect={false}
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={theme.colors.textMuted} />
              </Pressable>
            )}
          </View>

          <Pressable
            onPress={handleUseCurrentLocation}
            disabled={locating}
            style={[
              styles.gpsButton,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Ionicons name="locate" size={18} color={theme.colors.accent} />
            <Text
              style={[
                styles.gpsText,
                {
                  color: theme.colors.textPrimary,
                  fontFamily: theme.typography.bodySemiBold,
                },
              ]}
            >
              {locating ? 'Locating...' : 'Use Current Location'}
            </Text>
          </Pressable>

          {locationError ? (
            <Text
              style={[
                styles.errorText,
                {
                  color: theme.colors.warmer,
                  fontFamily: theme.typography.bodyRegular,
                },
              ]}
            >
              {locationError}
            </Text>
          ) : null}

          <Text
            style={[
              styles.sectionLabel,
              {
                color: theme.colors.textMuted,
                fontFamily: theme.typography.bodyBold,
              },
            ]}
          >
            {query.trim().length >= 2 ? 'SEARCH RESULTS' : 'SAVED CITIES'}
          </Text>

          <View style={styles.listContainer}>
            {searching ? (
              <View style={styles.skeletonWrap}>
                <SkeletonShimmer width="100%" height={48} />
                <SkeletonShimmer width="100%" height={48} />
                <SkeletonShimmer width="100%" height={48} />
              </View>
            ) : (
              <FlashList
                data={listData}
                renderItem={renderItem}
                keyExtractor={(item) => item.id}
                keyboardShouldPersistTaps="handled"
                ListEmptyComponent={
                  <Text
                    style={[
                      styles.emptyText,
                      {
                        color: theme.colors.textMuted,
                        fontFamily: theme.typography.bodyRegular,
                      },
                    ]}
                  >
                    No matching cities found.
                  </Text>
                }
              />
            )}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    height: '82%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: {
    fontSize: 19,
  },
  doneBtn: {
    fontSize: 15,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
  },
  gpsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    marginTop: 10,
  },
  gpsText: {
    fontSize: 14,
  },
  errorText: {
    fontSize: 12,
    marginTop: 8,
  },
  sectionLabel: {
    fontSize: 11,
    letterSpacing: 1.4,
    marginTop: 18,
    marginBottom: 8,
  },
  listContainer: {
    flex: 1,
  },
  skeletonWrap: {
    gap: 10,
    marginTop: 6,
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
  },
  cityTextWrap: {
    flex: 1,
  },
  cityNameLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cityName: {
    fontSize: 15,
  },
  cityMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 32,
    fontSize: 14,
  },
});
