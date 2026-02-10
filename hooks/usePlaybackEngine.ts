/**
 * Playback Engine Hook
 * Core logic for playing quotes at intervals with weighted probability
 */

import { useEffect, useRef, useCallback, useMemo } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useAppStore } from '@/store/useAppStore';
import { useQuotes, useSettings } from './useQuotes';
import { useFrequencyMs } from './useSettings';
import { playQuote, stopQuotePlayback, configureAudioMode, startSilentLoop, pauseSilentLoop, resumeSilentLoop, stopSilentLoop } from '@/services/audioService';
import { savePlaybackState, loadPlaybackState } from '@/services/storageService';
import { selectRandomQuote } from '@/utils/probability';
import { Quote } from '@/types';

export function usePlaybackEngine() {
  const { data: allQuotes = [] } = useQuotes();
  const { data: settings } = useSettings();
  const frequencyMs = useFrequencyMs();
  
  const {
    playbackStatus,
    currentPlaylistQuoteIds,
    cumulativeTimeMs,
    startPlayback,
    stopPlayback,
    setCurrentQuoteId,
    updateCumulativeTime,
    setIsAudioPlaying,
  } = useAppStore();
  
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isPlayingRef = useRef(false);
  const appStateRef = useRef(AppState.currentState);
  
  // Use refs for settings to avoid recreating callbacks
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  
  // Memoize playlist quotes to prevent unnecessary re-renders
  const playlistQuotes = useMemo(() => 
    allQuotes.filter(q => currentPlaylistQuoteIds.includes(q.id)),
    [allQuotes, currentPlaylistQuoteIds]
  );
  
  // Keep a ref to playlistQuotes for the callback
  const playlistQuotesRef = useRef(playlistQuotes);
  playlistQuotesRef.current = playlistQuotes;
  
  // Load persisted playback state on mount
  useEffect(() => {
    const loadState = async () => {
      const state = await loadPlaybackState();
      if (state) {
        updateCumulativeTime(state.cumulativeTimeMs);
      }
    };
    loadState();
    
    // Configure audio mode
    configureAudioMode();
  }, []);
  
  // Save playback state periodically and on app state change
  useEffect(() => {
    const saveState = () => {
      savePlaybackState({
        cumulativeTimeMs,
        lastSavedAt: Date.now(),
      });
    };
    
    // Save every 30 seconds
    const saveInterval = setInterval(saveState, 30000);
    
    // Save on app state change
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (appStateRef.current === 'active' && nextState !== 'active') {
        saveState();
      }
      appStateRef.current = nextState;
    });
    
    return () => {
      clearInterval(saveInterval);
      subscription.remove();
      saveState();
    };
  }, [cumulativeTimeMs]);
  
  // Play a random quote - use refs to avoid recreating this callback
  const playNextQuote = useCallback(async () => {
    const quotes = playlistQuotesRef.current;
    if (isPlayingRef.current || quotes.length === 0) return;
    
    const balance = settingsRef.current?.probabilityBalance ?? 0;
    const quote = selectRandomQuote(quotes, balance);
    
    if (!quote) return;
    
    isPlayingRef.current = true;
    setCurrentQuoteId(quote.id);
    setIsAudioPlaying(true); // Audio starts playing
    
    // Pause the silent background loop while the quote plays
    await pauseSilentLoop();
    
    try {
      await playQuote(quote, () => {
        isPlayingRef.current = false;
        setIsAudioPlaying(false); // Audio finished playing
        // Note: Keep currentQuoteId for display duration, will be cleared by countdown
      }, {
        readSourceAfterQuote: settingsRef.current?.readSourceAfterQuote ?? false,
      });
    } catch (error) {
      console.error('Error playing quote:', error);
      isPlayingRef.current = false;
      setIsAudioPlaying(false);
      setCurrentQuoteId(null);
    }
    
    // Resume the silent background loop to keep the audio session alive
    await resumeSilentLoop();
  }, [setCurrentQuoteId, setIsAudioPlaying]);
  
  // Start/stop playback interval
  useEffect(() => {
    if (playbackStatus === 'running' && playlistQuotes.length > 0) {
      // Start the silent background loop to keep the audio session alive
      startSilentLoop();
      
      // Play immediately on start
      playNextQuote();
      
      // Set up interval
      intervalRef.current = setInterval(() => {
        if (!isPlayingRef.current) {
          playNextQuote();
        }
      }, frequencyMs);
    } else {
      // Clear interval
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      
      // Stop the silent background loop
      stopSilentLoop();
      
      // Stop any current playback
      stopQuotePlayback();
      isPlayingRef.current = false;
    }
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [playbackStatus, frequencyMs, playNextQuote, playlistQuotes.length]);
  
  // Control functions
  const start = useCallback(() => {
    if (playlistQuotes.length === 0) {
      console.warn('Cannot start playback: no quotes in playlist');
      return false;
    }
    startPlayback();
    return true;
  }, [playlistQuotes.length, startPlayback]);
  
  const stop = useCallback(() => {
    stopPlayback();
    stopQuotePlayback();
    stopSilentLoop();
    isPlayingRef.current = false;
    setIsAudioPlaying(false);
  }, [stopPlayback, setIsAudioPlaying]);
  
  const toggle = useCallback(() => {
    if (playbackStatus === 'running') {
      stop();
    } else {
      return start();
    }
    return true;
  }, [playbackStatus, start, stop]);
  
  return {
    isRunning: playbackStatus === 'running',
    canStart: playlistQuotes.length > 0,
    playlistQuoteCount: playlistQuotes.length,
    start,
    stop,
    toggle,
  };
}
