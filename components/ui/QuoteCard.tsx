/**
 * QuoteCard Component
 * Displays a single quote with selection and action options
 */

import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors, Spacing, BorderRadius, FontSizes, FontWeights } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Quote, Tag } from '@/types';
import { TagChip } from './TagChip';

interface QuoteCardProps {
  quote: Quote;
  tags: Tag[];
  isSelected: boolean;
  onToggleSelect: () => void;
  onDelete?: () => void;
  onEdit?: () => void;
  showActions?: boolean;
  isPlaying?: boolean;
}

export function QuoteCard({
  quote,
  tags,
  isSelected,
  onToggleSelect,
  onDelete,
  onEdit,
  showActions = false,
  isPlaying = false,
}: QuoteCardProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  
  const quoteTags = tags.filter(t => quote.tags.includes(t.id));
  
  return (
    <TouchableOpacity
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: isSelected ? colors.primary : colors.border,
        },
        isSelected && { borderWidth: 2 },
        isPlaying && { backgroundColor: colors.primaryLight },
      ]}
      onPress={onToggleSelect}
      activeOpacity={0.8}
      accessibilityLabel={`Quote: ${quote.content}. ${isSelected ? 'Selected' : 'Not selected'}`}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: isSelected }}
    >
      <View style={styles.content}>
        {/* Selection indicator */}
        <View style={styles.selectionContainer}>
          <View
            style={[
              styles.checkbox,
              {
                backgroundColor: isSelected ? colors.primary : 'transparent',
                borderColor: isSelected ? colors.primary : colors.border,
              },
            ]}
          >
            {isSelected && (
              <MaterialIcons name="check" size={14} color="#FFFFFF" />
            )}
          </View>
        </View>
        
        {/* Quote content */}
        <View style={styles.quoteContent}>
          <Text
            style={[styles.quoteText, { color: colors.text }]}
            numberOfLines={3}
          >
            "{quote.content}"
          </Text>
          
          {/* Tags */}
          {quoteTags.length > 0 && (
            <View style={styles.tagsContainer}>
              {quoteTags.slice(0, 3).map(tag => (
                <TagChip key={tag.id} label={tag.name} size="sm" />
              ))}
              {quoteTags.length > 3 && (
                <Text style={[styles.moreText, { color: colors.textSecondary }]}>
                  +{quoteTags.length - 3}
                </Text>
              )}
            </View>
          )}
          
          {/* Audio type indicator */}
          <View style={styles.metaRow}>
            <MaterialIcons
              name={quote.audioType === 'recording' ? 'mic' : 'record-voice-over'}
              size={14}
              color={colors.textSecondary}
            />
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>
              {quote.audioType === 'recording' ? 'Recording' : 'TTS'}
            </Text>
            {isPlaying && (
              <>
                <MaterialIcons
                  name="volume-up"
                  size={14}
                  color={colors.primary}
                  style={styles.playingIcon}
                />
                <Text style={[styles.metaText, { color: colors.primary }]}>
                  Playing
                </Text>
              </>
            )}
          </View>
        </View>
        
        {/* Actions */}
        {showActions && (
          <View style={styles.actionsColumn}>
            {onEdit && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={onEdit}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel="Edit quote"
              >
                <MaterialIcons name="edit" size={20} color={colors.primary} />
              </TouchableOpacity>
            )}
            {onDelete && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={onDelete}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel="Delete quote"
              >
                <MaterialIcons name="delete-outline" size={20} color={colors.error} />
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.sm,
    overflow: 'hidden',
  },
  content: {
    flexDirection: 'row',
    padding: Spacing.md,
  },
  selectionContainer: {
    marginRight: Spacing.md,
    paddingTop: 2,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quoteContent: {
    flex: 1,
  },
  quoteText: {
    fontSize: FontSizes.md,
    lineHeight: 22,
    fontStyle: 'italic',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: Spacing.sm,
    alignItems: 'center',
  },
  moreText: {
    fontSize: FontSizes.xs,
    marginLeft: Spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  metaText: {
    fontSize: FontSizes.xs,
    marginLeft: Spacing.xs,
  },
  playingIcon: {
    marginLeft: Spacing.md,
  },
  actionsColumn: {
    marginLeft: Spacing.sm,
    gap: Spacing.sm,
  },
  actionButton: {
    padding: Spacing.xs,
  },
});
