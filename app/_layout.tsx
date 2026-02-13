/**
 * Root Layout
 * Sets up providers for React Query, navigation theme, and status bar
 */

import React, { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, router, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/constants/theme';
import { useColors } from '@/hooks/useColors';
import { configureAudioMode } from '@/services/audioService';
import { useSettings } from '@/hooks/useQuotes';
import { useAppStore } from '@/store/useAppStore';

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 2,
    },
  },
});

// Custom navigation themes based on our color palette
const CustomMentalHealthTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: Colors.mentalHealth.primary,
    background: Colors.mentalHealth.background,
    card: Colors.mentalHealth.surface,
    text: Colors.mentalHealth.text,
    border: Colors.mentalHealth.border,
    notification: Colors.mentalHealth.primary,
  },
};

const CustomPinkTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: Colors.pink.primary,
    background: Colors.pink.background,
    card: Colors.pink.surface,
    text: Colors.pink.text,
    border: Colors.pink.border,
    notification: Colors.pink.primary,
  },
};

const CustomRainbowTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: Colors.rainbow.primary,
    background: Colors.rainbow.background,
    card: Colors.rainbow.surface,
    text: Colors.rainbow.text,
    border: Colors.rainbow.border,
    notification: Colors.rainbow.primary,
  },
};

const CustomDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: Colors.dark.primary,
    background: Colors.dark.background,
    card: Colors.dark.surface,
    text: Colors.dark.text,
    border: Colors.dark.border,
    notification: Colors.dark.primary,
  },
};

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

function RootLayoutInner() {
  const colorScheme = useColorScheme();
  const colors = useColors();
  const { data: settings } = useSettings();
  const setColorMode = useAppStore((state) => state.setColorMode);
  
  const segments = useSegments();
  const hasRedirected = useRef(false);
  
  // Sync colorMode from settings to store
  useEffect(() => {
    if (settings?.colorMode) {
      setColorMode(settings.colorMode);
    }
  }, [settings?.colorMode, setColorMode]);
  
  // Redirect to onboarding if first-time user
  useEffect(() => {
    if (settings === undefined || hasRedirected.current) return;
    
    const onboardingDone = settings?.onboardingCompleted ?? true;
    const inOnboarding = segments[0] === 'onboarding';
    
    if (!onboardingDone && !inOnboarding) {
      hasRedirected.current = true;
      router.replace('/onboarding');
    }
  }, [settings, segments]);
  
  // Select the appropriate theme based on color mode
  // For rainbowSteroids, build theme dynamically from cycling colors
  const navigationTheme = colorScheme === 'rainbowSteroids'
    ? {
        ...DefaultTheme,
        colors: {
          ...DefaultTheme.colors,
          primary: colors.primary,
          background: colors.background,
          card: colors.surface,
          text: colors.text,
          border: colors.border,
          notification: colors.primary,
        },
      }
    : colorScheme === 'dark' ? CustomDarkTheme
    : colorScheme === 'pink' ? CustomPinkTheme
    : colorScheme === 'rainbow' ? CustomRainbowTheme
    : CustomMentalHealthTheme;
  
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <ThemeProvider value={navigationTheme}>
          <View style={{ flex: 1, backgroundColor: colors.background }}>
            <Stack
              screenOptions={{
                headerStyle: {
                  backgroundColor: colors.surface,
                },
                headerTintColor: colors.text,
                headerShadowVisible: false,
                contentStyle: {
                  backgroundColor: colors.background,
                },
              }}
            >
              <Stack.Screen
                name="(tabs)"
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="onboarding"
                options={{
                  headerShown: false,
                  animation: 'fade',
                }}
              />
              <Stack.Screen
                name="edit-quote"
                options={{
                  presentation: 'modal',
                  headerShown: false,
                  animation: 'slide_from_bottom',
                }}
              />
            </Stack>
          </View>
          <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
        </ThemeProvider>
      </SafeAreaProvider>
  );
}

export default function RootLayout() {
  // Configure audio mode on app start
  useEffect(() => {
    configureAudioMode().catch(console.error);
  }, []);
  
  return (
    <QueryClientProvider client={queryClient}>
      <RootLayoutInner />
    </QueryClientProvider>
  );
}
