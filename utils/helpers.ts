/**
 * Helper utilities for the app
 */

/**
 * Generates a unique ID (React Native compatible)
 * Uses timestamp + random string instead of uuid which requires crypto
 */
export function generateId(): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 15);
  const randomPart2 = Math.random().toString(36).substring(2, 15);
  return `${timestamp}-${randomPart}-${randomPart2}`;
}

/**
 * Formats milliseconds into HH:MM:SS format
 */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => n.toString().padStart(2, '0');

  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

/**
 * Formats a timestamp to a readable date string
 */
export function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Formats a timestamp to a readable time string
 */
export function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Converts frequency value and unit to milliseconds
 */
export function frequencyToMs(value: number, unit: 'seconds' | 'minutes' | 'hours'): number {
  switch (unit) {
    case 'seconds':
      return value * 1000;
    case 'minutes':
      return value * 60 * 1000;
    case 'hours':
      return value * 60 * 60 * 1000;
    default:
      return value * 1000;
  }
}

/**
 * Truncates a string with ellipsis
 */
export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength - 3) + '...';
}

/**
 * Capitalizes the first letter of a string
 */
export function capitalize(str: string): string {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Debounce function
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  
  return (...args: Parameters<T>) => {
    if (timeout) {
      clearTimeout(timeout);
    }
    timeout = setTimeout(() => {
      func(...args);
    }, wait);
  };
}

/**
 * Checks if a string matches any of the search terms
 */
export function matchesSearch(
  text: string,
  searchTerms: string[],
  mode: 'AND' | 'OR'
): boolean {
  if (searchTerms.length === 0) return true;
  
  const lowerText = text.toLowerCase();
  const lowerTerms = searchTerms.map(t => t.toLowerCase());

  if (mode === 'OR') {
    return lowerTerms.some(term => lowerText.includes(term));
  } else {
    return lowerTerms.every(term => lowerText.includes(term));
  }
}

/**
 * Sorts sources alphabetically with selected ones first
 */
export function sortSources<T extends { source: string; selectedCount: number }>(
  sources: T[]
): T[] {
  return [...sources].sort((a, b) => {
    // Selected sources first
    const aSelected = a.selectedCount > 0;
    const bSelected = b.selectedCount > 0;
    
    if (aSelected && !bSelected) return -1;
    if (!aSelected && bSelected) return 1;
    
    // Then alphabetically
    return a.source.localeCompare(b.source);
  });
}

/**
 * Simple language detection based on character ranges
 * Returns a best-guess language code
 */
export function detectLanguage(text: string): string {
  // Remove whitespace and punctuation for analysis
  const cleanText = text.replace(/[\s\p{P}]/gu, '');
  
  if (!cleanText) return 'en-US';

  // Check for CJK characters
  const cjkRegex = /[\u4e00-\u9fff\u3400-\u4dbf]/;
  const japaneseRegex = /[\u3040-\u309f\u30a0-\u30ff]/;
  const koreanRegex = /[\uac00-\ud7af\u1100-\u11ff]/;
  const arabicRegex = /[\u0600-\u06ff]/;
  const cyrillicRegex = /[\u0400-\u04ff]/;
  const thaiRegex = /[\u0e00-\u0e7f]/;
  const devanagariRegex = /[\u0900-\u097f]/;
  const vietnameseRegex = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

  if (japaneseRegex.test(cleanText)) return 'ja-JP';
  if (koreanRegex.test(cleanText)) return 'ko-KR';
  if (cjkRegex.test(cleanText)) return 'zh-CN';
  if (arabicRegex.test(cleanText)) return 'ar-SA';
  if (cyrillicRegex.test(cleanText)) return 'ru-RU';
  if (thaiRegex.test(cleanText)) return 'th-TH';
  if (devanagariRegex.test(cleanText)) return 'hi-IN';
  if (vietnameseRegex.test(cleanText)) return 'vi-VN';

  // Default to English
  return 'en-US';
}

/**
 * Validates a recording path
 */
export function isValidRecordingPath(path: string | undefined): boolean {
  if (!path) return false;
  return path.endsWith('.m4a') || path.endsWith('.mp3') || path.endsWith('.wav');
}

/**
 * Gets file name from path
 */
export function getFileName(path: string): string {
  const parts = path.split('/');
  return parts[parts.length - 1] || path;
}

/**
 * Clamps a number between min and max
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
