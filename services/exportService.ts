/**
 * Export & Import Service
 * Handles exporting and importing app data as ZIP files
 */

import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import JSZip from 'jszip';
import { loadAppData, getAllRecordings, saveAppData } from './storageService';
import { ExportData, Quote, Tag, Playlist } from '@/types';
import { generateId } from '@/utils/helpers';

const EXPORT_DIR = `${FileSystem.cacheDirectory}export/`;
const IMPORT_DIR = `${FileSystem.cacheDirectory}import/`;

/**
 * Creates the export data JSON
 */
async function createExportData(): Promise<ExportData> {
  const appData = await loadAppData();
  
  return {
    version: appData.version,
    exportedAt: Date.now(),
    quotes: appData.quotes,
    tags: appData.tags,
    playlists: appData.playlists,
    settings: appData.settings,
  };
}

/**
 * Ensures the export directory exists and is empty
 */
async function prepareExportDir(): Promise<void> {
  const dirInfo = await FileSystem.getInfoAsync(EXPORT_DIR);
  if (dirInfo.exists) {
    await FileSystem.deleteAsync(EXPORT_DIR, { idempotent: true });
  }
  await FileSystem.makeDirectoryAsync(EXPORT_DIR, { intermediates: true });
}

/**
 * Exports all app data as a ZIP file and opens the share dialog
 */
export async function exportData(): Promise<void> {
  try {
    await prepareExportDir();
    
    // Create ZIP
    const zip = new JSZip();
    
    // Add data.json
    const exportData = await createExportData();
    zip.file('data.json', JSON.stringify(exportData, null, 2));
    
    // Add recordings folder
    const recordings = await getAllRecordings();
    const recordingsFolder = zip.folder('recordings');
    
    for (const recordingPath of recordings) {
      try {
        const fileName = recordingPath.split('/').pop() || 'recording.m4a';
        const fileContent = await FileSystem.readAsStringAsync(recordingPath, {
          encoding: FileSystem.EncodingType.Base64,
        });
        recordingsFolder?.file(fileName, fileContent, { base64: true });
      } catch (error) {
        console.error(`Error adding recording ${recordingPath}:`, error);
      }
    }
    
    // Generate ZIP file
    const zipContent = await zip.generateAsync({ type: 'base64' });
    
    // Save ZIP to cache directory
    const timestamp = new Date().toISOString().split('T')[0];
    const zipFileName = `brainwash-quotes-${timestamp}.zip`;
    const zipPath = `${EXPORT_DIR}${zipFileName}`;
    
    await FileSystem.writeAsStringAsync(zipPath, zipContent, {
      encoding: FileSystem.EncodingType.Base64,
    });
    
    // Check if sharing is available
    const isAvailable = await Sharing.isAvailableAsync();
    if (!isAvailable) {
      throw new Error('Sharing is not available on this device');
    }
    
    // Open share dialog
    await Sharing.shareAsync(zipPath, {
      mimeType: 'application/zip',
      dialogTitle: 'Export Quotes Data',
      UTI: 'public.zip-archive',
    });
    
    // Clean up
    await FileSystem.deleteAsync(EXPORT_DIR, { idempotent: true });
    
  } catch (error) {
    console.error('Error exporting data:', error);
    throw error;
  }
}

/**
 * Gets the estimated export size in bytes
 */
export async function getExportSize(): Promise<number> {
  let totalSize = 0;
  
  // Estimate data.json size
  const exportData = await createExportData();
  totalSize += JSON.stringify(exportData).length;
  
  // Add recording sizes
  const recordings = await getAllRecordings();
  for (const recordingPath of recordings) {
    try {
      const fileInfo = await FileSystem.getInfoAsync(recordingPath);
      if (fileInfo.exists && 'size' in fileInfo) {
        totalSize += (fileInfo as any).size || 0;
      }
    } catch {
      // Skip if can't get file info
    }
  }
  
  return totalSize;
}

/**
 * Formats bytes to human readable string
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

// ============ Import ============

export interface ImportResult {
  quotesAdded: number;
  quotesSkipped: number;
  tagsAdded: number;
  playlistsAdded: number;
  playlistsSkipped: number;
  recordingsCopied: number;
}

/**
 * Validates that the parsed JSON matches the ExportData structure
 */
function validateExportData(data: any): data is ExportData {
  if (!data || typeof data !== 'object') return false;
  if (typeof data.version !== 'number') return false;
  if (!Array.isArray(data.quotes)) return false;
  if (!Array.isArray(data.tags)) return false;
  if (!Array.isArray(data.playlists)) return false;
  // Validate at least one quote has the right shape if there are quotes
  if (data.quotes.length > 0) {
    const q = data.quotes[0];
    if (typeof q.id !== 'string' || typeof q.source !== 'string' || typeof q.content !== 'string') {
      return false;
    }
  }
  return true;
}

/**
 * Gets the recordings directory path
 */
function getRecordingsDir(): string {
  const docDir = FileSystem.documentDirectory;
  if (!docDir) return '';
  return `${docDir}recordings/`;
}

/**
 * Ensures a directory exists
 */
async function ensureDir(dir: string): Promise<void> {
  if (!dir) return;
  const dirInfo = await FileSystem.getInfoAsync(dir);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  }
}

/**
 * Imports app data from a ZIP file selected by the user.
 * Merges imported data with existing data, skipping duplicates.
 */
export async function importData(): Promise<ImportResult> {
  const result: ImportResult = {
    quotesAdded: 0,
    quotesSkipped: 0,
    tagsAdded: 0,
    playlistsAdded: 0,
    playlistsSkipped: 0,
    recordingsCopied: 0,
  };

  try {
    // 1. Pick a ZIP file
    const pickerResult = await DocumentPicker.getDocumentAsync({
      type: ['application/zip', 'application/x-zip-compressed', 'application/octet-stream'],
      copyToCacheDirectory: true,
    });

    if (pickerResult.canceled || !pickerResult.assets || pickerResult.assets.length === 0) {
      throw new Error('CANCELLED');
    }

    const fileUri = pickerResult.assets[0].uri;

    // 2. Read the ZIP file
    const zipBase64 = await FileSystem.readAsStringAsync(fileUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const zip = await JSZip.loadAsync(zipBase64, { base64: true });

    // 3. Read and validate data.json
    const dataJsonFile = zip.file('data.json');
    if (!dataJsonFile) {
      throw new Error('Invalid import file: missing data.json');
    }

    const dataJsonStr = await dataJsonFile.async('string');
    const importedData = JSON.parse(dataJsonStr);

    if (!validateExportData(importedData)) {
      throw new Error('Invalid import file: data.json has unexpected format');
    }

    // 4. Load current app data
    const currentData = await loadAppData();

    // 5. Merge Tags - build a mapping from old tag IDs to new/existing tag IDs
    const tagIdMap: Record<string, string> = {};
    const existingTagNames = new Set(
      currentData.tags.map(t => t.name.toLowerCase())
    );

    for (const importedTag of importedData.tags) {
      const lowerName = importedTag.name.toLowerCase();
      const existingTag = currentData.tags.find(
        t => t.name.toLowerCase() === lowerName
      );

      if (existingTag) {
        // Tag already exists - map old ID to existing ID
        tagIdMap[importedTag.id] = existingTag.id;
      } else {
        // New tag - create with fresh ID
        const newTag: Tag = {
          id: generateId(),
          name: importedTag.name,
        };
        tagIdMap[importedTag.id] = newTag.id;
        currentData.tags.push(newTag);
        existingTagNames.add(lowerName);
        result.tagsAdded++;
      }
    }

    // 6. Merge Quotes - skip duplicates based on content+source
    const existingQuoteKeys = new Set(
      currentData.quotes.map(
        q => `${q.source.toLowerCase()}|||${q.content.toLowerCase()}`
      )
    );

    // Map from old quote IDs to new quote IDs (needed for playlist remapping)
    const quoteIdMap: Record<string, string> = {};
    const recordingsDir = getRecordingsDir();

    for (const importedQuote of importedData.quotes) {
      const key = `${importedQuote.source.toLowerCase()}|||${importedQuote.content.toLowerCase()}`;

      if (existingQuoteKeys.has(key)) {
        // Duplicate - find existing quote and map ID
        const existingQuote = currentData.quotes.find(
          q =>
            q.source.toLowerCase() === importedQuote.source.toLowerCase() &&
            q.content.toLowerCase() === importedQuote.content.toLowerCase()
        );
        if (existingQuote) {
          quoteIdMap[importedQuote.id] = existingQuote.id;
        }
        result.quotesSkipped++;
        continue;
      }

      // New quote - create with fresh ID and remapped tags
      const newQuoteId = generateId();
      quoteIdMap[importedQuote.id] = newQuoteId;

      const newQuote: Quote = {
        ...importedQuote,
        id: newQuoteId,
        tags: importedQuote.tags
          .map((tagId: string) => tagIdMap[tagId])
          .filter((id: string | undefined): id is string => id !== undefined),
        createdAt: importedQuote.createdAt || Date.now(),
      };

      // Handle recording file if present
      if (
        importedQuote.audioType === 'recording' &&
        importedQuote.recordingPath
      ) {
        const oldFileName = importedQuote.recordingPath.split('/').pop();
        if (oldFileName) {
          const recordingFile = zip.file(`recordings/${oldFileName}`);
          if (recordingFile && recordingsDir) {
            try {
              await ensureDir(recordingsDir);
              // Use new quote ID for the filename to avoid collisions
              const ext = oldFileName.includes('.')
                ? oldFileName.substring(oldFileName.lastIndexOf('.'))
                : '.m4a';
              const newFileName = `${newQuoteId}${ext}`;
              const newFilePath = `${recordingsDir}${newFileName}`;

              const fileContent = await recordingFile.async('base64');
              await FileSystem.writeAsStringAsync(newFilePath, fileContent, {
                encoding: FileSystem.EncodingType.Base64,
              });

              newQuote.recordingPath = newFilePath;
              result.recordingsCopied++;
            } catch (err) {
              console.error(`Error copying recording ${oldFileName}:`, err);
              // Keep the quote but without the recording path
              delete newQuote.recordingPath;
              newQuote.audioType = 'tts';
            }
          } else {
            // Recording file not in ZIP - fall back to TTS
            delete newQuote.recordingPath;
            newQuote.audioType = 'tts';
          }
        }
      }

      currentData.quotes.push(newQuote);
      existingQuoteKeys.add(key);
      result.quotesAdded++;
    }

    // 7. Merge Playlists - skip duplicates based on name
    const existingPlaylistNames = new Set(
      currentData.playlists.map(p => p.name.toLowerCase())
    );

    for (const importedPlaylist of importedData.playlists) {
      const lowerName = importedPlaylist.name.toLowerCase();

      if (existingPlaylistNames.has(lowerName)) {
        result.playlistsSkipped++;
        continue;
      }

      // New playlist - create with fresh ID and remapped quote IDs
      const newPlaylist: Playlist = {
        id: generateId(),
        name: importedPlaylist.name,
        quoteIds: importedPlaylist.quoteIds
          .map((qId: string) => quoteIdMap[qId])
          .filter((id: string | undefined): id is string => id !== undefined),
        createdAt: importedPlaylist.createdAt || Date.now(),
      };

      currentData.playlists.push(newPlaylist);
      existingPlaylistNames.add(lowerName);
      result.playlistsAdded++;
    }

    // 8. Save merged data (DO NOT overwrite settings)
    await saveAppData(currentData);

    // 9. Clean up
    try {
      const importDirInfo = await FileSystem.getInfoAsync(IMPORT_DIR);
      if (importDirInfo.exists) {
        await FileSystem.deleteAsync(IMPORT_DIR, { idempotent: true });
      }
    } catch {
      // Ignore cleanup errors
    }

    return result;
  } catch (error: any) {
    if (error?.message === 'CANCELLED') {
      throw error;
    }
    console.error('Error importing data:', error);
    throw error;
  }
}
