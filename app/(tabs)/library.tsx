/**
 * Playlist Screen (Screen B)
 * Search, filter, and manage quotes with playlist functionality
 */

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { LoadingState } from '@/components/ui/LoadingState';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { SourceAccordion } from '@/components/ui/SourceAccordion';
import { TagChip } from '@/components/ui/TagChip';
import { BorderRadius, FontSizes, FontWeights, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/useColors';
import { useDeletePlaylist, useSavePlaylist } from '@/hooks/usePlaylists';
import { useDeleteQuote, useDeleteQuotesBySource, usePlaylists, useQuotes, useTags } from '@/hooks/useQuotes';
import { useAppStore } from '@/store/useAppStore';
import { useTranslation } from '@/hooks/useTranslation';
import { Playlist, SourceGroup } from '@/types';
import { sortSources } from '@/utils/helpers';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

export default function LibraryScreen() {
  const colors = useColors();
  const { t } = useTranslation();
  
  const { data: quotes = [], isLoading, isError, refetch } = useQuotes();
  const { data: tags = [] } = useTags();
  const { data: playlists = [] } = usePlaylists();
  
  const deleteQuoteMutation = useDeleteQuote();
  const deleteSourceMutation = useDeleteQuotesBySource();
  const savePlaylistMutation = useSavePlaylist();
  const deletePlaylistMutation = useDeletePlaylist();
  
  const {
    currentPlaylistQuoteIds,
    currentPlaylistName,
    currentPlaylistId,
    hasUnsavedChanges,
    searchFilters,
    expandedSources,
    addSearchKeyword,
    removeSearchKeyword,
    addSearchTag,
    removeSearchTag,
    setSearchMode,
    clearFilters,
    toggleSourceExpanded,
    toggleQuoteInPlaylist,
    selectAllFromSource,
    deselectAllFromSource,
    setCurrentPlaylist,
    markPlaylistSaved,
    currentQuoteId,
  } = useAppStore();
  
  const [searchText, setSearchText] = useState('');
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [playlistName, setPlaylistName] = useState('');
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);
  
  // Whether the save modal should show "Update" or "Create new"
  const isUpdatingExistingPlaylist = !!(
    currentPlaylistName &&
    playlistName.trim().toLowerCase() === currentPlaylistName.toLowerCase()
  );

  // Filter quotes based on search criteria
  const filteredQuotes = useMemo(() => {
    const { keywords, tagIds, searchMode } = searchFilters;
    
    if (keywords.length === 0 && tagIds.length === 0) {
      return quotes;
    }
    
    return quotes.filter(quote => {
      // Calculate keyword match only if keywords exist
      let keywordMatch: boolean | undefined;
      if (keywords.length > 0) {
        const searchText = `${quote.content} ${quote.source}`.toLowerCase();
        if (searchMode === 'OR') {
          keywordMatch = keywords.some(k => searchText.includes(k.toLowerCase()));
        } else {
          keywordMatch = keywords.every(k => searchText.includes(k.toLowerCase()));
        }
      }
      
      // Calculate tag match only if tags exist
      let tagMatch: boolean | undefined;
      if (tagIds.length > 0) {
        if (searchMode === 'OR') {
          tagMatch = tagIds.some(id => quote.tags.includes(id));
        } else {
          tagMatch = tagIds.every(id => quote.tags.includes(id));
        }
      }
      
      // Collect active matches (ignore undefined/inactive filters)
      const activeMatches: boolean[] = [];
      if (keywordMatch !== undefined) activeMatches.push(keywordMatch);
      if (tagMatch !== undefined) activeMatches.push(tagMatch);
      
      if (searchMode === 'OR') {
        // OR mode: quote must match at least one active criterion
        return activeMatches.some(m => m);
      }
      // AND mode: quote must match all active criteria
      return activeMatches.every(m => m);
    });
  }, [quotes, searchFilters]);
  
  // Group quotes by source
  const sourceGroups = useMemo((): SourceGroup[] => {
    const groups: Record<string, SourceGroup> = {};
    
    // Group all quotes by source
    quotes.forEach(quote => {
      if (!groups[quote.source]) {
        groups[quote.source] = {
          source: quote.source,
          quotes: [],
          matchingQuotes: [],
          selectedCount: 0,
          totalCount: 0,
          isExpanded: expandedSources.has(quote.source),
        };
      }
      groups[quote.source].quotes.push(quote);
      groups[quote.source].totalCount++;
      
      if (currentPlaylistQuoteIds.includes(quote.id)) {
        groups[quote.source].selectedCount++;
      }
    });
    
    // Add matching quotes
    filteredQuotes.forEach(quote => {
      if (groups[quote.source]) {
        groups[quote.source].matchingQuotes.push(quote);
      }
    });
    
    // Filter to only sources with matching quotes
    const filteredGroups = Object.values(groups).filter(
      g => g.matchingQuotes.length > 0
    );
    
    return sortSources(filteredGroups);
  }, [quotes, filteredQuotes, currentPlaylistQuoteIds, expandedSources]);
  
  // Tag suggestions based on search
  const tagSuggestions = useMemo(() => {
    if (!searchText) return [];
    const lower = searchText.toLowerCase();
    return tags.filter(
      tag =>
        tag.name.toLowerCase().includes(lower) &&
        !searchFilters.tagIds.includes(tag.id)
    );
  }, [searchText, tags, searchFilters.tagIds]);
  
  // Source suggestions for adding as tag
  const sourceSuggestions = useMemo(() => {
    if (!searchText) return [];
    const lower = searchText.toLowerCase();
    const sources = [...new Set(quotes.map(q => q.source))];
    return sources.filter(s => s.toLowerCase().includes(lower));
  }, [searchText, quotes]);
  
  const handleSearch = () => {
    if (searchText.trim()) {
      addSearchKeyword(searchText.trim());
      setSearchText('');
      setShowTagSuggestions(false);
    }
  };
  
  const handleSelectTag = (tagId: string) => {
    addSearchTag(tagId);
    setSearchText('');
    setShowTagSuggestions(false);
  };
  
  const handleSavePlaylist = async () => {
    if (!playlistName.trim()) return;
    
    try {
      // Only use existingId if the name matches the current playlist name
      // If user types a different name, create a new playlist instead of overwriting
      const isSameName = currentPlaylistName && 
        playlistName.trim().toLowerCase() === currentPlaylistName.toLowerCase();
      const existingId = isSameName ? (currentPlaylistId || undefined) : undefined;
      
      const result = await savePlaylistMutation.mutateAsync({
        name: playlistName.trim(),
        quoteIds: currentPlaylistQuoteIds,
        existingId,
      });
      
      markPlaylistSaved(result.name, result.id);
      setShowSaveModal(false);
      setPlaylistName('');
    } catch (error) {
      Alert.alert(t('common.error'), t('library.failedSavePlaylist'));
    }
  };
  
  const handleLoadPlaylist = (playlist: Playlist) => {
    setCurrentPlaylist(playlist.quoteIds, playlist.name, playlist.id);
    setShowLoadModal(false);
  };
  
  const handleDeletePlaylist = (playlist: Playlist) => {
    Alert.alert(
      t('library.deletePlaylistTitle'),
      t('library.deletePlaylistMsg', { name: playlist.name }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: () => deletePlaylistMutation.mutate(playlist.id),
        },
      ]
    );
  };
  
  const handleDeleteQuote = (quoteId: string) => {
    Alert.alert(
      t('library.deleteQuoteTitle'),
      t('library.deleteQuoteMsg'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: () => deleteQuoteMutation.mutate(quoteId),
        },
      ]
    );
  };
  
  const handleEditQuote = (quoteId: string) => {
    router.push(`/edit-quote?quoteId=${quoteId}`);
  };
  
  const handleDeleteSource = (source: string) => {
    Alert.alert(
      t('library.deleteAllTitle'),
      t('library.deleteAllMsg', { source }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('library.deleteAll'),
          style: 'destructive',
          onPress: () => deleteSourceMutation.mutate(source),
        },
      ]
    );
  };
  
  if (isLoading) {
    return (
      <ScreenContainer>
        <LoadingState message={t('library.loading')} />
      </ScreenContainer>
    );
  }
  
  if (isError) {
    return (
      <ScreenContainer>
        <ErrorState onRetry={refetch} />
      </ScreenContainer>
    );
  }
  
  return (
    <ScreenContainer>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Search Bar */}
        <View style={styles.searchSection}>
          <View style={[styles.searchBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <MaterialIcons name="search" size={20} color={colors.textSecondary} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder={t('library.searchPlaceholder')}
              placeholderTextColor={colors.textTertiary}
              value={searchText}
              onChangeText={(text) => {
                setSearchText(text);
                setShowTagSuggestions(text.length > 0);
              }}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
            />
            {searchText.length > 0 && (
              <TouchableOpacity onPress={() => setSearchText('')}>
                <MaterialIcons name="close" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>
          
          {/* Search Mode Toggle */}
          <View style={styles.modeToggle}>
            <TouchableOpacity
              style={[
                styles.modeButton,
                searchFilters.searchMode === 'OR' && {
                  backgroundColor: colors.primary,
                },
              ]}
              onPress={() => setSearchMode('OR')}
            >
              <Text
                style={[
                  styles.modeButtonText,
                  {
                    color:
                      searchFilters.searchMode === 'OR'
                        ? '#FFFFFF'
                        : colors.textSecondary,
                  },
                ]}
              >
                OR
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.modeButton,
                searchFilters.searchMode === 'AND' && {
                  backgroundColor: colors.primary,
                },
              ]}
              onPress={() => setSearchMode('AND')}
            >
              <Text
                style={[
                  styles.modeButtonText,
                  {
                    color:
                      searchFilters.searchMode === 'AND'
                        ? '#FFFFFF'
                        : colors.textSecondary,
                  },
                ]}
              >
                AND
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        
        {/* Tag Suggestions Dropdown */}
        {showTagSuggestions && (tagSuggestions.length > 0 || sourceSuggestions.length > 0) && (
          <View style={[styles.suggestionsDropdown, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {tagSuggestions.length > 0 && (
              <View style={styles.suggestionSection}>
                <Text style={[styles.suggestionLabel, { color: colors.textSecondary }]}>
                  {t('library.tags')}
                </Text>
                {tagSuggestions.slice(0, 5).map(tag => (
                  <TouchableOpacity
                    key={tag.id}
                    style={styles.suggestionItem}
                    onPress={() => handleSelectTag(tag.id)}
                  >
                    <MaterialIcons name="label" size={16} color={colors.primary} />
                    <Text style={[styles.suggestionText, { color: colors.text }]}>
                      {tag.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            {sourceSuggestions.length > 0 && (
              <View style={styles.suggestionSection}>
                <Text style={[styles.suggestionLabel, { color: colors.textSecondary }]}>
                  {t('library.sourcesTapToSearch')}
                </Text>
                {sourceSuggestions.slice(0, 3).map(source => (
                  <TouchableOpacity
                    key={source}
                    style={styles.suggestionItem}
                    onPress={() => {
                      addSearchKeyword(source);
                      setSearchText('');
                      setShowTagSuggestions(false);
                    }}
                  >
                    <MaterialIcons name="person" size={16} color={colors.secondary} />
                    <Text style={[styles.suggestionText, { color: colors.text }]}>
                      {source}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}
        
        {/* Active Filters */}
        {(searchFilters.keywords.length > 0 || searchFilters.tagIds.length > 0) && (
          <View style={styles.filtersSection}>
            <View style={styles.filtersRow}>
              {searchFilters.keywords.map(keyword => (
                <TagChip
                  key={keyword}
                  label={keyword}
                  onRemove={() => removeSearchKeyword(keyword)}
                  variant="filled"
                />
              ))}
              {searchFilters.tagIds.map(tagId => {
                const tag = tags.find(t => t.id === tagId);
                return tag ? (
                  <TagChip
                    key={tagId}
                    label={tag.name}
                    selected
                    onRemove={() => removeSearchTag(tagId)}
                  />
                ) : null;
              })}
            </View>
            <TouchableOpacity onPress={clearFilters}>
              <Text style={[styles.clearText, { color: colors.primary }]}>
                {t('library.clearAll')}
              </Text>
            </TouchableOpacity>
          </View>
        )}
        
        {/* Playlist Actions */}
        <View style={styles.playlistActions}>
          <View style={styles.playlistInfo}>
            <View style={styles.playlistNameRow}>
              {hasUnsavedChanges && (
                <MaterialIcons name="edit" size={14} color={colors.warning} style={{ marginRight: 4 }} />
              )}
              <Text
                style={[
                  styles.playlistName,
                  { color: hasUnsavedChanges ? colors.warning : colors.text },
                ]}
                numberOfLines={1}
              >
                {currentPlaylistName || t('library.noPlaylist')}
              </Text>
            </View>
            <Text style={[styles.selectedCount, { color: colors.textSecondary }]}>
              {t('library.nQuotesSelected', { n: currentPlaylistQuoteIds.length })}
            </Text>
          </View>
          <View style={styles.playlistButtons}>
            <Button
              title={t('library.load')}
              onPress={() => setShowLoadModal(true)}
              variant="ghost"
              size="sm"
              disabled={playlists.length === 0}
            />
            <Button
              title={hasUnsavedChanges ? t('library.saveList') : t('library.listSaved')}
              onPress={() => {
                setPlaylistName(currentPlaylistName || '');
                setShowSaveModal(true);
              }}
              variant={hasUnsavedChanges ? 'primary' : 'ghost'}
              size="sm"
              disabled={!hasUnsavedChanges && currentPlaylistId !== null}
            />
          </View>
        </View>
        
        {/* Quotes List */}
        <ScrollView
          style={styles.quotesList}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {quotes.length === 0 ? (
            <EmptyState
              icon="format-quote"
              title={t('library.noQuotesYet')}
              message={t('library.addFirstQuote')}
            />
          ) : sourceGroups.length === 0 ? (
            <EmptyState
              icon="search-off"
              title={t('library.noMatchesFound')}
              message={t('library.adjustSearch')}
              actionLabel={t('library.clearFilters')}
              onAction={clearFilters}
            />
          ) : (
            sourceGroups.map(group => (
              <SourceAccordion
                key={group.source}
                source={group.source}
                quotes={group.quotes}
                matchingQuotes={group.matchingQuotes}
                allTags={tags}
                selectedQuoteIds={currentPlaylistQuoteIds}
                isExpanded={group.isExpanded}
                onToggleExpand={() => toggleSourceExpanded(group.source)}
                onToggleQuote={toggleQuoteInPlaylist}
                onSelectAll={() => selectAllFromSource(group.quotes.map(q => q.id))}
                onDeselectAll={() => deselectAllFromSource(group.quotes.map(q => q.id))}
                onDeleteSource={() => handleDeleteSource(group.source)}
                onDeleteQuote={handleDeleteQuote}
                onEditQuote={handleEditQuote}
                showActions={true}
                currentPlayingQuoteId={currentQuoteId}
                hasActiveSearch={searchFilters.keywords.length > 0 || searchFilters.tagIds.length > 0}
              />
            ))
          )}
          <View style={styles.bottomSpacer} />
        </ScrollView>
        
        {/* Save Playlist Modal */}
        <Modal
          visible={showSaveModal}
          animationType="fade"
          transparent
          onRequestClose={() => setShowSaveModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {t('library.savePlaylist')}
              </Text>
              <Input
                label={t('library.playlistName')}
                placeholder={t('library.enterName')}
                value={playlistName}
                onChangeText={setPlaylistName}
              />
              
              {/* Save mode indicator */}
              {playlistName.trim() !== '' && (
                <View style={[
                  styles.saveIndicator,
                  {
                    backgroundColor: isUpdatingExistingPlaylist
                      ? colors.warningLight
                      : colors.successLight,
                  },
                ]}>
                  <MaterialIcons
                    name={isUpdatingExistingPlaylist ? 'sync' : 'add-circle-outline'}
                    size={16}
                    color={isUpdatingExistingPlaylist ? colors.warning : colors.success}
                  />
                  <Text style={[
                    styles.saveIndicatorText,
                    {
                      color: isUpdatingExistingPlaylist ? colors.warning : colors.success,
                    },
                  ]}>
                    {isUpdatingExistingPlaylist
                      ? t('library.updatePlaylist', { name: currentPlaylistName || '' })
                      : t('library.createNewPlaylist')}
                  </Text>
                </View>
              )}
              
              <View style={styles.modalButtons}>
                <Button
                  title={t('common.cancel')}
                  onPress={() => setShowSaveModal(false)}
                  variant="ghost"
                  style={styles.modalButton}
                />
                <Button
                  title={isUpdatingExistingPlaylist ? t('library.update') : t('library.saveNew')}
                  onPress={handleSavePlaylist}
                  variant="primary"
                  style={styles.modalButton}
                  disabled={!playlistName.trim()}
                  loading={savePlaylistMutation.isPending}
                />
              </View>
            </View>
          </View>
        </Modal>
        
        {/* Load Playlist Modal */}
        <Modal
          visible={showLoadModal}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowLoadModal(false)}
        >
          <View style={[styles.loadModalContainer, { backgroundColor: colors.background }]}>
            <View style={[styles.loadModalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {t('library.loadPlaylist')}
              </Text>
              <TouchableOpacity onPress={() => setShowLoadModal(false)}>
                <MaterialIcons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.playlistsList}>
              {playlists.length === 0 ? (
                <EmptyState
                  icon="playlist-add"
                  title={t('library.noSavedPlaylists')}
                  message={t('library.saveSelectionMsg')}
                />
              ) : (
                playlists.map(playlist => (
                  <TouchableOpacity
                    key={playlist.id}
                    style={[
                      styles.playlistItem,
                      { backgroundColor: colors.surface },
                      currentPlaylistId === playlist.id && {
                        borderColor: colors.primary,
                        borderWidth: 2,
                      },
                    ]}
                    onPress={() => handleLoadPlaylist(playlist)}
                  >
                    <View style={styles.playlistItemInfo}>
                      <Text style={[styles.playlistItemName, { color: colors.text }]}>
                        {playlist.name}
                      </Text>
                      <Text style={[styles.playlistItemCount, { color: colors.textSecondary }]}>
                        {t('library.nQuotes', { n: playlist.quoteIds.length })}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => handleDeletePlaylist(playlist)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <MaterialIcons name="delete-outline" size={20} color={colors.error} />
                    </TouchableOpacity>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    paddingTop: Spacing.md,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    height: 44,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: FontSizes.md,
    marginLeft: Spacing.sm,
  },
  modeToggle: {
    flexDirection: 'row',
    marginLeft: Spacing.sm,
  },
  modeButton: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  modeButtonText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  suggestionsDropdown: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    maxHeight: 200,
  },
  suggestionSection: {
    padding: Spacing.sm,
  },
  suggestionLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
    marginBottom: Spacing.xs,
    textTransform: 'uppercase',
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
  },
  suggestionText: {
    fontSize: FontSizes.md,
    marginLeft: Spacing.sm,
  },
  filtersSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  filtersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    flex: 1,
  },
  clearText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
  },
  playlistActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  playlistInfo: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  playlistNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  playlistName: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.bold,
    flexShrink: 1,
  },
  selectedCount: {
    fontSize: FontSizes.xs,
    marginTop: 2,
  },
  playlistButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  quotesList: {
    flex: 1,
  },
  bottomSpacer: {
    height: 100,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
  },
  modalTitle: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
    marginBottom: Spacing.lg,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: Spacing.md,
    gap: Spacing.sm,
  },
  modalButton: {
    minWidth: 80,
  },
  saveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.sm,
  },
  saveIndicatorText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
    marginLeft: Spacing.xs,
  },
  loadModalContainer: {
    flex: 1,
  },
  loadModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.lg,
    borderBottomWidth: 1,
  },
  playlistsList: {
    flex: 1,
    padding: Spacing.lg,
  },
  playlistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  playlistItemInfo: {
    flex: 1,
  },
  playlistItemName: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
  },
  playlistItemCount: {
    fontSize: FontSizes.sm,
    marginTop: Spacing.xs,
  },
});
