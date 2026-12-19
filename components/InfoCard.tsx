import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

interface InfoCardProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  accentColor?: string;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export const InfoCard = React.memo(function InfoCard({
  eyebrow,
  title,
  subtitle,
  accentColor,
  children,
  style,
}: InfoCardProps) {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radii.lg,
        },
        style,
      ]}
    >
      <Text
        numberOfLines={1}
        style={[
          styles.eyebrow,
          {
            color: accentColor ?? theme.colors.textMuted,
            fontFamily: theme.typography.bodyBold,
          },
        ]}
      >
        {eyebrow}
      </Text>
      <Text
        style={[
          styles.title,
          {
            color: theme.colors.textPrimary,
            fontFamily: theme.typography.bodyBold,
          },
        ]}
      >
        {title}
      </Text>
      {subtitle ? (
        <Text
          style={[
            styles.subtitle,
            {
              color: theme.colors.textSecondary,
              fontFamily: theme.typography.bodyRegular,
            },
          ]}
        >
          {subtitle}
        </Text>
      ) : null}
      {children}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    padding: 14,
  },
  eyebrow: {
    fontSize: 10,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  title: {
    fontSize: 17,
    lineHeight: 22,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
  },
});
