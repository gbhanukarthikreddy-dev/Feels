import type { TempUnit } from './types';

export function fToC(tempF: number): number {
  return ((tempF - 32) * 5) / 9;
}

export function convertTemp(tempF: number, unit: TempUnit): number {
  return unit === 'C' ? fToC(tempF) : tempF;
}

export function convertDelta(deltaF: number, unit: TempUnit): number {
  return unit === 'C' ? (deltaF * 5) / 9 : deltaF;
}

export function formatTemp(tempF: number, unit: TempUnit, includeUnit = false): string {
  const val = Math.round(convertTemp(tempF, unit));
  return includeUnit ? `${val}°${unit}` : `${val}°`;
}

export function formatDelta(deltaF: number, unit: TempUnit): string {
  const val = convertDelta(deltaF, unit);
  const rounded = Math.abs(val) < 0.05 ? 0 : val;
  const sign = rounded > 0 ? '+' : rounded < 0 ? '-' : '';
  return `${sign}${Math.abs(rounded).toFixed(1)}°${unit}`;
}

export function formatSwing(swingF: number, unit: TempUnit): string {
  const val = Math.round(Math.abs(convertDelta(swingF, unit)));
  return `${val}°`;
}

export function formatWind(windMph: number, unit: TempUnit): string {
  if (unit === 'C') {
    const kmh = Math.round(windMph * 1.60934);
    return `${kmh} km/h`;
  }
  return `${Math.round(windMph)} mph`;
}

export function formatUpdatedTime(timestamp: number): string {
  const d = new Date(timestamp);
  let hours = d.getHours();
  const minutes = d.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${ampm}`;
}

export function formatHourShort(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  if (normalized === 0) return '12 AM';
  if (normalized === 12) return '12 PM';
  return normalized < 12 ? `${normalized} AM` : `${normalized - 12} PM`;
}

export function formatWeekday(dateStr: string, dayOffset: number): string {
  if (dayOffset === 0) return 'Today';
  if (dayOffset === 1) return 'Tomorrow';
  if (dayOffset === -1) return 'Yesterday';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function getWeatherConditionLabel(code: number): string {
  if (code === 0) return 'CLEAR';
  if (code === 1) return 'MOSTLY CLEAR';
  if (code === 2) return 'PARTLY CLOUDY';
  if (code === 3) return 'OVERCAST';
  if (code === 45 || code === 48) return 'FOGGY';
  if (code >= 51 && code <= 57) return 'DRIZZLE';
  if (code >= 61 && code <= 67) return 'RAIN';
  if (code >= 71 && code <= 77) return 'SNOW';
  if (code >= 80 && code <= 82) return 'SHOWERS';
  if (code >= 85 && code <= 86) return 'SNOW SHOWERS';
  if (code >= 95) return 'THUNDERSTORM';
  return 'FAIR';
}

export function getWeatherIconName(
  code: number,
  isNight = false
): 'sunny' | 'moon' | 'partly-sunny' | 'cloudy-night' | 'cloud' | 'rainy' | 'snow' | 'thunderstorm' {
  if (code === 0 || code === 1) return isNight ? 'moon' : 'sunny';
  if (code === 2) return isNight ? 'cloudy-night' : 'partly-sunny';
  if (code === 3 || code === 45 || code === 48) return 'cloud';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rainy';
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return 'snow';
  if (code >= 95) return 'thunderstorm';
  return isNight ? 'moon' : 'sunny';
}
