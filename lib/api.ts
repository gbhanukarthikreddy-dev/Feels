import type {
  DailyPoint,
  HourlyPoint,
  NationwideCityShift,
  WeatherData,
} from './types';
import type { CityLocation } from '@/store/useAppStore';

interface OpenMeteoForecastResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  current?: {
    time: string;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    apparent_temperature: number[];
    wind_speed_10m: number[];
    relative_humidity_2m: number[];
    dew_point_2m: number[];
    weather_code: number[];
    precipitation_probability?: (number | null)[];
  };
  daily: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    apparent_temperature_max: number[];
    apparent_temperature_min: number[];
    weather_code: number[];
    precipitation_probability_max?: (number | null)[];
    wind_speed_10m_max: number[];
  };
}

export async function fetchWeatherForecast(
  latitude: number,
  longitude: number
): Promise<WeatherData> {
  const params = new URLSearchParams({
    latitude: latitude.toFixed(4),
    longitude: longitude.toFixed(4),
    hourly:
      'temperature_2m,apparent_temperature,wind_speed_10m,relative_humidity_2m,dew_point_2m,weather_code,precipitation_probability',
    daily:
      'temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,weather_code,precipitation_probability_max,wind_speed_10m_max',
    current: 'temperature_2m',
    temperature_unit: 'fahrenheit',
    wind_speed_unit: 'mph',
    timezone: 'auto',
    past_days: '1',
    forecast_days: '7',
  });

  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
  if (!res.ok) {
    throw new Error(`Weather API error (${res.status})`);
  }

  const json = (await res.json()) as OpenMeteoForecastResponse;

  // With past_days=1, daily[0] is yesterday, daily[1] is today, daily[2] is tomorrow...
  const daily: DailyPoint[] = json.daily.time.map((date, idx) => ({
    date,
    dayOffset: idx - 1,
    tempMaxF: json.daily.temperature_2m_max[idx] ?? 0,
    tempMinF: json.daily.temperature_2m_min[idx] ?? 0,
    apparentMaxF: json.daily.apparent_temperature_max[idx] ?? 0,
    apparentMinF: json.daily.apparent_temperature_min[idx] ?? 0,
    weatherCode: json.daily.weather_code[idx] ?? 0,
    precipProbabilityMax: json.daily.precipitation_probability_max?.[idx] ?? 0,
    windSpeedMaxMph: json.daily.wind_speed_10m_max[idx] ?? 0,
  }));

  const hourly: HourlyPoint[] = json.hourly.time.map((timeStr, idx) => {
    const hour = Number(timeStr.slice(11, 13)) || 0;
    const dayOffset = Math.floor(idx / 24) - 1;
    return {
      time: timeStr,
      hour,
      dayOffset,
      temperatureF: json.hourly.temperature_2m[idx] ?? 0,
      apparentTemperatureF: json.hourly.apparent_temperature[idx] ?? 0,
      windSpeedMph: json.hourly.wind_speed_10m[idx] ?? 0,
      humidity: json.hourly.relative_humidity_2m[idx] ?? 0,
      dewPointF: json.hourly.dew_point_2m[idx] ?? 0,
      weatherCode: json.hourly.weather_code[idx] ?? 0,
      precipProbability: json.hourly.precipitation_probability?.[idx] ?? 0,
    };
  });

  // Match current hour from Open-Meteo `current.time` (which is in the location's local timezone)
  let currentHourIndex = 24 + new Date().getHours();
  if (json.current?.time) {
    const currentPrefix = json.current.time.slice(0, 13); // "YYYY-MM-DDTHH"
    const found = hourly.findIndex((h) => h.time.startsWith(currentPrefix));
    if (found !== -1) {
      currentHourIndex = found;
    }
  }
  currentHourIndex = Math.max(24, Math.min(currentHourIndex, hourly.length - 1));

  return {
    latitude: json.latitude,
    longitude: json.longitude,
    timezone: json.timezone,
    fetchedAt: Date.now(),
    currentHourIndex,
    hourly,
    daily,
  };
}

interface GeocodingResult {
  id: number;
  name: string;
  admin1?: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export async function searchCities(query: string): Promise<CityLocation[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const params = new URLSearchParams({
    name: trimmed,
    count: '10',
    language: 'en',
    format: 'json',
  });

  const res = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`
  );
  if (!res.ok) return [];

  const data = (await res.json()) as { results?: GeocodingResult[] };
  if (!data.results) return [];

  return data.results.map((r) => ({
    id: `${r.id}`,
    name: r.name,
    admin1: r.admin1,
    country: r.country,
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone || 'auto',
  }));
}

const MAJOR_US_CITIES = [
  { id: 'nyc', name: 'New York', state: 'NY', lat: 40.7128, lon: -74.006 },
  { id: 'chi', name: 'Chicago', state: 'IL', lat: 41.8781, lon: -87.6298 },
  { id: 'den', name: 'Denver', state: 'CO', lat: 39.7392, lon: -104.9903 },
  { id: 'msp', name: 'Minneapolis', state: 'MN', lat: 44.9778, lon: -93.265 },
  { id: 'dal', name: 'Dallas', state: 'TX', lat: 32.7767, lon: -96.797 },
  { id: 'atl', name: 'Atlanta', state: 'GA', lat: 33.749, lon: -84.388 },
  { id: 'mia', name: 'Miami', state: 'FL', lat: 25.7617, lon: -80.1918 },
  { id: 'sea', name: 'Seattle', state: 'WA', lat: 47.6062, lon: -122.3321 },
  { id: 'sfo', name: 'San Francisco', state: 'CA', lat: 37.7749, lon: -122.4194 },
  { id: 'lax', name: 'Los Angeles', state: 'CA', lat: 34.0522, lon: -118.2437 },
  { id: 'phx', name: 'Phoenix', state: 'AZ', lat: 33.4484, lon: -112.074 },
  { id: 'bos', name: 'Boston', state: 'MA', lat: 42.3601, lon: -71.0589 },
];

export async function fetchNationwideShifts(): Promise<NationwideCityShift[]> {
  const lats = MAJOR_US_CITIES.map((c) => c.lat).join(',');
  const lons = MAJOR_US_CITIES.map((c) => c.lon).join(',');

  const params = new URLSearchParams({
    latitude: lats,
    longitude: lons,
    hourly: 'apparent_temperature,weather_code',
    current: 'temperature_2m',
    temperature_unit: 'fahrenheit',
    timezone: 'auto',
    past_days: '1',
    forecast_days: '2',
  });

  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
  if (!res.ok) {
    throw new Error(`Nationwide shifts API error (${res.status})`);
  }

  const raw = await res.json();
  const responses: OpenMeteoForecastResponse[] = Array.isArray(raw) ? raw : [raw];

  const shifts: NationwideCityShift[] = MAJOR_US_CITIES.map((city, idx) => {
    const r = responses[idx];
    if (!r?.hourly?.time?.length) {
      return {
        id: city.id,
        name: city.name,
        state: city.state,
        latitude: city.lat,
        longitude: city.lon,
        todayFeelsLikeF: 60,
        yesterdayFeelsLikeF: 60,
        deltaF: 0,
        weatherCode: 0,
      };
    }

    let nowIdx = 24 + new Date().getHours();
    if (r.current?.time) {
      const prefix = r.current.time.slice(0, 13);
      const found = r.hourly.time.findIndex((t) => t.startsWith(prefix));
      if (found !== -1) nowIdx = found;
    }
    const yestIdx = Math.max(0, nowIdx - 24);
    const todayFeels = r.hourly.apparent_temperature[nowIdx] ?? 60;
    const yestFeels = r.hourly.apparent_temperature[yestIdx] ?? todayFeels;

    return {
      id: city.id,
      name: city.name,
      state: city.state,
      latitude: city.lat,
      longitude: city.lon,
      todayFeelsLikeF: todayFeels,
      yesterdayFeelsLikeF: yestFeels,
      deltaF: Number((todayFeels - yestFeels).toFixed(1)),
      weatherCode: r.hourly.weather_code[nowIdx] ?? 0,
    };
  });

  return shifts.sort((a, b) => Math.abs(b.deltaF) - Math.abs(a.deltaF));
}
