/**
 * SourceAccordion Component
 * Expandable container for quotes grouped by source
 */

import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Spacing, BorderRadius, FontSizes, FontWeights, Shadows } from '@/constants/theme';
import { useColors } from '@/hooks/useColors';
import { useTranslation } from '@/hooks/useTranslation';
import { Quote, Tag } from '@/types';
import { QuoteCard } from './QuoteCard';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface SourceAccordionProps {
  source: string;
  quotes: Quote[];
  matchingQuotes: Quote[];
  allTags: Tag[];
  selectedQuoteIds: string[];
  isExpanded: boolean;
  onToggleExpand: () => void;
  onToggleQuote: (quoteId: string) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onDeleteSource?: () => void;
  onDeleteQuote?: (quoteId: string) => void;
  onEditQuote?: (quoteId: string) => void;
  showActions?: boolean;
  currentPlayingQuoteId?: string | null;
  hasActiveSearch?: boolean;
}

export function SourceAccordion({
  source,
  quotes,
  matchingQuotes,
  allTags,
  selectedQuoteIds,
  isExpanded,
  onToggleExpand,
  onToggleQuote,
  onSelectAll,
  onDeselectAll,
  onDeleteSource,
  onDeleteQuote,
  onEditQuote,
  showActions = false,
  currentPlayingQuoteId,
  hasActiveSearch = false,
}: SourceAccordionProps) {
  const colors = useColors();
  const { t } = useTranslation();
  
  const selectedCount = quotes.filter(q => selectedQuoteIds.includes(q.id)).length;
  const matchCount = matchingQuotes.length;
  const totalCount = quotes.length;
  const allSelected = selectedCount === totalCount && totalCount > 0;
  const someSelected = selectedCount > 0 && selectedCount < totalCount;
  
  const handleToggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    onToggleExpand();
  };
  
  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: selectedCount > 0 ? colors.primary : colors.border,
        },
        selectedCount > 0 && styles.selectedContainer,
        Shadows.sm,
      ]}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerLeft}
          onPress={handleToggleExpand}
          activeOpacity={0.7}
          accessibilityLabel={`${source}. ${matchCount} of ${totalCount} quotes. ${isExpanded ? 'Collapse' : 'Expand'}`}
          accessibilityRole="button"
        >
          <MaterialIcons
            name={isExpanded ? 'keyboard-arrow-down' : 'keyboard-arrow-right'}
            size={24}
            color={colors.textSecondary}
          />
          <View style={styles.headerContent}>
            <Text
              style={[styles.sourceTitle, { color: colors.text }]}
              numberOfLines={1}
            >
              {source}
            </Text>
            <Text style={[styles.countText, { color: colors.textSecondary }]}>
              {hasActiveSearch
                ? t('source.nMatched', { match: matchCount, total: totalCount })
                : t('source.nQuotes', { n: totalCount })}
              {selectedCount > 0 && t('source.nSelected', { n: selectedCount })}
            </Text>
          </View>
        </TouchableOpacity>
        
        {/* Select All / Deselect All buttons - always visible */}
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[styles.headerActionButton, { backgroundColor: colors.primaryLight }]}
            onPress={onSelectAll}
            accessibilityLabel="Select all quotes from this source"
          >
            <MaterialIcons name="add-circle-outline" size={14} color={colors.primary} />
            <Text style={[styles.headerActionText, { color: colors.primary }]}>{t('source.all')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.headerActionButton, { backgroundColor: selectedCount > 0 ? colors.errorLight : colors.background }]}
            onPress={onDeselectAll}
            accessibilityLabel="Deselect all quotes from this source"
            disabled={selectedCount === 0}
          >
            <MaterialIcons 
              name="remove-circle-outline" 
              size={14} 
              color={selectedCount > 0 ? colors.error : colors.textTertiary} 
            />
            <Text style={[styles.headerActionText, { color: selectedCount > 0 ? colors.error : colors.textTertiary }]}>{t('source.clear')}</Text>
          </TouchableOpacity>
        </View>
        
        {/* Selection indicator */}
        <View
          style={[
            styles.selectionIndicator,
            {
              backgroundColor: allSelected
                ? colors.primary
                : someSelected
                ? colors.primaryLight
                : 'transparent',
              borderColor: selectedCount > 0 ? colors.primary : colors.border,
            },
          ]}
        >
          {allSelected && (
            <MaterialIcons name="check" size={14} color="#FFFFFF" />
          )}
          {someSelected && (
            <MaterialIcons name="remove" size={14} color={colors.primary} />
          )}
        </View>
      </View>
      
      {/* Expanded content */}
      {isExpanded && (
        <View style={styles.expandedContent}>
          {/* Delete source button - only in edit mode */}
          {showActions && onDeleteSource && (
            <View style={[styles.actionBar, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: colors.errorLight }]}
                onPress={onDeleteSource}
                accessibilityLabel="Delete all quotes from this source"
              >
                <MaterialIcons name="delete-outline" size={16} color={colors.error} />
                <Text style={[styles.actionText, { color: colors.error }]}>
                  {t('source.deleteSource')}
                </Text>
              </TouchableOpacity>
            </View>
          )}
          
          {/* Quotes list */}
          <View style={styles.quotesContainer}>
            {matchingQuotes.map(quote => (
              <QuoteCard
                key={quote.id}
                quote={quote}
                tags={allTags}
                isSelected={selectedQuoteIds.includes(quote.id)}
                onToggleSelect={() => onToggleQuote(quote.id)}
                onDelete={showActions ? () => onDeleteQuote?.(quote.id) : undefined}
                onEdit={showActions && onEditQuote ? () => onEditQuote(quote.id) : undefined}
                showActions={showActions}
                isPlaying={currentPlayingQuoteId === quote.id}
              />
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    marginBottom: Spacing.md,
    overflow: 'hidden',
  },
  selectedContainer: {
    borderWidth: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: Spacing.sm,
  },
  headerContent: {
    flex: 1,
    marginLeft: Spacing.xs,
  },
  headerActions: {
    flexDirection: 'row',
    gap: Spacing.xs,
    marginRight: Spacing.sm,
  },
  headerActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.md,
    gap: 3,
  },
  headerActionText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
  },
  sourceTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
  },
  countText: {
    fontSize: FontSizes.sm,
    marginTop: 2,
  },
  selectionIndicator: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: Spacing.md,
  },
  expandedContent: {
    borderTopWidth: 1,
  },
  actionBar: {
    flexDirection: 'row',
    padding: Spacing.sm,
    gap: Spacing.sm,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  actionText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
    marginLeft: Spacing.xs,
  },
  quotesContainer: {
    padding: Spacing.md,
    paddingTop: 0,
  },
});
