/**
 * Theme configuration for Brainwash By Quote
 * 
 * Color palette designed for mental health app:
 * - Soft Blue-Green (Teal/Sage) for safety and trust
 * - Low saturation for calm feeling
 * - Warm neutrals to avoid cold clinical feel
 */

import { Platform } from 'react-native';

// Teal/Sage color palette - calming and peaceful
export const Colors = {
  light: {
    // Primary colors
    primary: '#4A9B9B',           // Soft teal - main accent
    primaryLight: '#E8F4F4',      // Teal tint - highlights
    primaryDark: '#3A7B7B',       // Darker teal - pressed states
    secondary: '#8BA888',         // Sage green - secondary accent
    secondaryLight: '#E8F0E6',    // Sage tint
    
    // Backgrounds
    background: '#F7FAF9',        // Off-white with subtle green tint
    surface: '#FFFFFF',           // Pure white cards
    surfaceElevated: '#FFFFFF',   // Elevated surfaces
    
    // Text
    text: '#2D3B36',              // Dark green-gray
    textSecondary: '#6B7B74',     // Muted text
    textTertiary: '#9BA89F',      // Subtle text
    
    // UI elements
    border: '#D4E0DC',            // Soft border
    borderLight: '#E8F0EC',       // Subtle border
    divider: '#E8F0EC',           // Divider lines
    
    // States
    error: '#C76B6B',             // Soft red
    errorLight: '#FDF0F0',        // Error background
    success: '#6B9B6B',           // Soft green
    successLight: '#F0F8F0',      // Success background
    warning: '#B8A06B',           // Soft amber
    warningLight: '#FBF8F0',      // Warning background
    
    // Icons
    icon: '#6B7B74',
    iconActive: '#4A9B9B',
    
    // Tab bar
    tint: '#4A9B9B',
    tabIconDefault: '#9BA89F',
    tabIconSelected: '#4A9B9B',
    
    // Overlays
    overlay: 'rgba(45, 59, 54, 0.5)',
    overlayLight: 'rgba(45, 59, 54, 0.1)',
  },
  dark: {
    // Primary colors
    primary: '#6BB3B3',           // Lighter teal for dark mode
    primaryLight: '#1E2D2D',      // Dark teal surface
    primaryDark: '#8BCBCB',       // Even lighter for pressed
    secondary: '#9BBF98',         // Lighter sage
    secondaryLight: '#1E2B1E',    // Dark sage surface
    
    // Backgrounds
    background: '#1A1F1D',        // Dark with green undertone
    surface: '#242B28',           // Elevated dark surface
    surfaceElevated: '#2D3531',   // More elevated
    
    // Text
    text: '#E8F0EC',              // Light greenish white
    textSecondary: '#9BA89F',     // Muted light text
    textTertiary: '#6B7B74',      // Subtle light text
    
    // UI elements
    border: '#3A4540',            // Dark border
    borderLight: '#2D3531',       // Subtle dark border
    divider: '#2D3531',           // Divider lines
    
    // States
    error: '#E08080',             // Brighter red for dark
    errorLight: '#2D1F1F',        // Error background dark
    success: '#80B080',           // Brighter green for dark
    successLight: '#1F2D1F',      // Success background dark
    warning: '#D4BC7B',           // Brighter amber
    warningLight: '#2D2B1F',      // Warning background dark
    
    // Icons
    icon: '#9BA89F',
    iconActive: '#6BB3B3',
    
    // Tab bar
    tint: '#6BB3B3',
    tabIconDefault: '#6B7B74',
    tabIconSelected: '#6BB3B3',
    
    // Overlays
    overlay: 'rgba(0, 0, 0, 0.7)',
    overlayLight: 'rgba(0, 0, 0, 0.3)',
  },
};

// Consistent spacing scale (base: 4px)
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

// Border radius scale
export const BorderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 24,
  full: 9999,
};

// Font sizes
export const FontSizes = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  display: 40,
};

// Font weights
export const FontWeights = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};

// Shadow styles
export const Shadows = {
  sm: {
    shadowColor: '#2D3B36',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#2D3B36',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  lg: {
    shadowColor: '#2D3B36',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
};

// System fonts
export const Fonts = Platform.select({
  ios: {
    sans: 'System',
    serif: 'Georgia',
    rounded: 'System',
    mono: 'Menlo',
  },
  android: {
    sans: 'Roboto',
    serif: 'serif',
    rounded: 'Roboto',
    mono: 'monospace',
  },
  default: {
    sans: 'System',
    serif: 'serif',
    rounded: 'System',
    mono: 'monospace',
  },
});

// Animation durations
export const Animations = {
  fast: 150,
  normal: 250,
  slow: 350,
};

// Hit slop for touch targets (accessibility)
export const HitSlop = {
  sm: { top: 8, bottom: 8, left: 8, right: 8 },
  md: { top: 12, bottom: 12, left: 12, right: 12 },
  lg: { top: 16, bottom: 16, left: 16, right: 16 },
};
