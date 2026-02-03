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
  TextInput,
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
import { useUpdateSettings } from '@/hooks/useSettings';
import { usePlaybackEngine } from '@/hooks/usePlaybackEngine';
import { playTestSound } from '@/services/audioService';
import { formatDuration } from '@/utils/helpers';
import { getProbabilityDescription } from '@/utils/probability';
import { Quote, Settings } from '@/types';

type FrequencyUnit = Settings['frequencyUnit'];

export default function HomeScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  
  const { data: quotes = [], isLoading, isError, refetch } = useQuotes();
  const { data: tags = [] } = useTags();
  const { data: settings } = useSettings();
  const updateSettingsMutation = useUpdateSettings();
  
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
  const [localFrequency, setLocalFrequency] = useState('10');
  
  // Sync frequency state when settings load
  useEffect(() => {
    if (settings?.frequencyValue !== undefined) {
      setLocalFrequency(String(settings.frequencyValue));
    }
  }, [settings?.frequencyValue]);
  
  const handleFrequencyChange = (value: string) => {
    const numericValue = value.replace(/[^0-9]/g, '');
    setLocalFrequency(numericValue);
  };
  
  const handleFrequencyBlur = () => {
    const num = parseInt(localFrequency, 10);
    if (!isNaN(num) && num > 0) {
      updateSettingsMutation.mutate({ frequencyValue: num });
    } else {
      setLocalFrequency(String(settings?.frequencyValue ?? 10));
    }
  };
  
  const handleUnitChange = (unit: FrequencyUnit) => {
    updateSettingsMutation.mutate({ frequencyUnit: unit });
  };
  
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
      </View>
      
      {/* Compact Status Card */}
      <Card style={styles.statusCard}>
        <View style={styles.statusRow}>
          {/* Status Badge + Time */}
          <View style={styles.statusLeft}>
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
            <View style={styles.timeContainer}>
              <Text style={[styles.timeLabel, { color: colors.textSecondary }]}>
                Total Time
              </Text>
              <Text style={[styles.timeValue, { color: colors.text }]}>
                {formatDuration(displayTime)}
              </Text>
            </View>
          </View>
          
          {/* Play/Stop Button */}
          <TouchableOpacity
            style={[
              styles.playButton,
              {
                backgroundColor: isRunning ? colors.error : colors.primary,
              },
              Shadows.md,
            ]}
            onPress={handleTogglePlayback}
            activeOpacity={0.8}
            accessibilityLabel={isRunning ? 'Stop playback' : 'Start playback'}
            accessibilityRole="button"
          >
            <MaterialIcons
              name={isRunning ? 'stop' : 'play-arrow'}
              size={32}
              color="#FFFFFF"
            />
          </TouchableOpacity>
        </View>
        
        {!canStart && !isRunning && (
          <Text style={[styles.noPlaylistText, { color: colors.textSecondary }]}>
            Select quotes in Library to start
          </Text>
        )}
        
        {/* Current Quote - Show full quote */}
        {currentQuote && (
          <View style={[styles.currentQuote, { backgroundColor: colors.primaryLight }]}>
            <View style={styles.currentQuoteHeader}>
              <MaterialIcons name="volume-up" size={16} color={colors.primary} />
              <Text style={[styles.currentQuoteSourceInline, { color: colors.primary }]}>
                {currentQuote.source}
              </Text>
            </View>
            <Text style={[styles.currentQuoteText, { color: colors.text }]}>
              "{currentQuote.content}"
            </Text>
          </View>
        )}
      </Card>
      
      {/* Quote Frequency - Important setting */}
      <Card style={styles.frequencyCard}>
        <View style={styles.frequencyHeader}>
          <MaterialIcons name="timer" size={18} color={colors.primary} />
          <Text style={[styles.frequencyTitle, { color: colors.text }]}>
            Quote Frequency
          </Text>
        </View>
        <View style={styles.frequencyRow}>
          <View style={[styles.frequencyInput, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <TextInput
              style={[styles.frequencyText, { color: colors.text }]}
              value={localFrequency}
              onChangeText={handleFrequencyChange}
              onBlur={handleFrequencyBlur}
              keyboardType="number-pad"
              selectTextOnFocus
            />
          </View>
          <View style={styles.unitToggle}>
            {(['seconds', 'minutes', 'hours'] as FrequencyUnit[]).map(unit => (
              <TouchableOpacity
                key={unit}
                style={[
                  styles.unitButton,
                  { borderColor: colors.border },
                  settings?.frequencyUnit === unit && {
                    backgroundColor: colors.primary,
                    borderColor: colors.primary,
                  },
                ]}
                onPress={() => handleUnitChange(unit)}
              >
                <Text
                  style={[
                    styles.unitButtonText,
                    {
                      color:
                        settings?.frequencyUnit === unit
                          ? '#FFFFFF'
                          : colors.textSecondary,
                    },
                  ]}
                >
                  {unit === 'seconds' ? 'Sec' : unit === 'minutes' ? 'Min' : 'Hr'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        <Text style={[styles.frequencyPreview, { color: colors.textSecondary }]}>
          A quote plays every {localFrequency || '0'} {settings?.frequencyUnit || 'seconds'}
        </Text>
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
      
      {/* Quick Actions Row */}
      <View style={styles.quickActionsRow}>
        {/* Randomness Info */}
        <Card style={styles.quickActionCard}>
          <View style={styles.quickActionHeader}>
            <MaterialIcons name="tune" size={16} color={colors.primary} />
            <Text style={[styles.quickActionTitle, { color: colors.text }]}>
              Randomness
            </Text>
          </View>
          <Text style={[styles.quickActionDesc, { color: colors.textSecondary }]} numberOfLines={2}>
            {settings ? getProbabilityDescription(settings.probabilityBalance).split('.')[0] : '...'}
          </Text>
          <TouchableOpacity onPress={() => router.push('/settings')}>
            <Text style={[styles.quickActionLink, { color: colors.primary }]}>
              Adjust →
            </Text>
          </TouchableOpacity>
        </Card>
        
        {/* Test Sound */}
        <Card style={styles.quickActionCard}>
          <View style={styles.quickActionHeader}>
            <MaterialIcons name="volume-up" size={16} color={colors.primary} />
            <Text style={[styles.quickActionTitle, { color: colors.text }]}>
              Audio Test
            </Text>
          </View>
          <Text style={[styles.quickActionDesc, { color: colors.textSecondary }]} numberOfLines={2}>
            Test device sound
          </Text>
          <TouchableOpacity onPress={handleTestSound}>
            <Text style={[styles.quickActionLink, { color: colors.primary }]}>
              Play Test →
            </Text>
          </TouchableOpacity>
        </Card>
      </View>
      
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
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  title: {
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.bold,
  },
  statusCard: {
    paddingVertical: Spacing.md,
    marginBottom: Spacing.md,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusLeft: {
    flex: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.full,
    alignSelf: 'flex-start',
    marginBottom: Spacing.sm,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: Spacing.xs,
  },
  statusText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
  },
  timeContainer: {
    marginTop: Spacing.xs,
  },
  timeLabel: {
    fontSize: FontSizes.xs,
  },
  timeValue: {
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.bold,
    fontVariant: ['tabular-nums'],
  },
  currentQuote: {
    width: '100%',
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.md,
  },
  currentQuoteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  currentQuoteSourceInline: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
    marginLeft: Spacing.xs,
  },
  currentQuoteText: {
    fontSize: FontSizes.sm,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  playButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noPlaylistText: {
    fontSize: FontSizes.xs,
    marginTop: Spacing.sm,
    textAlign: 'center',
  },
  frequencyCard: {
    marginBottom: Spacing.md,
    padding: Spacing.md,
  },
  frequencyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  frequencyTitle: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    marginLeft: Spacing.xs,
  },
  frequencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  frequencyInput: {
    width: 60,
    height: 40,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  frequencyText: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
    textAlign: 'center',
  },
  unitToggle: {
    flexDirection: 'row',
    marginLeft: Spacing.sm,
    flex: 1,
    gap: Spacing.xs,
  },
  unitButton: {
    flex: 1,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  unitButtonText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
  },
  frequencyPreview: {
    fontSize: FontSizes.xs,
    marginTop: Spacing.sm,
    fontStyle: 'italic',
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  quickActionCard: {
    flex: 1,
    padding: Spacing.sm,
  },
  quickActionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  quickActionTitle: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    marginLeft: Spacing.xs,
  },
  quickActionDesc: {
    fontSize: FontSizes.xs,
    lineHeight: 16,
    marginBottom: Spacing.xs,
  },
  quickActionLink: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
  },
  infoCard: {
    marginBottom: Spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: Spacing.sm,
  },
  infoItem: {
    flex: 1,
  },
  infoLabel: {
    fontSize: FontSizes.xs,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
  },
  viewPlaylistButton: {
    marginTop: Spacing.xs,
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
