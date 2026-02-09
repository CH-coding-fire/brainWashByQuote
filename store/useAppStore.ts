/**
 * Zustand Store for UI State
 * Handles playback state, filters, current playlist selection
 */

import { create } from 'zustand';
import { PlaybackStatus, SearchFilters } from '@/types';

interface AppState {
  // Playback state
  playbackStatus: PlaybackStatus;
  cumulativeTimeMs: number;
  currentQuoteId: string | null;
  sessionStartTime: number | null;
  lastQuotePlayedAt: number | null;
  isAudioPlaying: boolean; // Tracks if audio is actively playing (not just quote visible)
  
  // Current playlist (selected quote IDs)
  currentPlaylistQuoteIds: string[];
  currentPlaylistName: string | null;
  currentPlaylistId: string | null;
  hasUnsavedChanges: boolean;
  
  // Search/filter state
  searchFilters: SearchFilters;
  expandedSources: Set<string>;
  
  // UI state
  isEditMode: boolean;
  showPlaylistModal: boolean;
  
  // Actions
  setPlaybackStatus: (status: PlaybackStatus) => void;
  startPlayback: () => void;
  stopPlayback: () => void;
  updateCumulativeTime: (ms: number) => void;
  addToCumulativeTime: (ms: number) => void;
  setCurrentQuoteId: (id: string | null) => void;
  setIsAudioPlaying: (isPlaying: boolean) => void;
  
  // Playlist actions
  setCurrentPlaylist: (quoteIds: string[], name: string | null, id: string | null) => void;
  addQuoteToPlaylist: (quoteId: string) => void;
  removeQuoteFromPlaylist: (quoteId: string) => void;
  toggleQuoteInPlaylist: (quoteId: string) => void;
  selectAllFromSource: (quoteIds: string[]) => void;
  deselectAllFromSource: (quoteIds: string[]) => void;
  clearPlaylist: () => void;
  markPlaylistSaved: (name: string, id: string) => void;
  markPlaylistUnsaved: () => void;
  
  // Search/filter actions
  setSearchKeywords: (keywords: string[]) => void;
  addSearchKeyword: (keyword: string) => void;
  removeSearchKeyword: (keyword: string) => void;
  setSearchTags: (tagIds: string[]) => void;
  addSearchTag: (tagId: string) => void;
  removeSearchTag: (tagId: string) => void;
  setSearchMode: (mode: 'AND' | 'OR') => void;
  clearFilters: () => void;
  
  // Source expansion
  toggleSourceExpanded: (source: string) => void;
  expandSource: (source: string) => void;
  collapseSource: (source: string) => void;
  collapseAllSources: () => void;
  
  // UI actions
  setEditMode: (enabled: boolean) => void;
  toggleEditMode: () => void;
  setShowPlaylistModal: (show: boolean) => void;
  
  // Reset
  reset: () => void;
}

const initialState = {
  playbackStatus: 'stopped' as PlaybackStatus,
  cumulativeTimeMs: 0,
  currentQuoteId: null,
  sessionStartTime: null,
  isAudioPlaying: false,
  
  currentPlaylistQuoteIds: [],
  currentPlaylistName: null,
  currentPlaylistId: null,
  hasUnsavedChanges: false,
  
  searchFilters: {
    keywords: [],
    tagIds: [],
    searchMode: 'OR' as const,
  },
  expandedSources: new Set<string>(),
  
  isEditMode: false,
  showPlaylistModal: false,
};

export const useAppStore = create<AppState>((set, get) => ({
  ...initialState,
  
  // Playback actions
  setPlaybackStatus: (status) => set({ playbackStatus: status }),
  
  startPlayback: () => set({
    playbackStatus: 'running',
    sessionStartTime: Date.now(),
  }),
  
  stopPlayback: () => {
    const state = get();
    let additionalTime = 0;
    if (state.sessionStartTime) {
      additionalTime = Date.now() - state.sessionStartTime;
    }
    set({
      playbackStatus: 'stopped',
      sessionStartTime: null,
      cumulativeTimeMs: state.cumulativeTimeMs + additionalTime,
    });
  },
  
  updateCumulativeTime: (ms) => set({ cumulativeTimeMs: ms }),
  
  addToCumulativeTime: (ms) => set((state) => ({
    cumulativeTimeMs: state.cumulativeTimeMs + ms,
  })),
  
  setCurrentQuoteId: (id) => set({ currentQuoteId: id }),
  
  setIsAudioPlaying: (isPlaying) => set({ isAudioPlaying: isPlaying }),
  
  // Playlist actions
  setCurrentPlaylist: (quoteIds, name, id) => set({
    currentPlaylistQuoteIds: quoteIds,
    currentPlaylistName: name,
    currentPlaylistId: id,
    hasUnsavedChanges: false,
  }),
  
  addQuoteToPlaylist: (quoteId) => {
    const state = get();
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/d25782b7-ab8c-4efb-a36c-c1081c41d296',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useAppStore.ts:137',message:'addQuoteToPlaylist called',data:{quoteId,currentPlaylistIds:state.currentPlaylistQuoteIds,alreadyInPlaylist:state.currentPlaylistQuoteIds.includes(quoteId)},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'B'})}).catch(()=>{});
    // #endregion
    if (!state.currentPlaylistQuoteIds.includes(quoteId)) {
      set({
        currentPlaylistQuoteIds: [...state.currentPlaylistQuoteIds, quoteId],
        hasUnsavedChanges: true,
      });
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/d25782b7-ab8c-4efb-a36c-c1081c41d296',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useAppStore.ts:145',message:'quote added to playlist',data:{quoteId,newPlaylistIds:[...state.currentPlaylistQuoteIds,quoteId]},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'B'})}).catch(()=>{});
      // #endregion
    }
  },
  
  removeQuoteFromPlaylist: (quoteId) => set((state) => ({
    currentPlaylistQuoteIds: state.currentPlaylistQuoteIds.filter(id => id !== quoteId),
    hasUnsavedChanges: true,
  })),
  
  toggleQuoteInPlaylist: (quoteId) => {
    const state = get();
    if (state.currentPlaylistQuoteIds.includes(quoteId)) {
      get().removeQuoteFromPlaylist(quoteId);
    } else {
      get().addQuoteToPlaylist(quoteId);
    }
  },
  
  selectAllFromSource: (quoteIds) => set((state) => {
    const newIds = [...state.currentPlaylistQuoteIds];
    for (const id of quoteIds) {
      if (!newIds.includes(id)) {
        newIds.push(id);
      }
    }
    return {
      currentPlaylistQuoteIds: newIds,
      hasUnsavedChanges: true,
    };
  }),
  
  deselectAllFromSource: (quoteIds) => set((state) => ({
    currentPlaylistQuoteIds: state.currentPlaylistQuoteIds.filter(
      id => !quoteIds.includes(id)
    ),
    hasUnsavedChanges: true,
  })),
  
  clearPlaylist: () => set({
    currentPlaylistQuoteIds: [],
    currentPlaylistName: null,
    currentPlaylistId: null,
    hasUnsavedChanges: false,
  }),
  
  markPlaylistSaved: (name, id) => set({
    currentPlaylistName: name,
    currentPlaylistId: id,
    hasUnsavedChanges: false,
  }),
  
  markPlaylistUnsaved: () => set({ hasUnsavedChanges: true }),
  
  // Search/filter actions
  setSearchKeywords: (keywords) => set((state) => ({
    searchFilters: { ...state.searchFilters, keywords },
  })),
  
  addSearchKeyword: (keyword) => {
    const trimmed = keyword.trim();
    if (!trimmed) return;
    const state = get();
    if (!state.searchFilters.keywords.includes(trimmed)) {
      set({
        searchFilters: {
          ...state.searchFilters,
          keywords: [...state.searchFilters.keywords, trimmed],
        },
      });
    }
  },
  
  removeSearchKeyword: (keyword) => set((state) => ({
    searchFilters: {
      ...state.searchFilters,
      keywords: state.searchFilters.keywords.filter(k => k !== keyword),
    },
  })),
  
  setSearchTags: (tagIds) => set((state) => ({
    searchFilters: { ...state.searchFilters, tagIds },
  })),
  
  addSearchTag: (tagId) => {
    const state = get();
    if (!state.searchFilters.tagIds.includes(tagId)) {
      set({
        searchFilters: {
          ...state.searchFilters,
          tagIds: [...state.searchFilters.tagIds, tagId],
        },
      });
    }
  },
  
  removeSearchTag: (tagId) => set((state) => ({
    searchFilters: {
      ...state.searchFilters,
      tagIds: state.searchFilters.tagIds.filter(id => id !== tagId),
    },
  })),
  
  setSearchMode: (mode) => set((state) => ({
    searchFilters: { ...state.searchFilters, searchMode: mode },
  })),
  
  clearFilters: () => set((state) => ({
    searchFilters: {
      keywords: [],
      tagIds: [],
      searchMode: state.searchFilters.searchMode,
    },
  })),
  
  // Source expansion
  toggleSourceExpanded: (source) => set((state) => {
    const newExpanded = new Set(state.expandedSources);
    if (newExpanded.has(source)) {
      newExpanded.delete(source);
    } else {
      newExpanded.add(source);
    }
    return { expandedSources: newExpanded };
  }),
  
  expandSource: (source) => set((state) => {
    const newExpanded = new Set(state.expandedSources);
    newExpanded.add(source);
    return { expandedSources: newExpanded };
  }),
  
  collapseSource: (source) => set((state) => {
    const newExpanded = new Set(state.expandedSources);
    newExpanded.delete(source);
    return { expandedSources: newExpanded };
  }),
  
  collapseAllSources: () => set({ expandedSources: new Set() }),
  
  // UI actions
  setEditMode: (enabled) => set({ isEditMode: enabled }),
  toggleEditMode: () => set((state) => ({ isEditMode: !state.isEditMode })),
  setShowPlaylistModal: (show) => set({ showPlaylistModal: show }),
  
  // Reset
  reset: () => set(initialState),
}));
