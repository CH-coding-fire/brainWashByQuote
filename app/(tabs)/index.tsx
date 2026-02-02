/**
 * Home Screen (Screen A)
 * Shows playback state, cumulative time, test sound, and randomness info
 */

import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Modal,
  FlatList,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { LoadingState } from '@/components/ui/LoadingState';
import { ErrorState } from '@/components/ui/ErrorState';
import { EmptyState } from '@/components/ui/EmptyState';
import { Colors, Spacing, BorderRadius, FontSizes, FontWeights, Shadows } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAppStore } from '@/store/useAppStore';
import { useQuotes, useSettings, useTags } from '@/hooks/useQuotes';
import { usePlaybackEngine } from '@/hooks/usePlaybackEngine';
import { playTestSound } from '@/services/audioService';
import { formatDuration } from '@/utils/helpers';
import { getProbabilityDescription } from '@/utils/probability';
import { Quote } from '@/types';

export default function HomeScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  
  const { data: quotes = [], isLoading, isError, refetch } = useQuotes();
  const { data: tags = [] } = useTags();
  const { data: settings } = useSettings();
  
  const {
    playbackStatus,
    cumulativeTimeMs,
    currentQuoteId,
    currentPlaylistQuoteIds,
    sessionStartTime,
  } = useAppStore();
  
  const { isRunning, canStart, playlistQuoteCount, toggle } = usePlaybackEngine();
  
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [displayTime, setDisplayTime] = useState(cumulativeTimeMs);
  
  // Update display time every second when running
  useEffect(() => {
    if (isRunning && sessionStartTime) {
      const interval = setInterval(() => {
        setDisplayTime(cumulativeTimeMs + (Date.now() - sessionStartTime));
      }, 1000);
      return () => clearInterval(interval);
    } else {
      setDisplayTime(cumulativeTimeMs);
    }
  }, [isRunning, sessionStartTime, cumulativeTimeMs]);
  
  // Get current quote details
  const currentQuote = currentQuoteId
    ? quotes.find(q => q.id === currentQuoteId)
    : null;
  
  // Get playlist quotes
  const playlistQuotes = quotes.filter(q => currentPlaylistQuoteIds.includes(q.id));
  
  const handleTestSound = async () => {
    try {
      await playTestSound();
    } catch (error) {
      console.error('Error playing test sound:', error);
    }
  };
  
  const handleTogglePlayback = () => {
    if (!canStart && !isRunning) {
      router.push('/library');
      return;
    }
    toggle();
  };
  
  if (isLoading) {
    return (
      <ScreenContainer>
        <LoadingState message="Loading your quotes..." />
      </ScreenContainer>
    );
  }
  
  if (isError) {
    return (
      <ScreenContainer>
        <ErrorState
          title="Failed to load"
          message="We couldn't load your quotes. Please try again."
          onRetry={refetch}
        />
      </ScreenContainer>
    );
  }
  
  return (
    <ScreenContainer scrollable>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>
          Brainwash By Quote
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Train your mind with inspiring words
        </Text>
      </View>
      
      {/* Status Card */}
      <Card style={styles.statusCard}>
        <View style={styles.statusHeader}>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: isRunning ? colors.successLight : colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: isRunning ? colors.success : colors.textSecondary,
                },
              ]}
            />
            <Text
              style={[
                styles.statusText,
                {
                  color: isRunning ? colors.success : colors.textSecondary,
                },
              ]}
            >
              {isRunning ? 'Running' : 'Stopped'}
            </Text>
          </View>
        </View>
        
        {/* Time Display */}
        <View style={styles.timeContainer}>
          <Text style={[styles.timeLabel, { color: colors.textSecondary }]}>
            Total Time Played
          </Text>
          <Text style={[styles.timeValue, { color: colors.text }]}>
            {formatDuration(displayTime)}
          </Text>
        </View>
        
        {/* Current Quote */}
        {currentQuote && (
          <View style={[styles.currentQuote, { backgroundColor: colors.primaryLight }]}>
            <MaterialIcons name="format-quote" size={20} color={colors.primary} />
            <Text
              style={[styles.currentQuoteText, { color: colors.text }]}
              numberOfLines={2}
            >
              "{currentQuote.content}"
            </Text>
            <Text style={[styles.currentQuoteSource, { color: colors.textSecondary }]}>
              — {currentQuote.source}
            </Text>
          </View>
        )}
        
        {/* Play/Stop Button */}
        <TouchableOpacity
          style={[
            styles.playButton,
            {
              backgroundColor: isRunning ? colors.error : colors.primary,
            },
            Shadows.lg,
          ]}
          onPress={handleTogglePlayback}
          activeOpacity={0.8}
          accessibilityLabel={isRunning ? 'Stop playback' : 'Start playback'}
          accessibilityRole="button"
        >
          <MaterialIcons
            name={isRunning ? 'stop' : 'play-arrow'}
            size={48}
            color="#FFFFFF"
          />
        </TouchableOpacity>
        
        {!canStart && !isRunning && (
          <Text style={[styles.noPlaylistText, { color: colors.textSecondary }]}>
            Select quotes in Library to start
          </Text>
        )}
      </Card>
      
      {/* Playlist Info */}
      <Card style={styles.infoCard}>
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>
              In Playlist
            </Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>
              {playlistQuoteCount} quotes
            </Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>
              Total Quotes
            </Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>
              {quotes.length}
            </Text>
          </View>
        </View>
        
        <Button
          title="View Playlist"
          onPress={() => setShowPlaylistModal(true)}
          variant="outline"
          fullWidth
          disabled={playlistQuoteCount === 0}
          style={styles.viewPlaylistButton}
        />
      </Card>
      
      {/* Randomness Info */}
      <Card style={styles.infoCard}>
        <View style={styles.infoHeader}>
          <MaterialIcons name="tune" size={20} color={colors.primary} />
          <Text style={[styles.infoTitle, { color: colors.text }]}>
            Randomness Setting
          </Text>
        </View>
        <Text style={[styles.probabilityDesc, { color: colors.textSecondary }]}>
          {settings ? getProbabilityDescription(settings.probabilityBalance) : 'Loading...'}
        </Text>
        <Button
          title="Adjust in Settings"
          onPress={() => router.push('/settings')}
          variant="ghost"
          size="sm"
        />
      </Card>
      
      {/* Test Sound */}
      <Card style={styles.infoCard}>
        <View style={styles.infoHeader}>
          <MaterialIcons name="volume-up" size={20} color={colors.primary} />
          <Text style={[styles.infoTitle, { color: colors.text }]}>
            Audio Test
          </Text>
        </View>
        <Text style={[styles.infoDesc, { color: colors.textSecondary }]}>
          Test if your device sound is working correctly
        </Text>
        <Button
          title="Play Test Sound"
          onPress={handleTestSound}
          variant="secondary"
          fullWidth
          style={styles.testButton}
        />
      </Card>
      
      {/* Playlist Modal */}
      <Modal
        visible={showPlaylistModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowPlaylistModal(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              Current Playlist
            </Text>
            <TouchableOpacity
              onPress={() => setShowPlaylistModal(false)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <MaterialIcons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          
          {playlistQuotes.length === 0 ? (
            <EmptyState
              icon="queue-music"
              title="No quotes in playlist"
              message="Go to Library to add quotes to your playlist"
              actionLabel="Go to Library"
              onAction={() => {
                setShowPlaylistModal(false);
                router.push('/library');
              }}
            />
          ) : (
            <FlatList
              data={playlistQuotes}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.playlistContent}
              renderItem={({ item, index }) => (
                <View
                  style={[
                    styles.playlistItem,
                    { backgroundColor: colors.surface },
                    currentQuoteId === item.id && {
                      backgroundColor: colors.primaryLight,
                    },
                  ]}
                >
                  <Text style={[styles.playlistIndex, { color: colors.textSecondary }]}>
                    {index + 1}
                  </Text>
                  <View style={styles.playlistItemContent}>
                    <Text
                      style={[styles.playlistQuote, { color: colors.text }]}
                      numberOfLines={2}
                    >
                      "{item.content}"
                    </Text>
                    <Text style={[styles.playlistSource, { color: colors.textSecondary }]}>
                      — {item.source}
                    </Text>
                  </View>
                  {currentQuoteId === item.id && (
                    <MaterialIcons name="volume-up" size={20} color={colors.primary} />
                  )}
                </View>
              )}
            />
          )}
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingVertical: Spacing.xl,
    alignItems: 'center',
  },
  title: {
    fontSize: FontSizes.xxl,
    fontWeight: FontWeights.bold,
  },
  subtitle: {
    fontSize: FontSizes.md,
    marginTop: Spacing.xs,
  },
  statusCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    marginBottom: Spacing.lg,
  },
  statusHeader: {
    marginBottom: Spacing.lg,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: Spacing.sm,
  },
  statusText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  timeContainer: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  timeLabel: {
    fontSize: FontSizes.sm,
    marginBottom: Spacing.xs,
  },
  timeValue: {
    fontSize: FontSizes.display,
    fontWeight: FontWeights.bold,
    fontVariant: ['tabular-nums'],
  },
  currentQuote: {
    width: '100%',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  currentQuoteText: {
    fontSize: FontSizes.md,
    fontStyle: 'italic',
    marginTop: Spacing.sm,
    lineHeight: 22,
  },
  currentQuoteSource: {
    fontSize: FontSizes.sm,
    marginTop: Spacing.sm,
    textAlign: 'right',
  },
  playButton: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noPlaylistText: {
    fontSize: FontSizes.sm,
    marginTop: Spacing.md,
  },
  infoCard: {
    marginBottom: Spacing.lg,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: Spacing.md,
  },
  infoItem: {
    flex: 1,
  },
  infoLabel: {
    fontSize: FontSizes.sm,
    marginBottom: Spacing.xs,
  },
  infoValue: {
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.semibold,
  },
  viewPlaylistButton: {
    marginTop: Spacing.sm,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  infoTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
    marginLeft: Spacing.sm,
  },
  infoDesc: {
    fontSize: FontSizes.sm,
    marginBottom: Spacing.md,
    lineHeight: 20,
  },
  probabilityDesc: {
    fontSize: FontSizes.sm,
    lineHeight: 20,
    marginBottom: Spacing.sm,
  },
  testButton: {
    marginTop: Spacing.sm,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.lg,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
  },
  playlistContent: {
    padding: Spacing.lg,
  },
  playlistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  playlistIndex: {
    fontSize: FontSizes.sm,
    width: 24,
    textAlign: 'center',
  },
  playlistItemContent: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  playlistQuote: {
    fontSize: FontSizes.sm,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  playlistSource: {
    fontSize: FontSizes.xs,
    marginTop: Spacing.xs,
  },
});
