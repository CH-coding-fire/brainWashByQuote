/**
 * TagChip Component
 * Small chip for displaying tags with optional remove action
 */

import React from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  Text,
  View,
} from 'react-native';
import { Colors, Spacing, BorderRadius, FontSizes, FontWeights } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

interface TagChipProps {
  label: string;
  onPress?: () => void;
  onRemove?: () => void;
  selected?: boolean;
  variant?: 'default' | 'outline' | 'filled';
  size?: 'sm' | 'md';
}

export function TagChip({
  label,
  onPress,
  onRemove,
  selected = false,
  variant = 'default',
  size = 'md',
}: TagChipProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  
  const getBackgroundColor = () => {
    if (selected) {
      return colors.primary;
    }
    switch (variant) {
      case 'filled':
        return colors.primaryLight;
      case 'outline':
        return 'transparent';
      default:
        return colors.primaryLight;
    }
  };
  
  const getTextColor = () => {
    if (selected) {
      return '#FFFFFF';
    }
    return colors.primary;
  };
  
  const getBorderColor = () => {
    if (selected) {
      return colors.primary;
    }
    switch (variant) {
      case 'outline':
        return colors.primary;
      default:
        return 'transparent';
    }
  };
  
  const isSmall = size === 'sm';
  
  const Container = onPress ? TouchableOpacity : View;
  
  return (
    <Container
      style={[
        styles.chip,
        isSmall && styles.chipSmall,
        {
          backgroundColor: getBackgroundColor(),
          borderColor: getBorderColor(),
        },
        variant === 'outline' && styles.outlined,
      ]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityLabel={`Tag: ${label}`}
      accessibilityRole={onPress ? 'button' : 'text'}
    >
      <Text
        style={[
          styles.label,
          isSmall && styles.labelSmall,
          { color: getTextColor() },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
      {onRemove && (
        <TouchableOpacity
          style={styles.removeButton}
          onPress={onRemove}
          hitSlop={{ top: 8, bottom: 8, left: 4, right: 8 }}
          accessibilityLabel={`Remove ${label} tag`}
        >
          <MaterialIcons
            name="close"
            size={isSmall ? 14 : 16}
            color={getTextColor()}
          />
        </TouchableOpacity>
      )}
    </Container>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full,
    marginRight: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  chipSmall: {
    paddingVertical: 2,
    paddingHorizontal: Spacing.sm,
  },
  outlined: {
    borderWidth: 1,
  },
  label: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
  },
  labelSmall: {
    fontSize: FontSizes.xs,
  },
  removeButton: {
    marginLeft: Spacing.xs,
  },
});
