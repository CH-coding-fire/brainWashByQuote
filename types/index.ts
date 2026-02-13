// Core data types for the Brainwash By Quote app

export interface Quote {
  id: string;
  source: string;         // Person or book name (e.g., "Albert Einstein")
  content: string;        // The quote text
  tags: string[];         // Array of tag IDs
  audioType: 'tts' | 'recording';
  recordingPath?: string; // Path to recorded audio file (for audioType === 'recording')
  language: string;       // TTS language code (e.g., 'en-US', 'zh-CN')
  createdAt: number;      // Unix timestamp
}

export interface Tag {
  id: string;
  name: string;
}

export interface Playlist {
  id: string;
  name: string;
  quoteIds: string[];
  createdAt: number;
}

export interface Settings {
  frequencyValue: number;
  frequencyUnit: 'seconds' | 'minutes' | 'hours';
  probabilityBalance: number; // 0 = source-weighted (equal per source), 1 = quote-weighted (equal per quote)
  colorMode: 'mentalHealth' | 'pink' | 'rainbow' | 'rainbowSteroids' | 'dark';
  quoteDisplayDuration: number; // How long (in seconds) to show the current quote on home screen
  readSourceAfterQuote: boolean; // After playing quote, also read the source aloud
  debugMode: boolean; // Show technical indicators like countdown timer on home screen
  language: string; // UI display language code (e.g., 'en-US', 'zh-CN')
  onboardingCompleted: boolean; // Whether the first-time onboarding wizard has been completed
}

export interface AppData {
  version: number;
  quotes: Quote[];
  tags: Tag[];
  playlists: Playlist[];
  settings: Settings;
}

// Playback state
export type PlaybackStatus = 'running' | 'stopped';

export interface PlaybackState {
  status: PlaybackStatus;
  cumulativeTimeMs: number;
  currentQuoteId: string | null;
  lastPlayedAt: number | null;
}

// Search/Filter types
export interface SearchFilters {
  keywords: string[];
  tagIds: string[];
  searchMode: 'AND' | 'OR';
}

// Grouped quotes by source for display
export interface SourceGroup {
  source: string;
  quotes: Quote[];
  matchingQuotes: Quote[];    // Quotes matching current filters
  selectedCount: number;       // Number of quotes in current playlist
  totalCount: number;          // Total quotes from this source
  isExpanded: boolean;
}

// Form types for Add Quote
export interface AddQuoteFormData {
  source: string;
  content: string;
  audioType: 'tts' | 'recording';
  language: string;
  tags: string[];
  recordingUri?: string;
}

// Export data structure
export interface ExportData {
  version: number;
  exportedAt: number;
  quotes: Quote[];
  tags: Tag[];
  playlists: Playlist[];
  settings: Settings;
}

// Language options for TTS
export interface LanguageOption {
  code: string;
  name: string;
  flag: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en-US', name: 'English (US)', flag: '🇺🇸' },
  { code: 'en-GB', name: 'English (UK)', flag: '🇬🇧' },
  { code: 'zh-CN', name: 'Chinese (Simplified)', flag: '🇨🇳' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', flag: '🇹🇼' },
  { code: 'yue-HK', name: 'Cantonese (Hong Kong)', flag: '🇭🇰' },
  { code: 'ja-JP', name: 'Japanese', flag: '🇯🇵' },
  { code: 'ko-KR', name: 'Korean', flag: '🇰🇷' },
  { code: 'es-ES', name: 'Spanish (Spain)', flag: '🇪🇸' },
  { code: 'es-MX', name: 'Spanish (Mexico)', flag: '🇲🇽' },
  { code: 'fr-FR', name: 'French', flag: '🇫🇷' },
  { code: 'de-DE', name: 'German', flag: '🇩🇪' },
  { code: 'it-IT', name: 'Italian', flag: '🇮🇹' },
  { code: 'pt-BR', name: 'Portuguese (Brazil)', flag: '🇧🇷' },
  { code: 'ru-RU', name: 'Russian', flag: '🇷🇺' },
  { code: 'ar-SA', name: 'Arabic', flag: '🇸🇦' },
  { code: 'hi-IN', name: 'Hindi', flag: '🇮🇳' },
  { code: 'th-TH', name: 'Thai', flag: '🇹🇭' },
  { code: 'vi-VN', name: 'Vietnamese', flag: '🇻🇳' },
];

// Import default quotes and tags
import { DEFAULT_QUOTES, DEFAULT_TAGS } from './defaultQuotes';

// Default values
export const DEFAULT_SETTINGS: Settings = {
  frequencyValue: 10,
  frequencyUnit: 'seconds',
  probabilityBalance: 1, // Default to quote-weighted
  colorMode: 'mentalHealth',
  quoteDisplayDuration: 30, // Show quote for 30 seconds by default
  readSourceAfterQuote: false, // Don't read source by default
  debugMode: false, // Hide technical indicators by default
  language: 'en-US', // Default UI language
  onboardingCompleted: false, // First-time users see onboarding
};

export const DEFAULT_APP_DATA: AppData = {
  version: 1,
  quotes: DEFAULT_QUOTES,
  tags: DEFAULT_TAGS,
  playlists: [],
  settings: DEFAULT_SETTINGS,
};
