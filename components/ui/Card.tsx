/**
 * Card Component
 * Reusable card container with consistent styling
 */

import React from 'react';
import {
  StyleSheet,
  View,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';
import { Colors, Spacing, BorderRadius, Shadows } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  elevated?: boolean;
  bordered?: boolean;
  padded?: boolean;
}

export function Card({
  children,
  onPress,
  style,
  elevated = true,
  bordered = false,
  padded = true,
}: CardProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  
  const cardStyle = [
    styles.card,
    {
      backgroundColor: colors.surface,
    },
    elevated && Shadows.md,
    bordered && {
      borderWidth: 1,
      borderColor: colors.border,
    },
    padded && styles.padded,
    style,
  ];
  
  if (onPress) {
    return (
      <TouchableOpacity
        style={cardStyle}
        onPress={onPress}
        activeOpacity={0.7}
        accessibilityRole="button"
      >
        {children}
      </TouchableOpacity>
    );
  }
  
  return <View style={cardStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: BorderRadius.lg,
  },
  padded: {
    padding: Spacing.lg,
  },
});
