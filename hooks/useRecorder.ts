/**
 * Voice Recorder Hook
 * Handles recording audio for quotes
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { Audio } from 'expo-av';
import {
  startRecording as startAudioRecording,
  stopRecording as stopAudioRecording,
  playRecording,
  stopPlayback,
  requestAudioPermissions,
} from '@/services/audioService';

export type RecorderState = 'idle' | 'recording' | 'recorded' | 'playing';

interface UseRecorderResult {
  state: RecorderState;
  recordingUri: string | null;
  duration: number;
  error: string | null;
  hasPermission: boolean;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<void>;
  playRecording: () => Promise<void>;
  stopPlaying: () => Promise<void>;
  reset: () => void;
  requestPermission: () => Promise<boolean>;
}

export function useRecorder(): UseRecorderResult {
  const [state, setState] = useState<RecorderState>('idle');
  const [recordingUri, setRecordingUri] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [hasPermission, setHasPermission] = useState(false);
  
  const durationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  
  // Check permission on mount
  useEffect(() => {
    requestAudioPermissions().then(setHasPermission);
  }, []);
  
  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
      stopPlayback();
    };
  }, []);
  
  const requestPermission = useCallback(async () => {
    const granted = await requestAudioPermissions();
    setHasPermission(granted);
    return granted;
  }, []);
  
  const startRecording = useCallback(async () => {
    setError(null);
    
    // Check permission
    if (!hasPermission) {
      const granted = await requestPermission();
      if (!granted) {
        setError('Microphone permission is required to record');
        return;
      }
    }
    
    try {
      await startAudioRecording();
      setState('recording');
      setDuration(0);
      startTimeRef.current = Date.now();
      
      // Update duration every 100ms
      durationIntervalRef.current = setInterval(() => {
        setDuration(Date.now() - startTimeRef.current);
      }, 100);
    } catch (err) {
      console.error('Error starting recording:', err);
      setError('Failed to start recording');
      setState('idle');
    }
  }, [hasPermission, requestPermission]);
  
  const stopRecording = useCallback(async () => {
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
      durationIntervalRef.current = null;
    }
    
    try {
      const uri = await stopAudioRecording();
      if (uri) {
        setRecordingUri(uri);
        setState('recorded');
        setDuration(Date.now() - startTimeRef.current);
      } else {
        setError('No recording captured');
        setState('idle');
      }
    } catch (err) {
      console.error('Error stopping recording:', err);
      setError('Failed to stop recording');
      setState('idle');
    }
  }, []);
  
  const playRecordingHandler = useCallback(async () => {
    if (!recordingUri) {
      setError('No recording to play');
      return;
    }
    
    try {
      setState('playing');
      await playRecording(recordingUri, () => {
        setState('recorded');
      });
    } catch (err) {
      console.error('Error playing recording:', err);
      setError('Failed to play recording');
      setState('recorded');
    }
  }, [recordingUri]);
  
  const stopPlaying = useCallback(async () => {
    try {
      await stopPlayback();
      setState('recorded');
    } catch (err) {
      console.error('Error stopping playback:', err);
    }
  }, []);
  
  const reset = useCallback(() => {
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
      durationIntervalRef.current = null;
    }
    stopPlayback();
    setState('idle');
    setRecordingUri(null);
    setDuration(0);
    setError(null);
  }, []);
  
  return {
    state,
    recordingUri,
    duration,
    error,
    hasPermission,
    startRecording,
    stopRecording,
    playRecording: playRecordingHandler,
    stopPlaying,
    reset,
    requestPermission,
  };
}
