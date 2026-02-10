/**
 * Audio Service
 * Handles TTS playback, recording playback, and voice recording
 */

import { Quote } from '@/types';
import { 
  createAudioPlayer,
  requestRecordingPermissionsAsync,
} from 'expo-audio';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';
import * as Speech from 'expo-speech';

// Audio recording instance (using expo-av)
let recording: Audio.Recording | null = null;

// Sound instance for playback (using expo-audio)
let player: any | null = null;

// Silent audio player for keeping the audio session alive in the background (uses expo-av)
let silentSound: Audio.Sound | null = null;

// Flag to track if audio mode is configured
let isAudioModeConfigured = false;

/**
 * Configures the audio mode for playback and recording
 * Should be called once when the app starts
 */
export async function configureAudioMode(): Promise<void> {
  if (isAudioModeConfigured) return;
  
  try {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      staysActiveInBackground: true,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: false,
    });
    isAudioModeConfigured = true;
  } catch (error) {
    console.error('Error configuring audio mode:', error);
    throw error;
  }
}

/**
 * Requests audio permissions
 */
export async function requestAudioPermissions(): Promise<boolean> {
  try {
    const result = await requestRecordingPermissionsAsync();
    return result.granted;
  } catch (error) {
    console.error('Error requesting audio permissions:', error);
    return false;
  }
}

// ============ TTS Playback ============

// Flag to track if speech should be stopped
let shouldStopSpeech = false;

/**
 * Parses text for time delay markers like {{5s}}, {{15s}}, etc.
 * Returns an array of segments with text and optional delay
 */
interface TextSegment {
  text: string;
  delayAfter?: number; // delay in milliseconds
}

function parseTimeDelayMarkers(text: string): TextSegment[] {
  // Regex to match {{Xs}} or {{XXs}} patterns
  const markerRegex = /\{\{(\d+)s\}\}/g;
  const segments: TextSegment[] = [];
  
  let lastIndex = 0;
  let match;
  
  while ((match = markerRegex.exec(text)) !== null) {
    // Add text before the marker
    const textBefore = text.slice(lastIndex, match.index).trim();
    if (textBefore) {
      const delaySeconds = parseInt(match[1], 10);
      segments.push({
        text: textBefore,
        delayAfter: delaySeconds * 1000, // Convert to milliseconds
      });
    }
    lastIndex = match.index + match[0].length;
  }
  
  // Add remaining text after the last marker
  const remainingText = text.slice(lastIndex).trim();
  if (remainingText) {
    segments.push({ text: remainingText });
  }
  
  // If no markers found, return the whole text as one segment
  if (segments.length === 0 && text.trim()) {
    segments.push({ text: text.trim() });
  }
  
  return segments;
}

/**
 * Helper to delay execution
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Speaks a single text segment using the system TTS
 */
async function speakSegment(
  text: string,
  language: string = 'en-US'
): Promise<void> {
  return new Promise((resolve) => {
    Speech.speak(text, {
      language,
      rate: 0.9, // Slightly slower for clarity
      pitch: 1.0,
      onDone: () => resolve(),
      onError: (error) => {
        console.error('TTS error:', error);
        resolve();
      },
    });
  });
}

/**
 * Speaks text using the system TTS, with support for time delay markers
 * Markers like {{5s}} or {{15s}} will insert pauses for self-quizzing
 */
export async function speakText(
  text: string,
  language: string = 'en-US',
  onDone?: () => void
): Promise<void> {
  // Stop any current speech
  await stopSpeaking();
  shouldStopSpeech = false;
  
  // Parse text for time delay markers
  const segments = parseTimeDelayMarkers(text);
  
  // If only one segment with no delay, use simple speech
  if (segments.length === 1 && !segments[0].delayAfter) {
    return new Promise((resolve) => {
      Speech.speak(segments[0].text, {
        language,
        rate: 0.9,
        pitch: 1.0,
        onDone: () => {
          onDone?.();
          resolve();
        },
        onError: (error) => {
          console.error('TTS error:', error);
          resolve();
        },
      });
    });
  }
  
  // Speak segments with delays between them
  for (let i = 0; i < segments.length; i++) {
    if (shouldStopSpeech) break;
    
    const segment = segments[i];
    
    // Speak the text segment
    await speakSegment(segment.text, language);
    
    // Add delay after if specified (and not the last segment or if stopped)
    if (segment.delayAfter && i < segments.length - 1 && !shouldStopSpeech) {
      await delay(segment.delayAfter);
    }
  }
  
  onDone?.();
}

/**
 * Stops any current TTS speech
 */
export async function stopSpeaking(): Promise<void> {
  shouldStopSpeech = true;
  try {
    await Speech.stop();
  } catch (error) {
    // Ignore errors when stopping
  }
}

/**
 * Checks if TTS is currently speaking
 */
export async function isSpeaking(): Promise<boolean> {
  return Speech.isSpeakingAsync();
}

/**
 * Gets available TTS voices
 */
export async function getAvailableVoices(): Promise<Speech.Voice[]> {
  try {
    return await Speech.getAvailableVoicesAsync();
  } catch (error) {
    console.error('Error getting voices:', error);
    return [];
  }
}

// ============ Recording Playback ============

/**
 * Plays a recorded audio file
 */
export async function playRecording(
  uri: string,
  onPlaybackComplete?: () => void
): Promise<void> {
  // Stop any current playback
  await stopPlayback();
  
  try {
    await configureAudioMode();
    
    player = createAudioPlayer({ uri });
    
    // Set up completion listener
    player.addListener('playbackStatusUpdate', (status: any) => {
      if (status.didJustFinish) {
        onPlaybackComplete?.();
      }
    });
    
    player.play();
  } catch (error) {
    console.error('Error playing recording:', error);
    throw error;
  }
}

/**
 * Stops current playback
 */
export async function stopPlayback(): Promise<void> {
  try {
    if (player) {
      player.pause();
      player.remove();
      player = null;
    }
  } catch (error) {
    // Ignore errors when stopping
  }
}

/**
 * Checks if audio is currently playing
 */
export async function isPlaying(): Promise<boolean> {
  if (!player) return false;
  try {
    return player.playing || false;
  } catch {
    return false;
  }
}

// ============ Voice Recording ============

/**
 * Starts recording audio
 * Returns the recording instance
 */
export async function startRecording(): Promise<Audio.Recording> {
  // Stop any existing recording
  await stopRecording();
  
  // Request permissions
  const hasPermission = await requestAudioPermissions();
  if (!hasPermission) {
    throw new Error('Audio recording permission not granted');
  }
  
  await configureAudioMode();
  
  // Use expo-av for recording
  const { recording: newRecording } = await Audio.Recording.createAsync(
    Audio.RecordingOptionsPresets.HIGH_QUALITY
  );
  
  recording = newRecording;
  return recording;
}

/**
 * Stops the current recording and returns the URI
 */
export async function stopRecording(): Promise<string | null> {
  if (!recording) return null;
  
  try {
    await recording.stopAndUnloadAsync();
    const uri = recording.getURI();
    recording = null;
    return uri;
  } catch (error) {
    console.error('Error stopping recording:', error);
    recording = null;
    return null;
  }
}

/**
 * Gets the current recording status
 */
export async function getRecordingStatus(): Promise<Audio.RecordingStatus | null> {
  if (!recording) return null;
  try {
    return await recording.getStatusAsync();
  } catch {
    return null;
  }
}

/**
 * Checks if currently recording
 */
export function isRecording(): boolean {
  return recording !== null;
}

// ============ Quote Playback ============

export interface PlayQuoteOptions {
  readSourceAfterQuote?: boolean;
}

/**
 * Plays a quote (either TTS or recording)
 * Optionally reads the source after the quote content
 */
export async function playQuote(
  quote: Quote,
  onComplete?: () => void,
  options?: PlayQuoteOptions
): Promise<void> {
  const { readSourceAfterQuote = false } = options || {};
  
  if (quote.audioType === 'recording' && quote.recordingPath) {
    // Check if recording exists
    const fileInfo = await FileSystem.getInfoAsync(quote.recordingPath);
    if (fileInfo.exists) {
      // Wait for recording to finish
      await new Promise<void>((resolve, reject) => {
        playRecording(quote.recordingPath!, () => resolve()).catch(reject);
      });
      
      // Read source after recording if enabled
      if (readSourceAfterQuote && quote.source && !shouldStopSpeech) {
        await speakSegment(quote.source, quote.language);
      }
      
      onComplete?.();
      return;
    }
    // Fall back to TTS if recording doesn't exist
    console.warn('Recording not found, falling back to TTS');
  }
  
  // Use TTS - wait for it to complete
  await speakText(quote.content, quote.language);
  
  // Read source after quote if enabled
  if (readSourceAfterQuote && quote.source && !shouldStopSpeech) {
    await speakSegment(quote.source, quote.language);
  }
  
  onComplete?.();
}

/**
 * Stops any current quote playback
 */
export async function stopQuotePlayback(): Promise<void> {
  await stopSpeaking();
  await stopPlayback();
}

// ============ Silent Background Loop ============

// Bundled silent audio asset for keeping the audio session alive
const silenceAsset = require('../assets/audio/silence.wav');

/**
 * Starts a silent audio loop to keep the OS audio session alive.
 * Uses expo-av's Audio.Sound so it goes through the same audio session
 * configured with staysActiveInBackground: true.
 * This prevents iOS/Android from suspending the JS thread when
 * the app is in the background between quote playbacks.
 */
export async function startSilentLoop(): Promise<void> {
  if (silentSound) return; // already running

  try {
    await configureAudioMode();
    const { sound } = await Audio.Sound.createAsync(
      silenceAsset,
      { isLooping: true, shouldPlay: true }
    );
    silentSound = sound;
  } catch (error) {
    console.error('Error starting silent loop:', error);
  }
}

/**
 * Pauses the silent audio loop (e.g. while a quote is playing).
 */
export async function pauseSilentLoop(): Promise<void> {
  try {
    await silentSound?.pauseAsync();
  } catch (error) {
    // Ignore
  }
}

/**
 * Resumes the silent audio loop after a quote finishes.
 */
export async function resumeSilentLoop(): Promise<void> {
  try {
    await silentSound?.playAsync();
  } catch (error) {
    // Ignore
  }
}

/**
 * Stops and releases the silent audio loop entirely.
 */
export async function stopSilentLoop(): Promise<void> {
  try {
    if (silentSound) {
      await silentSound.stopAsync();
      await silentSound.unloadAsync();
      silentSound = null;
    }
  } catch (error) {
    // Ignore
  }
}

// ============ Test Sound ============

/**
 * Plays a test sound to verify audio is working
 */
export async function playTestSound(): Promise<void> {
  await configureAudioMode();
  
  // Use TTS to say a test message
  await speakText('Audio is working correctly', 'en-US');
}

// ============ Cleanup ============

/**
 * Cleans up audio resources
 * Should be called when the app is closing
 */
export async function cleanup(): Promise<void> {
  await stopSpeaking();
  await stopPlayback();
  await stopRecording();
  stopSilentLoop();
}
