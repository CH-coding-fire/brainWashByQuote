/**
 * React Query hooks for playlist operations
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  savePlaylist,
  deletePlaylist,
} from '@/services/storageService';
import { QUERY_KEYS, usePlaylists } from './useQuotes';

/**
 * Hook to save a playlist (create or update)
 */
export function useSavePlaylist() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({
      name,
      quoteIds,
      existingId,
    }: {
      name: string;
      quoteIds: string[];
      existingId?: string;
    }) => savePlaylist(name, quoteIds, existingId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.appData });
    },
  });
}

/**
 * Hook to delete a playlist
 */
export function useDeletePlaylist() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => deletePlaylist(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.appData });
    },
  });
}

/**
 * Hook to get a playlist by ID
 */
export function usePlaylistById(id: string | null) {
  const { data: playlists = [] } = usePlaylists();
  
  if (!id) return null;
  return playlists.find(p => p.id === id) ?? null;
}

/**
 * Hook to check if a playlist name already exists
 */
export function usePlaylistNameExists() {
  const { data: playlists = [] } = usePlaylists();
  
  return (name: string, excludeId?: string) => {
    const lowerName = name.toLowerCase().trim();
    return playlists.some(
      p => p.name.toLowerCase() === lowerName && p.id !== excludeId
    );
  };
}
