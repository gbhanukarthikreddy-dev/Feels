import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { ThemeName } from '@/theme/tokens';
import { useAppStore } from '@/store/useAppStore';
import { SegmentedControl } from './SegmentedControl';
import { PosterFormat, PosterPreview, PosterData } from './PosterPreview';
import type { useFeelsLikeDelta } from '@/hooks/useFeelsLikeDelta';

interface SharePosterSheetProps {
  visible: boolean;
  onClose: () => void;
  city: string;
  computed: ReturnType<typeof useFeelsLikeDelta>;
}

export const SharePosterSheet = React.memo(function SharePosterSheet({
  visible,
  onClose,
  city,
  computed,
}: SharePosterSheetProps) {
  const { theme, themeName } = useTheme();
  const insets = useSafeAreaInsets();
  const unit = useAppStore((s) => s.unit);

  const [format, setFormat] = useState<PosterFormat>('story');
  const [posterTheme, setPosterTheme] = useState<ThemeName>(themeName);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const posterRef = useRef<React.ComponentRef<typeof View>>(null);

  useEffect(() => {
    if (visible) {
      setPosterTheme(themeName);
      setStatusMessage(null);
    }
  }, [visible, themeName]);

  const posterData: PosterData | null = computed
    ? {
        city,
        topCaption: computed.topCaption,
        headline: computed.headline,
        comparisonCaption: computed.comparisonCaption,
        feelsLikeF: computed.activeFeelsF,
        referenceFeelsF: computed.referenceFeelsF,
        actualTempF: computed.actualTempF,
        deltaF: computed.deltaF,
        conditionLabel: computed.conditionLabel,
        clothingTag: computed.clothing.tag,
        unit,
      }
    : null;

  const handleShare = useCallback(async () => {
    if (!posterRef.current || busy) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setBusy(true);
    setStatusMessage(null);
    try {
      const uri = await captureRef(posterRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
      });
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: 'Share Weather Poster',
        });
      } else {
        setStatusMessage('Sharing is unavailable on this device.');
      }
    } catch {
      setStatusMessage('Could not capture poster image.');
    } finally {
      setBusy(false);
    }
  }, [busy]);

  const handleCopy = useCallback(async () => {
    if (!posterRef.current || busy) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setBusy(true);
    setStatusMessage(null);
    try {
      const base64 = await captureRef(posterRef, {
        format: 'png',
        quality: 1,
        result: 'base64',
      });
      await Clipboard.setImageAsync(base64);
      setStatusMessage('Poster copied to clipboard!');
    } catch {
      if (posterData) {
        await Clipboard.setStringAsync(
          `${posterData.city}: ${posterData.topCaption} ${posterData.headline.headline} ${posterData.comparisonCaption}`
        );
        setStatusMessage('Copied weather summary to clipboard.');
      } else {
        setStatusMessage('Could not copy poster.');
      }
    } finally {
      setBusy(false);
    }
  }, [busy, posterData]);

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
              paddingBottom: Math.max(22, insets.bottom + 14),
            },
          ]}
        >
          {/* Centered header with Done pill (matches Panel 5) */}
          <View style={styles.header}>
            <View style={styles.headerSide} />
            <Text
              style={[
                styles.title,
                {
                  color: theme.colors.textPrimary,
                  fontFamily: theme.typography.bodySemiBold,
                },
              ]}
            >
              Share Weather Poster
            </Text>
            <View style={[styles.headerSide, { alignItems: 'flex-end' }]}>
              <Pressable
                onPress={onClose}
                style={[
                  styles.donePill,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                  },
                ]}
                hitSlop={8}
              >
                <Text
                  style={[
                    styles.doneBtn,
                    {
                      color: theme.colors.textPrimary,
                      fontFamily: theme.typography.bodySemiBold,
                    },
                  ]}
                >
                  Done
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Format Toggle */}
          <SegmentedControl
            variant="light"
            value={format}
            onChange={setFormat}
            options={[
              { value: 'story', label: 'Story 9:16' },
              { value: 'square', label: 'Square 1:1' },
            ]}
          />

          {/* Theme Picker */}
          <SegmentedControl
            variant="light"
            value={posterTheme}
            onChange={setPosterTheme}
            options={[
              { value: 'obsidian', label: 'Obsidian' },
              { value: 'swissPaper', label: 'Swiss Paper' },
              { value: 'pureOled', label: 'Pure OLED' },
            ]}
          />

          {/* Live Poster Preview */}
          <View style={styles.previewStage}>
            {posterData ? (
              <PosterPreview
                data={posterData}
                format={format}
                posterTheme={posterTheme}
                captureRef={posterRef}
              />
            ) : null}
          </View>

          {statusMessage ? (
            <Text
              style={[
                styles.statusText,
                {
                  color: theme.colors.textSecondary,
                  fontFamily: theme.typography.bodyMedium,
                },
              ]}
            >
              {statusMessage}
            </Text>
          ) : null}

          {/* Action Buttons */}
          <View style={styles.actionsRow}>
            <Pressable
              onPress={handleShare}
              disabled={busy || !posterData}
              style={({ pressed }) => [
                styles.primaryBtn,
                {
                  backgroundColor: theme.colors.pillActiveBg,
                  opacity: pressed || busy ? 0.8 : 1,
                },
              ]}
            >
              <Ionicons
                name="share-outline"
                size={17}
                color={theme.colors.pillActiveText}
              />
              <Text
                style={[
                  styles.primaryBtnText,
                  {
                    color: theme.colors.pillActiveText,
                    fontFamily: theme.typography.bodySemiBold,
                  },
                ]}
              >
                Share Poster
              </Text>
            </Pressable>

            <Pressable
              onPress={handleCopy}
              disabled={busy || !posterData}
              style={({ pressed }) => [
                styles.secondaryBtn,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.borderStrong,
                  opacity: pressed || busy ? 0.8 : 1,
                },
              ]}
            >
              <Ionicons
                name="copy-outline"
                size={17}
                color={theme.colors.textPrimary}
              />
              <Text
                style={[
                  styles.secondaryBtnText,
                  {
                    color: theme.colors.textPrimary,
                    fontFamily: theme.typography.bodySemiBold,
                  },
                ]}
              >
                Copy
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 18,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  headerSide: {
    width: 64,
  },
  title: {
    fontSize: 16,
    textAlign: 'center',
  },
  donePill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  doneBtn: {
    fontSize: 13,
  },
  previewStage: {
    minHeight: 374,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: {
    textAlign: 'center',
    fontSize: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  primaryBtn: {
    flex: 1.7,
    height: 48,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    fontSize: 14.5,
  },
  secondaryBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  secondaryBtnText: {
    fontSize: 14.5,
  },
});
