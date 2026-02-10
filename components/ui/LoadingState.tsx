/**
 * LoadingState Component
 * Displays a loading indicator
 */

import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  ActivityIndicator,
} from 'react-native';
import { Spacing, FontSizes } from '@/constants/theme';
import { useColors } from '@/hooks/useColors';
import { useTranslation } from '@/hooks/useTranslation';

interface LoadingStateProps {
  message?: string;
  fullScreen?: boolean;
}

export function LoadingState({
  message,
  fullScreen = true,
}: LoadingStateProps) {
  const colors = useColors();
  const { t } = useTranslation();
  
  return (
    <View style={[styles.container, fullScreen && styles.fullScreen]}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={[styles.message, { color: colors.textSecondary }]}>
        {message ?? t('common.loading')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
  },
  fullScreen: {
    flex: 1,
  },
  message: {
    fontSize: FontSizes.md,
    marginTop: Spacing.lg,
  },
});
