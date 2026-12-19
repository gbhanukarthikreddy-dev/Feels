import type {
  ActivityType,
  BestOutsideWindow,
  HeadlineResult,
  HourlyPoint,
  TempUnit,
  TimelineSlot,
} from './types';
import { getClothingRecommendation } from './clothing';
import { formatHourShort, formatSwing, formatTemp, formatWind } from './formatting';

/**
 * Pure function deriving the bold typographic headline from the feels-like delta.
 * Thresholds:
 *  - |Δ| < 1.5°  -> ABOUT THE SAME
 *  - 1.5° to < 4° -> A LITTLE WARMER / A LITTLE COOLER
 *  - 4° to <= 8°  -> WARMER / COOLER
 *  - > 8°         -> MUCH WARMER / MUCH COOLER
 */
export function getDeltaHeadline(deltaDegrees: number): HeadlineResult {
  const absDelta = Math.abs(deltaDegrees);

  if (absDelta < 1.5) {
    return {
      headline: 'ABOUT THE SAME',
      lines: ['ABOUT', 'THE SAME'],
      direction: 'same',
      magnitude: 'same',
    };
  }

  const isWarmer = deltaDegrees > 0;
  const dirWord = isWarmer ? 'WARMER' : 'COOLER';
  const direction = isWarmer ? 'warmer' : 'cooler';

  if (absDelta < 4) {
    return {
      headline: `A LITTLE ${dirWord}`,
      lines: ['A LITTLE', dirWord],
      direction,
      magnitude: 'little',
    };
  }

  if (absDelta <= 8) {
    return {
      headline: dirWord,
      lines: [dirWord],
      direction,
      magnitude: 'moderate',
    };
  }

  return {
    headline: `MUCH ${dirWord}`,
    lines: ['MUCH', dirWord],
    direction,
    magnitude: 'much',
  };
}

/**
 * Adjusts base feels-like temperature (°F) for activity level (metabolic heat + wind exposure)
 * and the user's personal calibration offset.
 */
export function adjustFeelsLikeForActivity(
  baseFeelsLikeF: number,
  windSpeedMph: number,
  activity: ActivityType,
  personalOffsetF = 0
): number {
  let adjustment = 0;

  switch (activity) {
    case 'casual':
      adjustment = 0;
      break;
    case 'walk':
      // Light movement warms you slightly, mild wind exposure
      adjustment = 3.0 - Math.min(windSpeedMph * 0.12, 3.5);
      break;
    case 'run':
      // High metabolic heat generation; runners dress ~10-12°F warmer
      adjustment = 11.0 - Math.min(windSpeedMph * 0.18, 5.0);
      break;
    case 'bike':
      // Moderate effort offset by apparent headwind (~12-15 mph)
      adjustment = 5.5 - 4.0 - Math.min(windSpeedMph * 0.35, 8.0);
      break;
  }

  return Number((baseFeelsLikeF + adjustment + personalOffsetF).toFixed(1));
}

function getTempAdjective(feelsLikeF: number): string {
  if (feelsLikeF < 25) return 'frigid';
  if (feelsLikeF < 38) return 'cold';
  if (feelsLikeF < 52) return 'chilly';
  if (feelsLikeF < 64) return 'crisp';
  if (feelsLikeF < 75) return 'mild';
  if (feelsLikeF < 85) return 'warm';
  return 'hot';
}

export function buildNaturalSummary(params: {
  actualTempF: number;
  effectiveFeelsLikeF: number;
  windSpeedMph: number;
  precipProbability: number;
  swingF: number;
  activity: ActivityType;
  unit: TempUnit;
}): string {
  const {
    actualTempF,
    effectiveFeelsLikeF,
    windSpeedMph,
    precipProbability,
    swingF,
    activity,
    unit,
  } = params;

  const clothing = getClothingRecommendation(
    effectiveFeelsLikeF,
    windSpeedMph,
    precipProbability,
    activity
  );
  const adj = getTempAdjective(effectiveFeelsLikeF);
  const airStr = formatTemp(actualTempF, unit, true);
  const feelStr = formatTemp(effectiveFeelsLikeF, unit, true);
  const windStr = formatWind(windSpeedMph, unit);
  const swingStr = formatSwing(swingF, unit);
  const diff = effectiveFeelsLikeF - actualTempF;

  let lead = '';
  if (activity === 'run') {
    lead = `Running effort warms ${airStr} air to a ${adj} ${feelStr} feel`;
  } else if (activity === 'bike') {
    lead = `Riding wind + ${windStr} breeze makes ${airStr} air feel like ${feelStr}`;
  } else if (diff <= -2) {
    lead = `${windStr} wind drops ${airStr} air to a ${adj} ${feelStr} feel`;
  } else if (diff >= 2) {
    lead = `Humidity lifts ${airStr} air to a ${adj} ${feelStr} feel`;
  } else {
    lead = `Calm ${windStr} breeze keeps ${airStr} air feeling like a ${adj} ${feelStr}`;
  }

  return `${lead}; ${clothing.shortLabel.toLowerCase()}. ${swingStr} swing today.`;
}

export function computeTodayTimeline(
  todayHours: HourlyPoint[],
  activity: ActivityType,
  personalOffsetF: number
): TimelineSlot[] {
  if (todayHours.length === 0) return [];

  const findHour = (targetHour: number) =>
    todayHours.find((h) => h.hour === targetHour) ?? todayHours[0];

  const morning = findHour(8);
  const peak = todayHours.reduce(
    (best, h) => (h.apparentTemperatureF > best.apparentTemperatureF ? h : best),
    todayHours[0]
  );
  const evening = findHour(20);

  const makeSlot = (label: TimelineSlot['label'], pt: HourlyPoint): TimelineSlot => {
    const eff = adjustFeelsLikeForActivity(
      pt.apparentTemperatureF,
      pt.windSpeedMph,
      activity,
      personalOffsetF
    );
    const rec = getClothingRecommendation(eff, pt.windSpeedMph, pt.precipProbability, activity);
    return {
      label,
      hourLabel: formatHourShort(pt.hour),
      feelsLikeF: eff,
      tempF: pt.temperatureF,
      clothing: rec.shortLabel,
    };
  };

  return [
    makeSlot('Morning', morning),
    makeSlot('Peak', peak),
    makeSlot('Evening', evening),
  ];
}

export function computeBestOutsideWindow(
  todayHours: HourlyPoint[],
  activity: ActivityType,
  personalOffsetF: number
): BestOutsideWindow {
  const idealTargetF: Record<ActivityType, number> = {
    casual: 68,
    walk: 64,
    run: 55,
    bike: 63,
  };
  const target = idealTargetF[activity];

  const daylight = todayHours.filter((h) => h.hour >= 6 && h.hour <= 20);
  if (daylight.length < 3) {
    return {
      windowLabel: '12 PM – 3 PM',
      reason: 'Warmest part of the day',
      avgFeelsLikeF: todayHours[12]?.apparentTemperatureF ?? 60,
      score: 70,
    };
  }

  const scoreHour = (h: HourlyPoint) => {
    const eff = adjustFeelsLikeForActivity(
      h.apparentTemperatureF,
      h.windSpeedMph,
      activity,
      personalOffsetF
    );
    const tempPenalty = Math.abs(eff - target) * 1.6;
    const precipPenalty = h.precipProbability * 0.7;
    const windPenalty = Math.max(0, h.windSpeedMph - 12) * (activity === 'bike' ? 2.2 : 1.0);
    return Math.max(0, 100 - tempPenalty - precipPenalty - windPenalty);
  };

  let bestStart = 0;
  let bestScore = -1;
  let bestAvgTemp = 60;

  for (let i = 0; i <= daylight.length - 3; i++) {
    const slice = daylight.slice(i, i + 3);
    const avgScore = slice.reduce((acc, h) => acc + scoreHour(h), 0) / 3;
    if (avgScore > bestScore) {
      bestScore = avgScore;
      bestStart = i;
      bestAvgTemp =
        slice.reduce(
          (acc, h) =>
            acc +
            adjustFeelsLikeForActivity(
              h.apparentTemperatureF,
              h.windSpeedMph,
              activity,
              personalOffsetF
            ),
          0
        ) / 3;
    }
  }

  const startHour = daylight[bestStart].hour;
  const endHour = daylight[bestStart + 2].hour + 1;
  const avgWind =
    (daylight[bestStart].windSpeedMph +
      daylight[bestStart + 1].windSpeedMph +
      daylight[bestStart + 2].windSpeedMph) /
    3;
  const avgPrecip =
    (daylight[bestStart].precipProbability +
      daylight[bestStart + 1].precipProbability +
      daylight[bestStart + 2].precipProbability) /
    3;

  let reason = 'Most comfortable window';
  if (avgPrecip < 15 && avgWind < 10) {
    reason = 'Calm winds & dry skies';
  } else if (avgPrecip >= 40) {
    reason = 'Lowest rain chance today';
  } else if (bestAvgTemp < 45) {
    reason = 'Peak warmth for the day';
  }

  return {
    windowLabel: `${formatHourShort(startHour)} – ${formatHourShort(endHour)}`,
    reason,
    avgFeelsLikeF: Number(bestAvgTemp.toFixed(1)),
    score: Math.round(bestScore),
  };
}
