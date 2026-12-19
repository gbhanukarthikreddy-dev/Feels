import type { ActivityType, ClothingRecommendation } from './types';

/**
 * Pure function that maps effective feels-like temperature (°F), wind speed (mph),
 * precipitation probability (0-100), and activity into a clear clothing recommendation.
 */
export function getClothingRecommendation(
  effectiveFeelsLikeF: number,
  windSpeedMph = 0,
  precipProbability = 0,
  activity: ActivityType = 'casual'
): ClothingRecommendation {
  const isWet = precipProbability >= 45;
  const isWindy = windSpeedMph >= 14;

  if (activity === 'run') {
    if (effectiveFeelsLikeF < 25) {
      return {
        tag: 'THERMAL LAYERS & GLOVES',
        shortLabel: 'Thermal run gear',
        detail: 'Insulated tights, thermal base layer, beanie, and running gloves.',
      };
    }
    if (effectiveFeelsLikeF < 40) {
      return {
        tag: 'LONG SLEEVE & LIGHT GLOVES',
        shortLabel: 'Long sleeve + gloves',
        detail: 'Moisture-wicking long sleeve, light wind vest, and gloves.',
      };
    }
    if (effectiveFeelsLikeF < 55) {
      return {
        tag: 'LIGHT LONG SLEEVE & SHORTS',
        shortLabel: 'Long sleeve & shorts',
        detail: 'Breathable long sleeve top with running shorts.',
      };
    }
    if (effectiveFeelsLikeF < 72) {
      return {
        tag: 'TECH TEE & SHORTS',
        shortLabel: 'Tee & shorts',
        detail: 'Lightweight short-sleeve tech shirt and shorts.',
      };
    }
    return {
      tag: 'SINGLET & SHORTS',
      shortLabel: 'Singlet & shorts',
      detail: 'Ultra-light singlet, shorts, and extra hydration.',
    };
  }

  if (activity === 'bike') {
    if (effectiveFeelsLikeF < 32) {
      return {
        tag: 'WINDPROOF WINTER SHELL',
        shortLabel: 'Windproof winter kit',
        detail: 'Thermal windproof jacket, insulated gloves, and ear warmers.',
      };
    }
    if (effectiveFeelsLikeF < 48) {
      return {
        tag: 'WINDBREAKER & THERMAL LAYER',
        shortLabel: 'Windbreaker + layer',
        detail: 'Wind-blocking shell over a long sleeve with full-finger gloves.',
      };
    }
    if (effectiveFeelsLikeF < 62) {
      return {
        tag: 'LIGHT SHELL OR VEST',
        shortLabel: 'Light wind vest',
        detail: 'Long sleeve jersey or short sleeve with a packable wind vest.',
      };
    }
    return {
      tag: 'SHORT SLEEVE JERSEY',
      shortLabel: 'Short sleeve kit',
      detail: 'Breathable short-sleeve jersey and cycling shorts.',
    };
  }

  if (activity === 'walk') {
    if (effectiveFeelsLikeF < 25) {
      return {
        tag: 'HEAVY WINTER COAT',
        shortLabel: 'Heavy coat',
        detail: 'Insulated parka, scarf, hat, and warm gloves.',
      };
    }
    if (effectiveFeelsLikeF < 42) {
      return {
        tag: 'WINTER COAT',
        shortLabel: 'Winter coat',
        detail: isWindy
          ? 'Warm coat with wind protection and light gloves.'
          : 'Warm winter coat over a comfortable layer.',
      };
    }
    if (effectiveFeelsLikeF < 56) {
      return {
        tag: isWet ? 'RAIN JACKET OR FLEECE' : 'JACKET OR FLEECE',
        shortLabel: 'Jacket or fleece',
        detail: isWet
          ? 'Water-resistant jacket over a light mid-layer.'
          : 'Medium jacket, fleece, or light sweater.',
      };
    }
    if (effectiveFeelsLikeF < 68) {
      return {
        tag: 'LIGHT LONG SLEEVE',
        shortLabel: 'Light long sleeve',
        detail: 'Comfortable long sleeve, cardigan, or light overshirt.',
      };
    }
    if (effectiveFeelsLikeF < 78) {
      return {
        tag: 'T-SHIRT & LIGHT BOTTOMS',
        shortLabel: 'T-shirt weather',
        detail: 'Short sleeves with jeans, chinos, or shorts.',
      };
    }
    return {
      tag: 'LIGHTWEIGHT & BREATHABLE',
      shortLabel: 'Light summer wear',
      detail: 'Airy tee or tank, shorts, and sunglasses.',
    };
  }

  // Default: casual
  if (effectiveFeelsLikeF < 22) {
    return {
      tag: 'HEAVY WINTER COAT',
      shortLabel: 'Heavy coat',
      detail: 'Full winter parka, beanie, scarf, and insulated gloves.',
    };
  }
  if (effectiveFeelsLikeF < 38) {
    return {
      tag: 'WINTER COAT',
      shortLabel: 'Winter coat',
      detail: isWindy
        ? 'Insulated winter coat—wind adds extra bite.'
        : 'Warm winter coat and a cozy base layer.',
    };
  }
  if (effectiveFeelsLikeF < 52) {
    return {
      tag: isWet ? 'RAIN JACKET & LAYERS' : 'JACKET OR FLEECE',
      shortLabel: 'Jacket or fleece',
      detail: isWet
        ? 'Waterproof shell with a warm layer underneath.'
        : 'Midweight jacket, fleece, or hoodie.',
    };
  }
  if (effectiveFeelsLikeF < 64) {
    return {
      tag: 'LIGHT JACKET OR SWEATER',
      shortLabel: 'Light layer',
      detail: isWindy
        ? 'Light windbreaker or layered long sleeve.'
        : 'Sweater, flannel, or light jacket.',
    };
  }
  if (effectiveFeelsLikeF < 73) {
    return {
      tag: 'LIGHT LONG SLEEVE & SHORTS',
      shortLabel: 'Light & easy',
      detail: 'T-shirt or light long sleeve; comfortable all around.',
    };
  }
  if (effectiveFeelsLikeF < 83) {
    return {
      tag: 'T-SHIRT & SHORTS',
      shortLabel: 'T-shirt & shorts',
      detail: 'Short sleeves and breathable fabrics.',
    };
  }
  return {
    tag: 'COOL & BREATHABLE',
    shortLabel: 'Ultra-light wear',
    detail: 'Lightweight cotton or linen, shade, and water.',
  };
}
