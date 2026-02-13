/**
 * Storage Service
 * Handles all persistent storage operations using AsyncStorage and FileSystem
 */

import { AppData, DEFAULT_APP_DATA, Playlist, Quote, Settings, Tag } from '@/types';
import { generateId } from '@/utils/helpers';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';

const STORAGE_KEY = '@brainwash_by_quote_data';

// Get recordings directory safely
function getRecordingsDir(): string {
  const docDir = FileSystem.documentDirectory;
  if (!docDir) {
    console.warn('documentDirectory is null, using fallback');
    return '';
  }
  return `${docDir}recordings/`;
}

/**
 * Ensures the recordings directory exists
 */
async function ensureRecordingsDir(): Promise<void> {
  const recordingsDir = getRecordingsDir();
  if (!recordingsDir) return;
  
  try {
    const dirInfo = await FileSystem.getInfoAsync(recordingsDir);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(recordingsDir, { intermediates: true });
    }
  } catch (error) {
    console.error('Error ensuring recordings dir:', error);
  }
}

/**
 * Loads the app data from AsyncStorage
 */
export async function loadAppData(): Promise<AppData> {
  try {
    const jsonData = await AsyncStorage.getItem(STORAGE_KEY);
    if (jsonData) {
      const data = JSON.parse(jsonData) as AppData;
      
      // Migration: Convert old darkMode boolean to colorMode
      if (data.settings && 'darkMode' in data.settings) {
        const oldSettings = data.settings as any;
        const darkMode = oldSettings.darkMode as boolean;
        
        // Convert darkMode to colorMode
        data.settings.colorMode = darkMode ? 'dark' : 'mentalHealth';
        
        // Remove old darkMode property
        delete oldSettings.darkMode;
        
        // Save migrated data
        await saveAppData(data);
        console.log('Migrated darkMode to colorMode:', data.settings.colorMode);
      }
      
      // Migration: Convert old 'psychedelic' to 'pink'
      if (data.settings && data.settings.colorMode === 'psychedelic' as any) {
        data.settings.colorMode = 'pink';
        await saveAppData(data);
        console.log('Migrated psychedelic to pink mode');
      }
      
      // Migration: Existing users without onboardingCompleted should skip onboarding
      if (data.settings && data.settings.onboardingCompleted === undefined) {
        data.settings.onboardingCompleted = true;
        await saveAppData(data);
        console.log('Migrated onboardingCompleted: existing user, set to true');
      }
      
      return data;
    }
    return DEFAULT_APP_DATA;
  } catch (error) {
    console.error('Error loading app data:', error);
    return DEFAULT_APP_DATA;
  }
}

/**
 * Saves the app data to AsyncStorage
 */
export async function saveAppData(data: AppData): Promise<void> {
  try {
    const jsonData = JSON.stringify(data);
    await AsyncStorage.setItem(STORAGE_KEY, jsonData);
  } catch (error) {
    console.error('Error saving app data:', error);
    throw error;
  }
}

// ============ Quote Operations ============

/**
 * Adds a new quote
 */
export async function addQuote(
  quote: Omit<Quote, 'id' | 'createdAt'>
): Promise<Quote> {
  try {
    const data = await loadAppData();
    
    const newQuote: Quote = {
      ...quote,
      id: generateId(),
      createdAt: Date.now(),
    };
    
    data.quotes.push(newQuote);
    await saveAppData(data);
    
    console.log('Quote added successfully:', newQuote.id);
    return newQuote;
  } catch (error) {
    console.error('Error in addQuote:', error);
    throw error;
  }
}

/**
 * Updates an existing quote
 */
export async function updateQuote(
  id: string,
  updates: Partial<Omit<Quote, 'id' | 'createdAt'>>
): Promise<Quote | null> {
  const data = await loadAppData();
  
  const index = data.quotes.findIndex(q => q.id === id);
  if (index === -1) return null;
  
  data.quotes[index] = {
    ...data.quotes[index],
    ...updates,
  };
  
  await saveAppData(data);
  return data.quotes[index];
}

/**
 * Deletes a quote and its recording if exists
 */
export async function deleteQuote(id: string): Promise<boolean> {
  const data = await loadAppData();
  
  const quote = data.quotes.find(q => q.id === id);
  if (!quote) return false;
  
  // Delete recording file if exists
  if (quote.recordingPath && getRecordingsDir()) {
    try {
      const fileInfo = await FileSystem.getInfoAsync(quote.recordingPath);
      if (fileInfo.exists) {
        await FileSystem.deleteAsync(quote.recordingPath);
      }
    } catch (error) {
      console.error('Error deleting recording file:', error);
    }
  }
  
  // Remove from quotes array
  data.quotes = data.quotes.filter(q => q.id !== id);
  
  // Remove from all playlists
  data.playlists = data.playlists.map(playlist => ({
    ...playlist,
    quoteIds: playlist.quoteIds.filter(qId => qId !== id),
  }));
  
  await saveAppData(data);
  return true;
}

/**
 * Deletes all quotes from a source
 */
export async function deleteQuotesBySource(source: string): Promise<number> {
  const data = await loadAppData();
  
  const quotesToDelete = data.quotes.filter(q => q.source === source);
  
  // Delete all recording files
  for (const quote of quotesToDelete) {
    if (quote.recordingPath && getRecordingsDir()) {
      try {
        const fileInfo = await FileSystem.getInfoAsync(quote.recordingPath);
        if (fileInfo.exists) {
          await FileSystem.deleteAsync(quote.recordingPath);
        }
      } catch (error) {
        console.error('Error deleting recording file:', error);
      }
    }
  }
  
  const quoteIds = quotesToDelete.map(q => q.id);
  
  // Remove quotes
  data.quotes = data.quotes.filter(q => q.source !== source);
  
  // Remove from playlists
  data.playlists = data.playlists.map(playlist => ({
    ...playlist,
    quoteIds: playlist.quoteIds.filter(id => !quoteIds.includes(id)),
  }));
  
  await saveAppData(data);
  return quotesToDelete.length;
}

// ============ Tag Operations ============

/**
 * Adds a new tag
 */
export async function addTag(name: string): Promise<Tag> {
  try {
    const data = await loadAppData();
    
    // Check if tag already exists
    const existing = data.tags.find(
      t => t.name.toLowerCase() === name.toLowerCase()
    );
    if (existing) {
      console.log('Tag already exists:', existing.id);
      return existing;
    }
    
    const newTag: Tag = {
      id: generateId(),
      name: name.trim(),
    };
    
    data.tags.push(newTag);
    await saveAppData(data);
    
    console.log('Tag added successfully:', newTag.id);
    return newTag;
  } catch (error) {
    console.error('Error in addTag:', error);
    throw error;
  }
}

/**
 * Deletes a tag
 */
export async function deleteTag(id: string): Promise<boolean> {
  const data = await loadAppData();
  
  // Remove tag from all quotes
  data.quotes = data.quotes.map(quote => ({
    ...quote,
    tags: quote.tags.filter(tagId => tagId !== id),
  }));
  
  // Remove the tag
  data.tags = data.tags.filter(t => t.id !== id);
  
  await saveAppData(data);
  return true;
}

// ============ Playlist Operations ============

/**
 * Saves a playlist
 */
export async function savePlaylist(
  name: string,
  quoteIds: string[],
  existingId?: string
): Promise<Playlist> {
  const data = await loadAppData();
  
  if (existingId) {
    // Update existing playlist
    const index = data.playlists.findIndex(p => p.id === existingId);
    if (index !== -1) {
      data.playlists[index] = {
        ...data.playlists[index],
        name,
        quoteIds,
      };
      await saveAppData(data);
      return data.playlists[index];
    }
  }
  
  // Create new playlist
  const newPlaylist: Playlist = {
    id: generateId(),
    name: name.trim(),
    quoteIds,
    createdAt: Date.now(),
  };
  
  data.playlists.push(newPlaylist);
  await saveAppData(data);
  
  return newPlaylist;
}

/**
 * Deletes a playlist
 */
export async function deletePlaylist(id: string): Promise<boolean> {
  const data = await loadAppData();
  
  data.playlists = data.playlists.filter(p => p.id !== id);
  await saveAppData(data);
  
  return true;
}

// ============ Settings Operations ============

/**
 * Updates settings
 */
export async function updateSettings(
  updates: Partial<Settings>
): Promise<Settings> {
  const data = await loadAppData();
  
  data.settings = {
    ...data.settings,
    ...updates,
  };
  
  await saveAppData(data);
  return data.settings;
}

// ============ Recording Operations ============

/**
 * Saves a recording file
 * Returns the path where the recording was saved
 */
export async function saveRecording(
  tempUri: string,
  quoteId: string,
  originalExtension?: string
): Promise<string> {
  const recordingsDir = getRecordingsDir();
  if (!recordingsDir) {
    throw new Error('Cannot save recording: documentDirectory is not available');
  }
  
  await ensureRecordingsDir();
  
  const ext = originalExtension || '.m4a';
  const fileName = `${quoteId}${ext.startsWith('.') ? ext : `.${ext}`}`;
  const destinationPath = `${recordingsDir}${fileName}`;
  
  await FileSystem.copyAsync({
    from: tempUri,
    to: destinationPath,
  });
  
  return destinationPath;
}

/**
 * Deletes a recording file
 */
export async function deleteRecording(path: string): Promise<void> {
  if (!getRecordingsDir()) return;
  
  try {
    const fileInfo = await FileSystem.getInfoAsync(path);
    if (fileInfo.exists) {
      await FileSystem.deleteAsync(path);
    }
  } catch (error) {
    console.error('Error deleting recording:', error);
  }
}

/**
 * Gets all recording files
 */
export async function getAllRecordings(): Promise<string[]> {
  const recordingsDir = getRecordingsDir();
  if (!recordingsDir) return [];
  
  try {
    await ensureRecordingsDir();
    const files = await FileSystem.readDirectoryAsync(recordingsDir);
    return files.map(f => `${recordingsDir}${f}`);
  } catch (error) {
    console.error('Error getting recordings:', error);
    return [];
  }
}

// ============ Playback State Persistence ============

const PLAYBACK_STATE_KEY = '@brainwash_playback_state';

export interface PersistedPlaybackState {
  cumulativeTimeMs: number;
  lastSavedAt: number;
}

/**
 * Saves playback state for persistence across app restarts
 */
export async function savePlaybackState(
  state: PersistedPlaybackState
): Promise<void> {
  try {
    await AsyncStorage.setItem(PLAYBACK_STATE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error('Error saving playback state:', error);
  }
}

/**
 * Loads persisted playback state
 */
export async function loadPlaybackState(): Promise<PersistedPlaybackState | null> {
  try {
    const json = await AsyncStorage.getItem(PLAYBACK_STATE_KEY);
    if (json) {
      return JSON.parse(json) as PersistedPlaybackState;
    }
    return null;
  } catch (error) {
    console.error('Error loading playback state:', error);
    return null;
  }
}

/**
 * Clears all app data (for debugging/reset)
 */
export async function clearAllData(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
    await AsyncStorage.removeItem(PLAYBACK_STATE_KEY);
    
    // Delete all recordings
    const recordingsDir = getRecordingsDir();
    if (recordingsDir) {
      const dirInfo = await FileSystem.getInfoAsync(recordingsDir);
      if (dirInfo.exists) {
        await FileSystem.deleteAsync(recordingsDir, { idempotent: true });
      }
    }
  } catch (error) {
    console.error('Error clearing data:', error);
  }
}
