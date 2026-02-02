/**
 * Export Service
 * Handles exporting app data as a ZIP file
 */

import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import JSZip from 'jszip';
import { loadAppData, getAllRecordings } from './storageService';
import { ExportData } from '@/types';

const EXPORT_DIR = `${FileSystem.cacheDirectory}export/`;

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
