/**
 * Custom Slider Component
 * Since we're avoiding extra libraries, this is a simple implementation
 */

import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  PanResponder,
  GestureResponderEvent,
  LayoutChangeEvent,
} from 'react-native';
import { Colors, Spacing, BorderRadius, FontSizes, FontWeights } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

interface SliderProps {
  value: number;
  onValueChange: (value: number) => void;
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
  
  const [sliderWidth, setSliderWidth] = useState(0);
  const sliderRef = useRef<View>(null);
  
  const clamp = (val: number, min: number, max: number) => {
    return Math.min(Math.max(val, min), max);
  };
  
  const snapToStep = (val: number) => {
    const steps = Math.round((val - minimumValue) / step);
    return clamp(minimumValue + steps * step, minimumValue, maximumValue);
  };
  
  const positionToValue = (position: number) => {
    const ratio = clamp(position / sliderWidth, 0, 1);
    const rawValue = minimumValue + ratio * (maximumValue - minimumValue);
    return snapToStep(rawValue);
  };
  
  const valueToPosition = (val: number) => {
    const ratio = (val - minimumValue) / (maximumValue - minimumValue);
    return ratio * sliderWidth;
  };
  
  const handleLayout = (event: LayoutChangeEvent) => {
    setSliderWidth(event.nativeEvent.layout.width);
  };
  
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt: GestureResponderEvent) => {
        const position = evt.nativeEvent.locationX;
        const newValue = positionToValue(position);
        onValueChange(newValue);
      },
      onPanResponderMove: (evt: GestureResponderEvent) => {
        const position = evt.nativeEvent.locationX;
        const newValue = positionToValue(position);
        onValueChange(newValue);
      },
    })
  ).current;
  
  const fillWidth = sliderWidth > 0 ? valueToPosition(value) : 0;
  const displayValue = formatValue ? formatValue(value) : value.toFixed(2);
  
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
      
      <View
        ref={sliderRef}
        style={[styles.track, { backgroundColor: colors.border }]}
        onLayout={handleLayout}
        {...panResponder.panHandlers}
      >
        <View
          style={[
            styles.fill,
            {
              backgroundColor: colors.primary,
              width: fillWidth,
            },
          ]}
        />
        <View
          style={[
            styles.thumb,
            {
              backgroundColor: colors.primary,
              left: fillWidth - 12,
            },
          ]}
        />
      </View>
      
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
  track: {
    height: 8,
    borderRadius: BorderRadius.full,
    justifyContent: 'center',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: BorderRadius.full,
  },
  thumb: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    top: -8,
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
  },
  extremeLabel: {
    fontSize: FontSizes.xs,
    maxWidth: '45%',
  },
});
