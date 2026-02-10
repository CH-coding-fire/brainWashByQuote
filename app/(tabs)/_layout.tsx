/**
 * Tab Navigation Layout
 * Includes Home, Library, Settings tabs with FAB for adding quotes
 * Properly handles safe areas for system UI
 */

import React from 'react';
import { StyleSheet, View, TouchableOpacity, Platform } from 'react-native';
import { Tabs, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Spacing, Shadows } from '@/constants/theme';
import { useColors } from '@/hooks/useColors';
import { useTranslation } from '@/hooks/useTranslation';

export default function TabLayout() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  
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
            title: t('tabs.home'),
            headerShown: false,
            tabBarIcon: ({ color }) => (
              <MaterialIcons name="home" size={24} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="library"
          options={{
            title: t('tabs.library'),
            headerShown: false,
            tabBarIcon: ({ color }) => (
              <MaterialIcons name="library-books" size={24} color={color} />
            ),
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
});
