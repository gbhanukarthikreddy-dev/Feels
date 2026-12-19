import { useMemo } from 'react';
import { useAppStore } from '@/store/useAppStore';
import {
  adjustFeelsLikeForActivity,
  buildNaturalSummary,
  computeBestOutsideWindow,
  computeTodayTimeline,
  getDeltaHeadline,
} from '@/lib/feelsLike';
import { getClothingRecommendation } from '@/lib/clothing';
import { formatHourShort, getWeatherConditionLabel } from '@/lib/formatting';
import type { WeatherData } from '@/lib/types';

export function useFeelsLikeDelta(weather: WeatherData | undefined) {
  const unit = useAppStore((s) => s.unit);
  const compareTarget = useAppStore((s) => s.compareTarget);
  const compareMode = useAppStore((s) => s.compareMode);
  const activity = useAppStore((s) => s.activity);
  const personalOffsetF = useAppStore((s) => s.personalOffsetF);

  return useMemo(() => {
    if (!weather || weather.hourly.length < 48 || weather.daily.length < 3) {
      return null;
    }

    const nowIdx = weather.currentHourIndex;
    const current = weather.hourly[nowIdx];
    const yesterdaySameHour = weather.hourly[Math.max(0, nowIdx - 24)];
    const tomorrowSameHour =
      weather.hourly[Math.min(weather.hourly.length - 1, nowIdx + 24)];

    const yesterdayDaily = weather.daily[0];
    const todayDaily = weather.daily[1];
    const tomorrowDaily = weather.daily[2];

    const todayHours = weather.hourly.filter((h) => h.dayOffset === 0);

    // Base vs activity-adjusted feels-like for current hour
    const currentEffectiveFeelsF = adjustFeelsLikeForActivity(
      current.apparentTemperatureF,
      current.windSpeedMph,
      activity,
      personalOffsetF
    );

    const compareHourPoint =
      compareTarget === 'yesterday' ? yesterdaySameHour : tomorrowSameHour;

    const compareHourEffectiveFeelsF = adjustFeelsLikeForActivity(
      compareHourPoint.apparentTemperatureF,
      compareHourPoint.windSpeedMph,
      activity,
      personalOffsetF
    );

    let activeFeelsF = currentEffectiveFeelsF;
    let referenceFeelsF = compareHourEffectiveFeelsF;
    let actualTempF = current.temperatureF;

    if (compareMode === 'high') {
      // Compare daily highs
      activeFeelsF = Number((todayDaily.apparentMaxF + personalOffsetF).toFixed(1));
      referenceFeelsF = Number(
        (
          (compareTarget === 'yesterday'
            ? yesterdayDaily.apparentMaxF
            : tomorrowDaily.apparentMaxF) + personalOffsetF
        ).toFixed(1)
      );
      actualTempF = todayDaily.tempMaxF;
    }

    // Delta: when comparing to yesterday -> (today - yesterday); when comparing to tomorrow -> (tomorrow - today) or (today - tomorrow)?
    // Screen 1 phrasing: "RIGHT NOW FEELS [MUCH WARMER] THAN THIS TIME YESTERDAY" -> today - yesterday.
    // When comparing to tomorrow: "RIGHT NOW FEELS [MUCH WARMER] THAN THIS TIME TOMORROW" -> today - tomorrow.
    // This keeps the sentence grammatically accurate in both modes!
    const deltaF = Number((activeFeelsF - referenceFeelsF).toFixed(1));
    const headline = getDeltaHeadline(deltaF);

    const comparisonCaption =
      compareMode === 'sameTime'
        ? compareTarget === 'yesterday'
          ? 'THAN THIS TIME YESTERDAY'
          : 'THAN THIS TIME TOMORROW'
        : compareTarget === 'yesterday'
        ? "THAN YESTERDAY'S HIGH"
        : "THAN TOMORROW'S HIGH";

    const topCaption = compareMode === 'sameTime' ? 'RIGHT NOW FEELS' : "TODAY'S HIGH FEELS";

    const clothing = getClothingRecommendation(
      currentEffectiveFeelsF,
      current.windSpeedMph,
      current.precipProbability,
      activity
    );

    const conditionLabel = getWeatherConditionLabel(current.weatherCode);

    // Today's swing info
    const peakHour = todayHours.reduce(
      (best, h) => (h.temperatureF > best.temperatureF ? h : best),
      todayHours[0] ?? current
    );
    const lowHour = todayHours.reduce(
      (best, h) => (h.temperatureF < best.temperatureF ? h : best),
      todayHours[0] ?? current
    );
    const swingF = Math.max(0, todayDaily.tempMaxF - todayDaily.tempMinF);

    const summary = buildNaturalSummary({
      actualTempF: current.temperatureF,
      effectiveFeelsLikeF: currentEffectiveFeelsF,
      windSpeedMph: current.windSpeedMph,
      precipProbability: current.precipProbability,
      swingF,
      activity,
      unit,
    });

    const timeline = computeTodayTimeline(todayHours, activity, personalOffsetF);
    const bestOutside = computeBestOutsideWindow(todayHours, activity, personalOffsetF);

    return {
      current,
      yesterdaySameHour,
      tomorrowSameHour,
      todayDaily,
      todayHours,
      activeFeelsF,
      referenceFeelsF,
      actualTempF,
      currentEffectiveFeelsF,
      deltaF,
      headline,
      topCaption,
      comparisonCaption,
      clothing,
      conditionLabel,
      swingF,
      todayLowF: todayDaily.tempMinF,
      todayHighF: todayDaily.tempMaxF,
      peakHourLabel: formatHourShort(peakHour.hour),
      lowHourLabel: formatHourShort(lowHour.hour),
      summary,
      timeline,
      bestOutside,
    };
  }, [weather, unit, compareTarget, compareMode, activity, personalOffsetF]);
}
