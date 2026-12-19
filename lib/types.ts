export type TempUnit = 'F' | 'C';
export type CompareTarget = 'yesterday' | 'tomorrow';
export type CompareMode = 'sameTime' | 'high';
export type ActivityType = 'casual' | 'walk' | 'run' | 'bike';

export type DeltaDirection = 'warmer' | 'cooler' | 'same';

export interface HourlyPoint {
  time: string; // ISO local string e.g. "2026-12-20T14:00"
  hour: number; // 0..23
  dayOffset: number; // -1 = yesterday, 0 = today, 1 = tomorrow, ...
  temperatureF: number;
  apparentTemperatureF: number;
  windSpeedMph: number;
  humidity: number;
  dewPointF: number;
  weatherCode: number;
  precipProbability: number;
}

export interface DailyPoint {
  date: string; // YYYY-MM-DD
  dayOffset: number; // -1 = yesterday, 0 = today, 1 = tomorrow, ...
  tempMaxF: number;
  tempMinF: number;
  apparentMaxF: number;
  apparentMinF: number;
  weatherCode: number;
  precipProbabilityMax: number;
  windSpeedMaxMph: number;
}

export interface WeatherData {
  latitude: number;
  longitude: number;
  timezone: string;
  fetchedAt: number;
  currentHourIndex: number; // index into hourly[] for "now"
  hourly: HourlyPoint[];
  daily: DailyPoint[];
}

export interface HeadlineResult {
  headline: string;
  lines: string[];
  direction: DeltaDirection;
  magnitude: 'same' | 'little' | 'moderate' | 'much';
}

export interface ClothingRecommendation {
  tag: string;
  shortLabel: string;
  detail: string;
}

export interface TimelineSlot {
  label: 'Morning' | 'Peak' | 'Evening';
  hourLabel: string;
  feelsLikeF: number;
  tempF: number;
  clothing: string;
}

export interface BestOutsideWindow {
  windowLabel: string;
  reason: string;
  avgFeelsLikeF: number;
  score: number;
}

export interface NationwideCityShift {
  id: string;
  name: string;
  state: string;
  latitude: number;
  longitude: number;
  todayFeelsLikeF: number;
  yesterdayFeelsLikeF: number;
  deltaF: number;
  weatherCode: number;
}
