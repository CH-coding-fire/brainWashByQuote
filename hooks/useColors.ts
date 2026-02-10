/**
 * useColors Hook
 * Returns the current color palette based on the active color mode.
 * For 'rainbowSteroids' mode, colors cycle through the rainbow spectrum psychedelically.
 * For all other modes, returns the static palette from Colors.
 */

import { useState, useEffect, useMemo } from 'react';
import { Colors } from '@/constants/theme';
import { useAppStore } from '@/store/useAppStore';

type ColorPalette = typeof Colors.mentalHealth;

// Convert HSL to hex color string
function hslToHex(h: number, s: number, l: number): string {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;

  let r: number, g: number, b: number;
  if (h < 60) { r = c; g = x; b = 0; }
  else if (h < 120) { r = x; g = c; b = 0; }
  else if (h < 180) { r = 0; g = c; b = x; }
  else if (h < 240) { r = 0; g = x; b = c; }
  else if (h < 300) { r = x; g = 0; b = c; }
  else { r = c; g = 0; b = x; }

  const toHex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

// Convert HSL to rgba string
function hslToRgba(h: number, s: number, l: number, a: number): string {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m2 = l - c / 2;

  let r: number, g: number, b: number;
  if (h < 60) { r = c; g = x; b = 0; }
  else if (h < 120) { r = x; g = c; b = 0; }
  else if (h < 180) { r = 0; g = c; b = x; }
  else if (h < 240) { r = 0; g = x; b = c; }
  else if (h < 300) { r = x; g = 0; b = c; }
  else { r = c; g = 0; b = x; }

  return `rgba(${Math.round((r + m2) * 255)}, ${Math.round((g + m2) * 255)}, ${Math.round((b + m2) * 255)}, ${a})`;
}

/**
 * Generate a full psychedelic color palette from a hue offset.
 * Different UI elements are offset by different amounts creating a kaleidoscopic effect.
 */
function generatePsychedelicPalette(hue: number): ColorPalette {
  return {
    // Primary - main hue, vivid
    primary: hslToHex(hue, 85, 55),
    primaryLight: hslToHex(hue, 65, 88),
    primaryDark: hslToHex(hue, 85, 40),

    // Secondary - triadic (120° offset)
    secondary: hslToHex(hue + 120, 75, 55),
    secondaryLight: hslToHex(hue + 120, 50, 88),

    // Background - complementary, pastel
    background: hslToHex(hue + 180, 55, 90),
    surface: hslToHex(hue + 60, 45, 94),
    surfaceElevated: hslToHex(hue + 90, 35, 96),

    // Text - dark with slight hue tint (stays readable)
    text: hslToHex(hue + 240, 30, 15),
    textSecondary: hslToHex(hue + 240, 22, 35),
    textTertiary: hslToHex(hue + 240, 15, 55),

    // UI elements - shifted hue
    border: hslToHex(hue + 60, 60, 68),
    borderLight: hslToHex(hue + 60, 45, 80),
    divider: hslToHex(hue + 60, 30, 85),

    // States - keep recognizable but tinted
    error: hslToHex(0 + (hue * 0.1), 70, 58),
    errorLight: hslToHex(0 + (hue * 0.1), 50, 93),
    success: hslToHex(120 + (hue * 0.1), 55, 45),
    successLight: hslToHex(120 + (hue * 0.1), 35, 92),
    warning: hslToHex(45 + (hue * 0.1), 85, 52),
    warningLight: hslToHex(45 + (hue * 0.1), 55, 92),

    // Icons - offset from primary
    icon: hslToHex(hue + 200, 65, 50),
    iconActive: hslToHex(hue, 85, 55),

    // Tab bar - another offset
    tint: hslToHex(hue + 300, 80, 55),
    tabIconDefault: hslToHex(hue + 180, 25, 55),
    tabIconSelected: hslToHex(hue + 300, 80, 55),

    // Overlays
    overlay: hslToRgba(hue + 240, 25, 15, 0.5),
    overlayLight: hslToRgba(hue + 240, 25, 15, 0.1),
  };
}

// Cycle speed: ~2 degrees per 120ms = full rainbow cycle in ~21 seconds
const CYCLE_INTERVAL_MS = 120;
const HUE_STEP = 2;

/**
 * Returns the current color palette.
 * For 'rainbowSteroids' mode, colors cycle through the spectrum.
 * For other modes, returns the static palette.
 */
export function useColors(): ColorPalette {
  const colorMode = useAppStore((state) => state.colorMode);
  const [hue, setHue] = useState(0);

  useEffect(() => {
    if (colorMode !== 'rainbowSteroids') return;

    const interval = setInterval(() => {
      setHue((prev) => (prev + HUE_STEP) % 360);
    }, CYCLE_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [colorMode]);

  return useMemo(() => {
    if (colorMode === 'rainbowSteroids') {
      return generatePsychedelicPalette(hue);
    }
    return Colors[colorMode] || Colors.mentalHealth;
  }, [colorMode, hue]);
}
