# Feels — Relative Weather App (React Native + Expo SDK 58)

Instead of showing just an isolated temperature, **Feels** tells you how the weather *feels* right now compared to this time yesterday (or tomorrow) in huge, bold typographic headlines.

## Features
- **Typographic Hero (`Right now feels`)**: Massive condensed headlines (`MUCH WARMER`, `A LITTLE COOLER`, `ABOUT THE SAME`) derived from the feels-like temperature delta, paired with animated spring markers on a Skia gradient temperature bar.
- **Draggable Details Sheet**: Gesture-driven Reanimated bottom sheet with activity-adjusted feels-like tabs (`Casual`, `Walk`, `Run`, `Bike`), natural-language summary, 24-hour Skia timeline chart, layer & best-outside cards, and personal calibration feedback chips (`Colder` / `Spot On` / `Warmer`).
- **Detail Views**: Hourly Curve (Skia dual-line comparison), 7-Day Forecast, Conditions (wind, humidity, dew point), and Nationwide Shifts (biggest 24h swings across major US cities).
- **Share Weather Poster**: Live preview in `Story 9:16` or `Square 1:1`, switchable across all 3 themes, exportable via `react-native-view-shot` + `expo-sharing` or `expo-clipboard`.
- **Three Animated Themes**: **Obsidian**, **Swiss Paper**, and **Pure OLED**, with smooth Reanimated `interpolateColor` transitions.
- **Offline-First & 60/120fps**: Instant cached forecast display via Zustand + AsyncStorage, TanStack Query background refresh, Hermes engine, FlashList, and edge-to-edge Android layout with predictive back support.

## Setup & Running Locally

```bash
# 1. Install dependencies
npm install --legacy-peer-deps

# 2. Start Expo dev server
npx expo start

# Run on Android emulator / connected device
npx expo start --android
```

## Testing & Type Checking

```bash
# Run pure logic unit tests (delta headlines, activity feels-like, clothing rules)
npm test

# TypeScript strict check
npm run typecheck
```

## Building for Android with EAS

1. Install and log in to the EAS CLI:
   ```bash
   npm install -g eas-cli
   eas login
   eas init
   ```
2. **Build an installable Android APK** (for testing / sideloading):
   ```bash
   eas build --platform android --profile preview
   ```
3. **Build a Google Play Store AAB** (production release):
   ```bash
   eas build --platform android --profile production
   ```

Build profiles are pre-configured in `eas.json`, and Android edge-to-edge, Hermes, adaptive icons, and predictive back gestures are configured in `app.json`.
