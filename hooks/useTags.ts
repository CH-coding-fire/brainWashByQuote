/**
 * React Query hooks for tag operations
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { addTag, deleteTag } from '@/services/storageService';
import { QUERY_KEYS, useTags } from './useQuotes';

/**
 * Hook to add a new tag
 */
export function useAddTag() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (name: string) => addTag(name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.appData });
    },
  });
}

/**
 * Hook to delete a tag
 */
export function useDeleteTag() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => deleteTag(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.appData });
    },
  });
}

/**
 * Hook to get a tag by ID
 */
export function useTagById(id: string) {
  const { data: tags = [] } = useTags();
  return tags.find(t => t.id === id) ?? null;
}

/**
 * Hook to get tags by IDs
 */
export function useTagsByIds(ids: string[]) {
  const { data: tags = [] } = useTags();
  return tags.filter(t => ids.includes(t.id));
}

/**
 * Hook to search tags by name
 */
export function useSearchTags(searchTerm: string) {
  const { data: tags = [] } = useTags();
  
  if (!searchTerm.trim()) {
    return tags;
  }
  
  const lowerSearch = searchTerm.toLowerCase();
  return tags.filter(t => t.name.toLowerCase().includes(lowerSearch));
}
