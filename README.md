# Brainwash By Quote

A mental health mobile app that plays inspirational quotes randomly to train your mind with positive affirmations.

## Features

- **Quote Playback**: Randomly plays quotes using Text-to-Speech or recorded audio
- **Playlist Management**: Create and save custom playlists of quotes
- **Search & Filter**: Find quotes by keywords, sources, or tags with AND/OR logic
- **Multi-language TTS**: Supports 18+ languages including Cantonese (yue-HK) for authentic pronunciation
- **Voice Recording**: Record your own voice for personalized quote playback
- **Configurable Randomness**: Adjust probability distribution between sources and quotes
- **Background Audio**: Continues playing when app is in background
- **Data Export**: Export all data as a ZIP file with recordings

## Tech Stack

- **Framework**: React Native with Expo (TypeScript), Expo SDK 54
- **State Management**: 
  - React Query for async data operations
  - Zustand for local UI state
- **Forms**: react-hook-form + zod validation
- **Audio**: expo-av (recording) + expo-audio (playback) + expo-speech (TTS)
  - Hybrid approach: expo-av for recording (non-hook API), expo-audio for playback
  - Cantonese TTS uses `yue-HK` language code for authentic pronunciation
- **Storage**: AsyncStorage + expo-file-system
- **Export**: jszip + expo-sharing

## How to Run

### Prerequisites

- Node.js 18+ installed
- Expo Go app on your mobile device (iOS or Android)

### Installation

```bash
# Install dependencies
npm install

# Start the development server
npx expo start
```

### Running on Device

1. Scan the QR code with Expo Go (Android) or Camera app (iOS)
2. The app will load on your device

### Running on Emulator

```bash
# iOS Simulator (macOS only)
npx expo start --ios

# Android Emulator
npx expo start --android
```

## App Structure

```
app/
├── (tabs)/
│   ├── _layout.tsx      # Tab navigation with FAB
│   ├── index.tsx        # Home - Playback controls
│   ├── library.tsx      # Library - Search/Playlists
│   └── settings.tsx     # Settings - Config/Export
├── _layout.tsx          # Root layout with providers
└── add-quote.tsx        # Add Quote modal

components/ui/           # Reusable UI components
hooks/                   # Custom hooks
services/                # Audio, storage, export services
store/                   # Zustand store
types/                   # TypeScript types
utils/                   # Utility functions
constants/               # Theme and constants
```

## Screens

### Home (Screen A)
- Play/Stop button with status indicator
- Cumulative time display
- Current quote display when playing
- Test sound button
- Randomness setting preview

### Library (Screen B)
- Search bar with AND/OR toggle
- Tag-based filtering
- Source grouping with expand/collapse
- Playlist save/load functionality
- Edit mode for deletion

### Settings (Screen C)
- Frequency configuration (seconds/minutes/hours)
- Probability distribution slider
- Dark mode toggle (placeholder)
- Data export functionality

### Add Quote (Screen D)
- Source and quote input
- TTS or Recording selection
- Language picker for TTS (18+ languages including Cantonese)
  - **Note**: For authentic Cantonese pronunciation, use language code `yue-HK`
  - Requires Cantonese voice data installed on device
- Voice recording controls
- Tag management

## Probability Distribution

The app uses a configurable probability system:

- **Extreme A (slider = 0)**: Each SOURCE has equal probability
  - Sources with fewer quotes repeat more often
  
- **Extreme B (slider = 1)**: Each QUOTE has equal probability
  - Sources with more quotes dominate playback

The slider interpolates between these extremes using:
```
weight(q) = (1-s) × (1/numSources) × (1/quotesInSource) + s × (1/totalQuotes)
```

## Data Model

```typescript
interface Quote {
  id: string;
  source: string;      // Person or book name
  content: string;     // The quote text
  tags: string[];      // Tag IDs
  audioType: 'tts' | 'recording';
  recordingPath?: string;
  language: string;    // TTS language code
  createdAt: number;
}

interface Playlist {
  id: string;
  name: string;
  quoteIds: string[];
  createdAt: number;
}
```

## Color Palette

The app uses a calming teal/sage color palette designed for mental wellness:

- **Primary**: Soft teal (#4A9B9B)
- **Secondary**: Sage green (#8BA888)
- **Background**: Off-white with green tint (#F7FAF9)

## License

MIT
