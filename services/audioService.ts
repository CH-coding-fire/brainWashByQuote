/**
 * Audio Service
 * Handles TTS playback, recording playback, and voice recording
 */

import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import * as FileSystem from 'expo-file-system/legacy';
import { Quote } from '@/types';

// Audio recording instance
let recording: Audio.Recording | null = null;

// Sound instance for playback
let sound: Audio.Sound | null = null;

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
    const { status } = await Audio.requestPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Error requesting audio permissions:', error);
    return false;
  }
}

// ============ TTS Playback ============

/**
 * Speaks text using the system TTS
 */
export async function speakText(
  text: string,
  language: string = 'en-US',
  onDone?: () => void
): Promise<void> {
  // Stop any current speech
  await stopSpeaking();
  
  return new Promise((resolve) => {
    Speech.speak(text, {
      language,
      rate: 0.9, // Slightly slower for clarity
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

/**
 * Stops any current TTS speech
 */
export async function stopSpeaking(): Promise<void> {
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
    
    const { sound: newSound } = await Audio.Sound.createAsync(
      { uri },
      { shouldPlay: true },
      (status) => {
        if (status.isLoaded && status.didJustFinish) {
          onPlaybackComplete?.();
        }
      }
    );
    
    sound = newSound;
    await sound.playAsync();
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
    if (sound) {
      await sound.stopAsync();
      await sound.unloadAsync();
      sound = null;
    }
  } catch (error) {
    // Ignore errors when stopping
  }
}

/**
 * Checks if audio is currently playing
 */
export async function isPlaying(): Promise<boolean> {
  if (!sound) return false;
  try {
    const status = await sound.getStatusAsync();
    return status.isLoaded && status.isPlaying;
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
  
  // Configure for recording
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: true,
    playsInSilentModeIOS: true,
  });
  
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
    
    // Reset audio mode for playback
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
      staysActiveInBackground: true,
    });
    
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

/**
 * Plays a quote (either TTS or recording)
 */
export async function playQuote(
  quote: Quote,
  onComplete?: () => void
): Promise<void> {
  if (quote.audioType === 'recording' && quote.recordingPath) {
    // Check if recording exists
    const fileInfo = await FileSystem.getInfoAsync(quote.recordingPath);
    if (fileInfo.exists) {
      await playRecording(quote.recordingPath, onComplete);
      return;
    }
    // Fall back to TTS if recording doesn't exist
    console.warn('Recording not found, falling back to TTS');
  }
  
  // Use TTS
  await speakText(quote.content, quote.language, onComplete);
}

/**
 * Stops any current quote playback
 */
export async function stopQuotePlayback(): Promise<void> {
  await stopSpeaking();
  await stopPlayback();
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
}
