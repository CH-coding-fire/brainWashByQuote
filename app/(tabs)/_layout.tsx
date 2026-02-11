/**
 * Tab Navigation Layout
 * Includes Play, Playlist, Settings tabs with FAB for adding quotes
 * Properly handles safe areas for system UI
 */

import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, TouchableOpacity, Platform, Text } from 'react-native';
import { Tabs, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { BorderRadius, FontSizes, FontWeights, Spacing, Shadows } from '@/constants/theme';
import { useColors } from '@/hooks/useColors';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';

export default function TabLayout() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  
  // Playlist tooltip state
  const showLibraryTooltip = useAppStore((state) => state.showLibraryTooltip);
  const setShowLibraryTooltip = useAppStore((state) => state.setShowLibraryTooltip);
  const tooltipOpacity = useRef(new Animated.Value(0)).current;
  const fadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  // Animate tooltip in/out
  useEffect(() => {
    if (showLibraryTooltip) {
      // Fade in
      Animated.timing(tooltipOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
      
      // Auto-fade out after 10 seconds
      fadeTimerRef.current = setTimeout(() => {
        Animated.timing(tooltipOpacity, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }).start(() => {
          setShowLibraryTooltip(false);
        });
      }, 10000);
    } else {
      // Immediately hide
      tooltipOpacity.setValue(0);
      if (fadeTimerRef.current) {
        clearTimeout(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
    }
    
    return () => {
      if (fadeTimerRef.current) {
        clearTimeout(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
    };
  }, [showLibraryTooltip]);
  
  // Dismiss tooltip immediately
  const dismissTooltip = () => {
    if (fadeTimerRef.current) {
      clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    tooltipOpacity.setValue(0);
    setShowLibraryTooltip(false);
  };
  
  // Ensure minimum bottom padding for Android gesture navigation
  // Some Android devices report 0 for insets.bottom even with gesture nav
  // Use a larger value (24) to ensure clearance from gesture area
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'android' ? 24 : 0);
  
  // Tab bar base height (without safe area)
  const TAB_BAR_BASE_HEIGHT = 60;
  // Total height including safe area for FAB positioning
  const totalTabBarHeight = TAB_BAR_BASE_HEIGHT + bottomInset;
  
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.tabIconDefault,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            borderTopWidth: StyleSheet.hairlineWidth,
            height: totalTabBarHeight,
            paddingBottom: bottomInset,
            paddingTop: 8,
          },
          tabBarItemStyle: {
            paddingVertical: 4,
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '500',
            marginBottom: 2,
          },
          headerStyle: {
            backgroundColor: colors.surface,
          },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          tabBarHideOnKeyboard: true,
        }}
        safeAreaInsets={{ bottom: 0 }} // We handle safe area manually
      >
        <Tabs.Screen
          name="index"
          options={{
            title: t('tabs.play'),
            headerShown: false,
            tabBarIcon: ({ color }) => (
              <MaterialIcons name="play-circle-filled" size={24} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="library"
          options={{
            title: t('tabs.playlist'),
            headerShown: false,
            tabBarIcon: ({ color }) => (
              <MaterialIcons name="playlist-play" size={24} color={color} />
            ),
          }}
          listeners={{
            tabPress: () => {
              if (showLibraryTooltip) {
                dismissTooltip();
              }
            },
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: t('tabs.settings'),
            headerShown: false,
            tabBarIcon: ({ color }) => (
              <MaterialIcons name="settings" size={24} color={color} />
            ),
          }}
        />
      </Tabs>
      
      {/* Playlist tooltip speech bubble - positioned above the Playlist tab (center tab) */}
      {showLibraryTooltip && (
        <Animated.View
          style={[
            styles.tooltipContainer,
            {
              bottom: totalTabBarHeight + Spacing.sm,
              opacity: tooltipOpacity,
            },
          ]}
          pointerEvents="none"
        >
          <View style={[styles.tooltipBubble, { backgroundColor: colors.primary }, Shadows.md]}>
            <MaterialIcons name="touch-app" size={18} color="#FFFFFF" style={{ marginRight: Spacing.xs }} />
            <Text style={styles.tooltipText}>
              {t('home.tapPlaylistHint')}
            </Text>
          </View>
          {/* Downward-pointing triangle / caret */}
          <View style={[styles.tooltipArrow, { borderTopColor: colors.primary }]} />
        </Animated.View>
      )}
      
      {/* Floating Action Button - positioned above tab bar */}
      <TouchableOpacity
        style={[
          styles.fab,
          { 
            backgroundColor: colors.primary,
            bottom: totalTabBarHeight + Spacing.md,
          },
          Shadows.lg,
        ]}
        onPress={() => router.push('/add-quote')}
        activeOpacity={0.8}
        accessibilityLabel={t('tabs.addQuote')}
        accessibilityRole="button"
      >
        <MaterialIcons name="add" size={28} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  fab: {
    position: 'absolute',
    right: Spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  tooltipContainer: {
    position: 'absolute',
    alignSelf: 'center',
    alignItems: 'center',
    zIndex: 200,
  },
  tooltipBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    maxWidth: 260,
  },
  tooltipText: {
    color: '#FFFFFF',
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    flexShrink: 1,
  },
  tooltipArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
});
