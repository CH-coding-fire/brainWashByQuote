/**
 * Slider Component
 * Uses @react-native-community/slider for reliable gesture handling
 */

import { Colors, FontSizes, FontWeights, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import RNSlider from '@react-native-community/slider';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface SliderProps {
  value: number;
  onValueChange: (value: number) => void;
  onSlidingComplete?: (value: number) => void;
  minimumValue?: number;
  maximumValue?: number;
  step?: number;
  label?: string;
  showValue?: boolean;
  formatValue?: (value: number) => string;
  leftLabel?: string;
  rightLabel?: string;
}

export function Slider({
  value,
  onValueChange,
  onSlidingComplete,
  minimumValue = 0,
  maximumValue = 1,
  step = 0.01,
  label,
  showValue = true,
  formatValue,
  leftLabel,
  rightLabel,
}: SliderProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  
  // Local state for smooth display during sliding
  const [localValue, setLocalValue] = useState(value);
  const [isSliding, setIsSliding] = useState(false);
  
  // Sync local value when prop changes and not sliding
  React.useEffect(() => {
    if (!isSliding) {
      setLocalValue(value);
    }
  }, [value, isSliding]);
  
  const displayedValue = isSliding ? localValue : value;
  const displayValue = formatValue ? formatValue(displayedValue) : displayedValue.toFixed(2);
  
  const handleValueChange = (newValue: number) => {
    setLocalValue(newValue);
    onValueChange(newValue);
  };
  
  const handleSlidingStart = () => {
    setIsSliding(true);
  };
  
  const handleSlidingComplete = (newValue: number) => {
    setIsSliding(false);
    setLocalValue(newValue);
    onSlidingComplete?.(newValue);
  };
  
  return (
    <View style={styles.container}>
      {label && (
        <View style={styles.labelRow}>
          <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
          {showValue && (
            <Text style={[styles.value, { color: colors.primary }]}>
              {displayValue}
            </Text>
          )}
        </View>
      )}
      
      <RNSlider
        style={styles.slider}
        value={displayedValue}
        onValueChange={handleValueChange}
        onSlidingStart={handleSlidingStart}
        onSlidingComplete={handleSlidingComplete}
        minimumValue={minimumValue}
        maximumValue={maximumValue}
        step={step}
        minimumTrackTintColor={colors.primary}
        maximumTrackTintColor={colors.border}
        thumbTintColor={colors.primary}
      />
      
      {(leftLabel || rightLabel) && (
        <View style={styles.labelsRow}>
          <Text style={[styles.extremeLabel, { color: colors.textSecondary }]}>
            {leftLabel}
          </Text>
          <Text style={[styles.extremeLabel, { color: colors.textSecondary }]}>
            {rightLabel}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: Spacing.md,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  label: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
  },
  value: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
  },
  extremeLabel: {
    fontSize: FontSizes.xs,
    maxWidth: '45%',
  },
});
