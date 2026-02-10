/**
 * Theme configuration for Brainwash By Quote
 * 
 * Color palette designed for mental health app:
 * - Soft Blue-Green (Teal/Sage) for safety and trust
 * - Low saturation for calm feeling
 * - Warm neutrals to avoid cold clinical feel
 */

import { Platform } from 'react-native';

// Three color palettes for different moods
export const Colors = {
  mentalHealth: {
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
  pink: {
    // Primary colors - Vibrant magenta/pink
    primary: '#FF1493',           // Deep pink - main accent
    primaryLight: '#FFF0F7',      // Soft pink tint - highlights
    primaryDark: '#C71585',       // Darker pink - pressed states
    secondary: '#FF69B4',         // Hot pink - secondary accent
    secondaryLight: '#FFE6F0',    // Light pink tint
    
    // Backgrounds
    background: '#FFF5FA',        // Soft pink-tinted white
    surface: '#FFFFFF',           // Pure white cards
    surfaceElevated: '#FFFFFF',   // Elevated surfaces
    
    // Text
    text: '#4B0082',              // Deep indigo for readability
    textSecondary: '#8B008B',     // Dark magenta for secondary text
    textTertiary: '#BA55D3',      // Medium orchid for subtle text
    
    // UI elements
    border: '#FF69B4',            // Hot pink border
    borderLight: '#FFB6D9',       // Light pink border
    divider: '#FFE6F0',           // Pink divider
    
    // States
    error: '#DC143C',             // Crimson error
    errorLight: '#FFF0F3',        // Light crimson background
    success: '#FF1493',           // Deep pink success (on-theme)
    successLight: '#FFF0F7',      // Light pink success background
    warning: '#FF69B4',           // Hot pink warning
    warningLight: '#FFE6F0',      // Light pink warning background
    
    // Icons
    icon: '#BA55D3',
    iconActive: '#FF1493',
    
    // Tab bar
    tint: '#FF1493',
    tabIconDefault: '#BA55D3',
    tabIconSelected: '#FF1493',
    
    // Overlays
    overlay: 'rgba(255, 20, 147, 0.5)',
    overlayLight: 'rgba(255, 20, 147, 0.1)',
  },
  rainbow: {
    // Primary colors - True rainbow spectrum!
    primary: '#FF6B6B',           // Bright red (ROYGBIV - R)
    primaryLight: '#FFE6E6',      // Light red tint
    primaryDark: '#E63946',       // Darker red
    secondary: '#9B59B6',         // Purple (ROYGBIV - V)
    secondaryLight: '#F4E6FF',    // Light purple tint
    
    // Backgrounds - Light with subtle rainbow tint
    background: '#FFF9FB',        // Very light pink-tinted white
    surface: '#FFFFFF',           // Pure white cards
    surfaceElevated: '#FFFFFF',   // Elevated surfaces
    
    // Text
    text: '#2C3E50',              // Dark blue-gray for readability
    textSecondary: '#7F8C8D',     // Medium gray
    textTertiary: '#BDC3C7',      // Light gray
    
    // UI elements - Using different rainbow colors
    border: '#FFA500',            // Orange (ROYGBIV - O)
    borderLight: '#FFD580',       // Light orange
    divider: '#E8E8E8',           // Neutral light gray
    
    // States - Each uses a different rainbow color
    error: '#E74C3C',             // Red error
    errorLight: '#FADBD8',        // Light red background
    success: '#2ECC71',           // Green success (ROYGBIV - G)
    successLight: '#D5F4E6',      // Light green background
    warning: '#F1C40F',           // Yellow warning (ROYGBIV - Y)
    warningLight: '#FCF3CF',      // Light yellow background
    
    // Icons - Rotating through rainbow colors
    icon: '#3498DB',              // Blue (ROYGBIV - B)
    iconActive: '#E91E63',        // Pink/Magenta
    
    // Tab bar - Multiple colors
    tint: '#FF6B6B',              // Red
    tabIconDefault: '#95A5A6',    // Gray
    tabIconSelected: '#00BCD4',   // Cyan (ROYGBIV - Indigo area)
    
    // Overlays
    overlay: 'rgba(44, 62, 80, 0.5)',
    overlayLight: 'rgba(44, 62, 80, 0.1)',
  },
  rainbowSteroids: {
    // Base static palette (overridden by cycling hook in psychedelic mode)
    // Primary colors
    primary: '#FF6B6B',
    primaryLight: '#FFEDED',
    primaryDark: '#E74C3C',
    secondary: '#9B59B6',
    secondaryLight: '#F5EEF8',

    // Backgrounds
    background: '#E0F2F7',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',

    // Text
    text: '#2C3E50',
    textSecondary: '#34495E',
    textTertiary: '#7F8C8D',

    // UI elements
    border: '#FFA500',
    borderLight: '#FFDAB9',
    divider: '#BDC3C7',

    // States
    error: '#E74C3C',
    errorLight: '#FADBD8',
    success: '#2ECC71',
    successLight: '#D4EFDF',
    warning: '#F1C40F',
    warningLight: '#FCF3CF',

    // Icons
    icon: '#3498DB',
    iconActive: '#2980B9',

    // Tab bar
    tint: '#00BCD4',
    tabIconDefault: '#7F8C8D',
    tabIconSelected: '#00BCD4',

    // Overlays
    overlay: 'rgba(44, 62, 80, 0.5)',
    overlayLight: 'rgba(44, 62, 80, 0.1)',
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
