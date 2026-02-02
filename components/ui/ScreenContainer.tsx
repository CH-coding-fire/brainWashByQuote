/**
 * Screen Container Component
 * Provides consistent screen layout with safe area handling
 * Ensures content doesn't render under system UI (status bar, navigation bar)
 */

import React from 'react';
import { StyleSheet, View, ScrollView, ViewStyle, RefreshControl } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

interface ScreenContainerProps {
  children: React.ReactNode;
  scrollable?: boolean;
  padded?: boolean;
  style?: ViewStyle;
  contentContainerStyle?: ViewStyle;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Whether to include top safe area inset (default: true) */
  safeTop?: boolean;
  /** Whether to include bottom safe area inset (default: false, as tabs handle this) */
  safeBottom?: boolean;
}

export function ScreenContainer({
  children,
  scrollable = false,
  padded = true,
  style,
  contentContainerStyle,
  refreshing,
  onRefresh,
  safeTop = true,
  safeBottom = false,
}: ScreenContainerProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const insets = useSafeAreaInsets();
  
  // Build edges array based on props
  const edges: ('top' | 'bottom' | 'left' | 'right')[] = ['left', 'right'];
  if (safeTop) edges.push('top');
  if (safeBottom) edges.push('bottom');
  
  const containerStyle = [
    styles.container,
    { backgroundColor: colors.background },
    padded && styles.padded,
    style,
  ];
  
  if (scrollable) {
    return (
      <SafeAreaView 
        style={[styles.safeArea, { backgroundColor: colors.background }]} 
        edges={edges}
      >
        <ScrollView
          style={containerStyle}
          contentContainerStyle={[
            styles.scrollContent, 
            // Add extra padding at bottom for scroll content
            { paddingBottom: Spacing.xxl + (safeBottom ? 0 : insets.bottom) },
            contentContainerStyle,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing ?? false}
                onRefresh={onRefresh}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    );
  }
  
  return (
    <SafeAreaView 
      style={[styles.safeArea, { backgroundColor: colors.background }]} 
      edges={edges}
    >
      <View style={containerStyle}>
        {children}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  padded: {
    paddingHorizontal: Spacing.lg,
  },
  scrollContent: {
    flexGrow: 1,
  },
});
