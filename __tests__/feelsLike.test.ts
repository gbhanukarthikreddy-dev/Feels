import {
  adjustFeelsLikeForActivity,
  buildNaturalSummary,
  computeBestOutsideWindow,
  getDeltaHeadline,
} from '@/lib/feelsLike';
import type { HourlyPoint } from '@/lib/types';

describe('getDeltaHeadline', () => {
  it('returns ABOUT THE SAME when |delta| < 1.5', () => {
    expect(getDeltaHeadline(0)).toMatchObject({
      headline: 'ABOUT THE SAME',
      direction: 'same',
      magnitude: 'same',
    });
    expect(getDeltaHeadline(1.4)).toMatchObject({
      headline: 'ABOUT THE SAME',
      direction: 'same',
    });
    expect(getDeltaHeadline(-1.49)).toMatchObject({
      headline: 'ABOUT THE SAME',
      direction: 'same',
    });
  });

  it('returns A LITTLE WARMER / COOLER for 1.5 to < 4', () => {
    expect(getDeltaHeadline(1.5)).toMatchObject({
      headline: 'A LITTLE WARMER',
      direction: 'warmer',
      magnitude: 'little',
    });
    expect(getDeltaHeadline(3.9)).toMatchObject({
      headline: 'A LITTLE WARMER',
      direction: 'warmer',
    });
    expect(getDeltaHeadline(-2.5)).toMatchObject({
      headline: 'A LITTLE COOLER',
      direction: 'cooler',
      magnitude: 'little',
    });
  });

  it('returns WARMER / COOLER for 4 to 8 inclusive', () => {
    expect(getDeltaHeadline(4.0)).toMatchObject({
      headline: 'WARMER',
      direction: 'warmer',
      magnitude: 'moderate',
    });
    expect(getDeltaHeadline(8.0)).toMatchObject({
      headline: 'WARMER',
      direction: 'warmer',
    });
    expect(getDeltaHeadline(-6.2)).toMatchObject({
      headline: 'COOLER',
      direction: 'cooler',
      magnitude: 'moderate',
    });
  });

  it('returns MUCH WARMER / COOLER for > 8', () => {
    expect(getDeltaHeadline(9.2)).toMatchObject({
      headline: 'MUCH WARMER',
      direction: 'warmer',
      magnitude: 'much',
    });
    expect(getDeltaHeadline(-11.9)).toMatchObject({
      headline: 'MUCH COOLER',
      direction: 'cooler',
      magnitude: 'much',
    });
  });
});

describe('adjustFeelsLikeForActivity', () => {
  it('returns base + personal offset for casual', () => {
    expect(adjustFeelsLikeForActivity(40, 10, 'casual', 0)).toBe(40);
    expect(adjustFeelsLikeForActivity(40, 10, 'casual', -2)).toBe(38);
  });

  it('warms feels-like significantly for running', () => {
    const runFeels = adjustFeelsLikeForActivity(40, 5, 'run', 0);
    expect(runFeels).toBeGreaterThan(48);
  });

  it('cools feels-like for biking in windy conditions', () => {
    const bikeFeels = adjustFeelsLikeForActivity(50, 15, 'bike', 0);
    expect(bikeFeels).toBeLessThan(50);
  });
});

describe('buildNaturalSummary', () => {
  it('formats wind-chilled summary cleanly in Fahrenheit', () => {
    const text = buildNaturalSummary({
      actualTempF: 38,
      effectiveFeelsLikeF: 34,
      windSpeedMph: 6,
      precipProbability: 10,
      swingF: 19,
      activity: 'casual',
      unit: 'F',
    });
    expect(text).toContain('6 mph wind');
    expect(text).toContain('38°F');
    expect(text).toContain('34°F');
    expect(text).toContain('19° swing today.');
  });

  it('formats summary in Celsius when unit is C', () => {
    const text = buildNaturalSummary({
      actualTempF: 68,
      effectiveFeelsLikeF: 68,
      windSpeedMph: 5,
      precipProbability: 0,
      swingF: 18,
      activity: 'walk',
      unit: 'C',
    });
    expect(text).toContain('°C');
    expect(text).toContain('km/h');
  });
});

describe('computeBestOutsideWindow', () => {
  it('picks the warmest dry window during daylight hours', () => {
    const hours: HourlyPoint[] = Array.from({ length: 24 }, (_, hour) => ({
      time: `2026-12-20T${String(hour).padStart(2, '0')}:00`,
      hour,
      dayOffset: 0,
      temperatureF: hour >= 12 && hour <= 15 ? 66 : 38,
      apparentTemperatureF: hour >= 12 && hour <= 15 ? 66 : 36,
      windSpeedMph: 5,
      humidity: 45,
      dewPointF: 35,
      weatherCode: 0,
      precipProbability: hour >= 12 && hour <= 15 ? 0 : 60,
    }));

    const best = computeBestOutsideWindow(hours, 'walk', 0);
    expect(best.windowLabel).toMatch(/12 PM|1 PM/);
    expect(best.score).toBeGreaterThan(80);
  });
});
