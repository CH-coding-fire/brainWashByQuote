/**
 * React Query hooks for quotes CRUD operations
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  loadAppData,
  addQuote,
  updateQuote,
  deleteQuote,
  deleteQuotesBySource,
  saveRecording,
} from '@/services/storageService';
import { Quote, AppData } from '@/types';

// Query keys
export const QUERY_KEYS = {
  appData: ['appData'] as const,
  quotes: ['quotes'] as const,
  tags: ['tags'] as const,
  playlists: ['playlists'] as const,
  settings: ['settings'] as const,
};

/**
 * Hook to load all app data
 */
export function useAppData() {
  return useQuery({
    queryKey: QUERY_KEYS.appData,
    queryFn: loadAppData,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Hook to get all quotes
 */
export function useQuotes() {
  const { data, ...rest } = useAppData();
  // #region agent log
  const quotes = data?.quotes ?? [];
  fetch('http://127.0.0.1:7242/ingest/d25782b7-ab8c-4efb-a36c-c1081c41d296',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useQuotes.ts:43',message:'useQuotes returning quotes',data:{quotesCount:quotes.length,quoteIds:quotes.map(q=>q.id),audioTypes:quotes.map(q=>({id:q.id,audioType:q.audioType,hasRecordingPath:!!q.recordingPath}))},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'C'})}).catch(()=>{});
  // #endregion
  return {
    ...rest,
    data: quotes,
  };
}

/**
 * Hook to get all tags
 */
export function useTags() {
  const { data, ...rest } = useAppData();
  return {
    ...rest,
    data: data?.tags ?? [],
  };
}

/**
 * Hook to get all playlists
 */
export function usePlaylists() {
  const { data, ...rest } = useAppData();
  return {
    ...rest,
    data: data?.playlists ?? [],
  };
}

/**
 * Hook to get settings
 */
export function useSettings() {
  const { data, ...rest } = useAppData();
  return {
    ...rest,
    data: data?.settings,
  };
}

/**
 * Hook to add a new quote
 */
export function useAddQuote() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (params: {
      quote: Omit<Quote, 'id' | 'createdAt'>;
      tempRecordingUri?: string;
      originalExtension?: string;
    }) => {
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/d25782b7-ab8c-4efb-a36c-c1081c41d296',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useQuotes.ts:91',message:'addQuote called',data:{audioType:params.quote.audioType,hasRecordingUri:!!params.tempRecordingUri,source:params.quote.source},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'A'})}).catch(()=>{});
      // #endregion
      
      // First add the quote
      const newQuote = await addQuote(params.quote);
      
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/d25782b7-ab8c-4efb-a36c-c1081c41d296',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useQuotes.ts:96',message:'newQuote created',data:{id:newQuote.id,audioType:newQuote.audioType,hasRecordingPath:!!newQuote.recordingPath},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'A'})}).catch(()=>{});
      // #endregion
      
      // If there's a recording, save it
      if (params.tempRecordingUri && params.quote.audioType === 'recording') {
        const recordingPath = await saveRecording(params.tempRecordingUri, newQuote.id, params.originalExtension);
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/d25782b7-ab8c-4efb-a36c-c1081c41d296',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useQuotes.ts:102',message:'recording saved and quote updated',data:{id:newQuote.id,recordingPath},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'E'})}).catch(()=>{});
        // #endregion
        // Update the quote with the recording path
        await updateQuote(newQuote.id, { recordingPath });
        return { ...newQuote, recordingPath };
      }
      
      return newQuote;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.appData });
    },
  });
}

/**
 * Hook to update a quote
 */
export function useUpdateQuote() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({
      id,
      updates,
    }: {
      id: string;
      updates: Partial<Omit<Quote, 'id' | 'createdAt'>>;
    }) => updateQuote(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.appData });
    },
  });
}

/**
 * Hook to delete a quote
 */
export function useDeleteQuote() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => deleteQuote(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.appData });
    },
  });
}

/**
 * Hook to delete all quotes from a source
 */
export function useDeleteQuotesBySource() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (source: string) => deleteQuotesBySource(source),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.appData });
    },
  });
}

/**
 * Hook to get quotes grouped by source
 */
export function useQuotesGroupedBySource() {
  const { data: quotes = [], ...rest } = useQuotes();
  
  const grouped = quotes.reduce((acc, quote) => {
    if (!acc[quote.source]) {
      acc[quote.source] = [];
    }
    acc[quote.source].push(quote);
    return acc;
  }, {} as Record<string, Quote[]>);
  
  return {
    ...rest,
    data: grouped,
  };
}

/**
 * Hook to search quotes by keywords and tags
 */
export function useFilteredQuotes(
  keywords: string[],
  tagIds: string[],
  mode: 'AND' | 'OR'
) {
  const { data: quotes = [], ...rest } = useQuotes();
  
  const filtered = quotes.filter(quote => {
    // If no filters, show all
    if (keywords.length === 0 && tagIds.length === 0) {
      return true;
    }
    
    const keywordMatches = keywords.length === 0 || (() => {
      const lowerContent = quote.content.toLowerCase();
      const lowerSource = quote.source.toLowerCase();
      
      if (mode === 'OR') {
        return keywords.some(
          k => lowerContent.includes(k.toLowerCase()) || lowerSource.includes(k.toLowerCase())
        );
      } else {
        return keywords.every(
          k => lowerContent.includes(k.toLowerCase()) || lowerSource.includes(k.toLowerCase())
        );
      }
    })();
    
    const tagMatches = tagIds.length === 0 || (() => {
      if (mode === 'OR') {
        return tagIds.some(tagId => quote.tags.includes(tagId));
      } else {
        return tagIds.every(tagId => quote.tags.includes(tagId));
      }
    })();
    
    if (mode === 'OR') {
      return keywordMatches || tagMatches;
    } else {
      return keywordMatches && tagMatches;
    }
  });
  
  return {
    ...rest,
    data: filtered,
  };
}
