/**
 * ErrorState Component
 * Displays an error message with retry option
 */

import React from 'react';
import {
  StyleSheet,
  View,
  Text,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Spacing, FontSizes, FontWeights } from '@/constants/theme';
import { useColors } from '@/hooks/useColors';
import { useTranslation } from '@/hooks/useTranslation';
import { Button } from './Button';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title,
  message,
  onRetry,
}: ErrorStateProps) {
  const colors = useColors();
  const { t } = useTranslation();
  
  return (
    <View style={styles.container}>
      <MaterialIcons
        name="error-outline"
        size={64}
        color={colors.error}
        style={styles.icon}
      />
      <Text style={[styles.title, { color: colors.text }]}>{title ?? t('common.errorTitle')}</Text>
      <Text style={[styles.message, { color: colors.textSecondary }]}>
        {message ?? t('common.errorMessage')}
      </Text>
      {onRetry && (
        <View style={styles.actionContainer}>
          <Button title={t('common.tryAgain')} onPress={onRetry} variant="primary" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
  },
  icon: {
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  message: {
    fontSize: FontSizes.md,
    textAlign: 'center',
    lineHeight: 22,
  },
  actionContainer: {
    marginTop: Spacing.xl,
  },
});
