import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ThemeName } from '@/theme/tokens';
import type { ActivityType, CompareMode, CompareTarget, TempUnit } from '@/lib/types';

export interface CityLocation {
  id: string;
  name: string;
  admin1?: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string;
  isCurrentLocation?: boolean;
}

export type FeedbackChoice = 'colder' | 'spot_on' | 'warmer';

export interface FeedbackEntry {
  choice: FeedbackChoice;
  timestamp: number;
}

export const DEFAULT_CITY: CityLocation = {
  id: 'new-york-us',
  name: 'New York',
  admin1: 'New York',
  country: 'United States',
  latitude: 40.7128,
  longitude: -74.006,
  timezone: 'America/New_York',
};

export const PRESET_CITIES: CityLocation[] = [
  DEFAULT_CITY,
  {
    id: 'chicago-us',
    name: 'Chicago',
    admin1: 'Illinois',
    country: 'United States',
    latitude: 41.8781,
    longitude: -87.6298,
    timezone: 'America/Chicago',
  },
  {
    id: 'san-francisco-us',
    name: 'San Francisco',
    admin1: 'California',
    country: 'United States',
    latitude: 37.7749,
    longitude: -122.4194,
    timezone: 'America/Los_Angeles',
  },
  {
    id: 'london-gb',
    name: 'London',
    admin1: 'England',
    country: 'United Kingdom',
    latitude: 51.5072,
    longitude: -0.1276,
    timezone: 'Europe/London',
  },
  {
    id: 'tokyo-jp',
    name: 'Tokyo',
    admin1: 'Tokyo',
    country: 'Japan',
    latitude: 35.6762,
    longitude: 139.6503,
    timezone: 'Asia/Tokyo',
  },
];

interface AppState {
  theme: ThemeName;
  unit: TempUnit;
  compareTarget: CompareTarget;
  compareMode: CompareMode;
  activity: ActivityType;
  selectedCity: CityLocation;
  savedCities: CityLocation[];
  /** Personal thermal sensitivity offset in °F (-8 to +8). Negative = user feels colder. */
  personalOffsetF: number;
  lastFeedback: FeedbackEntry | null;
  cachedWeatherByCity: Record<string, { payload: unknown; fetchedAt: number }>;

  setTheme: (theme: ThemeName) => void;
  setUnit: (unit: TempUnit) => void;
  setCompareTarget: (target: CompareTarget) => void;
  setCompareMode: (mode: CompareMode) => void;
  setActivity: (activity: ActivityType) => void;
  setSelectedCity: (city: CityLocation) => void;
  addSavedCity: (city: CityLocation) => void;
  removeSavedCity: (id: string) => void;
  recordFeedback: (choice: FeedbackChoice) => void;
  resetPersonalOffset: () => void;
  setCachedWeather: (cityId: string, payload: unknown) => void;
}

const clamp = (val: number, min: number, max: number) =>
  Math.max(min, Math.min(max, val));

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'swissPaper',
      unit: 'C',
      compareTarget: 'yesterday',
      compareMode: 'sameTime',
      activity: 'casual',
      selectedCity: DEFAULT_CITY,
      savedCities: PRESET_CITIES,
      personalOffsetF: 0,
      lastFeedback: null,
      cachedWeatherByCity: {},

      setTheme: (theme) => set({ theme }),
      setUnit: (unit) => set({ unit }),
      setCompareTarget: (compareTarget) => set({ compareTarget }),
      setCompareMode: (compareMode) => set({ compareMode }),
      setActivity: (activity) => set({ activity }),
      setSelectedCity: (city) =>
        set((state) => {
          const exists = state.savedCities.some((c) => c.id === city.id);
          return {
            selectedCity: city,
            savedCities: exists
              ? state.savedCities
              : [city, ...state.savedCities].slice(0, 12),
          };
        }),
      addSavedCity: (city) =>
        set((state) => {
          if (state.savedCities.some((c) => c.id === city.id)) return state;
          return { savedCities: [city, ...state.savedCities].slice(0, 12) };
        }),
      removeSavedCity: (id) =>
        set((state) => ({
          savedCities: state.savedCities.filter((c) => c.id !== id),
        })),
      recordFeedback: (choice) =>
        set((state) => {
          // If the user says it feels "colder" than expected, shift their personal offset negative
          // so future feels-like & clothing recommendations skew warmer/more insulated.
          const step = choice === 'colder' ? -1.5 : choice === 'warmer' ? 1.5 : 0;
          const nextOffset =
            choice === 'spot_on'
              ? state.personalOffsetF
              : clamp(Number((state.personalOffsetF + step).toFixed(1)), -8, 8);
          return {
            personalOffsetF: nextOffset,
            lastFeedback: { choice, timestamp: Date.now() },
          };
        }),
      resetPersonalOffset: () =>
        set({ personalOffsetF: 0, lastFeedback: null }),
      setCachedWeather: (cityId, payload) =>
        set((state) => ({
          cachedWeatherByCity: {
            ...state.cachedWeatherByCity,
            [cityId]: { payload, fetchedAt: Date.now() },
          },
        })),
    }),
    {
      name: 'feels-weather-storage-v2',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        theme: state.theme,
        unit: state.unit,
        compareTarget: state.compareTarget,
        compareMode: state.compareMode,
        activity: state.activity,
        selectedCity: state.selectedCity,
        savedCities: state.savedCities,
        personalOffsetF: state.personalOffsetF,
        lastFeedback: state.lastFeedback,
        cachedWeatherByCity: state.cachedWeatherByCity,
      }),
    }
  )
);
