import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { THEMES, THEME_ORDER, ThemeName } from '@/theme/tokens';
import { useAppStore } from '@/store/useAppStore';
import { SegmentedControl } from './SegmentedControl';
import { formatDelta } from '@/lib/formatting';

interface SettingsSheetProps {
  visible: boolean;
  onClose: () => void;
}

export const SettingsSheet = React.memo(function SettingsSheet({
  visible,
  onClose,
}: SettingsSheetProps) {
  const { theme, themeName, setTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const unit = useAppStore((s) => s.unit);
  const setUnit = useAppStore((s) => s.setUnit);
  const personalOffsetF = useAppStore((s) => s.personalOffsetF);
  const resetPersonalOffset = useAppStore((s) => s.resetPersonalOffset);

  const handleThemePress = (next: ThemeName) => {
    if (next !== themeName) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setTheme(next);
    }
  };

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
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.colors.surfaceElevated,
              borderColor: theme.colors.border,
              paddingBottom: Math.max(24, insets.bottom + 14),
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
              Settings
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

          <Text
            style={[
              styles.sectionLabel,
              {
                color: theme.colors.textMuted,
                fontFamily: theme.typography.bodyBold,
              },
            ]}
          >
            THEME
          </Text>
          <View style={styles.themeRow}>
            {THEME_ORDER.map((key) => {
              const t = THEMES[key];
              const isSelected = key === themeName;
              return (
                <Pressable
                  key={key}
                  onPress={() => handleThemePress(key)}
                  style={[
                    styles.themeCard,
                    {
                      backgroundColor: t.colors.background,
                      borderColor: isSelected
                        ? theme.colors.accent
                        : theme.colors.border,
                      borderWidth: isSelected ? 2 : 1,
                    },
                  ]}
                >
                  <View style={styles.swatchDots}>
                    <View style={[styles.dot, { backgroundColor: t.colors.warmer }]} />
                    <View style={[styles.dot, { backgroundColor: t.colors.cooler }]} />
                  </View>
                  <Text
                    style={[
                      styles.themeLabel,
                      {
                        color: t.colors.textPrimary,
                        fontFamily: theme.typography.bodySemiBold,
                      },
                    ]}
                  >
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text
            style={[
              styles.sectionLabel,
              {
                color: theme.colors.textMuted,
                fontFamily: theme.typography.bodyBold,
              },
            ]}
          >
            TEMPERATURE UNITS
          </Text>
          <SegmentedControl
            variant="light"
            value={unit}
            onChange={setUnit}
            options={[
              { value: 'C', label: 'Celsius (°C)' },
              { value: 'F', label: 'Fahrenheit (°F)' },
            ]}
          />

          <Text
            style={[
              styles.sectionLabel,
              {
                color: theme.colors.textMuted,
                fontFamily: theme.typography.bodyBold,
              },
            ]}
          >
            PERSONAL CALIBRATION
          </Text>
          <View
            style={[
              styles.calibrationRow,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.calTitle,
                  {
                    color: theme.colors.textPrimary,
                    fontFamily: theme.typography.bodySemiBold,
                  },
                ]}
              >
                {personalOffsetF === 0
                  ? 'Neutral (0.0°)'
                  : `${formatDelta(personalOffsetF, unit)} offset`}
              </Text>
              <Text
                style={[
                  styles.calSub,
                  {
                    color: theme.colors.textSecondary,
                    fontFamily: theme.typography.bodyRegular,
                  },
                ]}
              >
                Adjusted from your &ldquo;Feel right?&rdquo; feedback chips.
              </Text>
            </View>
            {personalOffsetF !== 0 && (
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  resetPersonalOffset();
                }}
                style={[
                  styles.resetBtn,
                  { borderColor: theme.colors.borderStrong },
                ]}
              >
                <Text
                  style={[
                    styles.resetText,
                    {
                      color: theme.colors.textPrimary,
                      fontFamily: theme.typography.bodySemiBold,
                    },
                  ]}
                >
                  Reset
                </Text>
              </Pressable>
            )}
          </View>
        </View>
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
    marginBottom: 18,
  },
  title: {
    fontSize: 19,
  },
  doneBtn: {
    fontSize: 15,
  },
  sectionLabel: {
    fontSize: 11,
    letterSpacing: 1.4,
    marginTop: 14,
    marginBottom: 8,
  },
  themeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  themeCard: {
    flex: 1,
    borderRadius: 16,
    padding: 12,
    height: 78,
    justifyContent: 'space-between',
  },
  swatchDots: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  themeLabel: {
    fontSize: 12,
  },
  calibrationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 12,
  },
  calTitle: {
    fontSize: 14,
  },
  calSub: {
    fontSize: 12,
    marginTop: 2,
  },
  resetBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  resetText: {
    fontSize: 12,
  },
});
