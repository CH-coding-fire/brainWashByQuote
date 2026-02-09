/**
 * Home Screen (Screen A)
 * Shows playback state, cumulative time, test sound, and randomness info
 */

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/ui/LoadingState';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { BorderRadius, Colors, FontSizes, FontWeights, Shadows, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { usePlaybackEngine } from '@/hooks/usePlaybackEngine';
import { useQuotes, useSettings, useTags } from '@/hooks/useQuotes';
import { useUpdateSettings } from '@/hooks/useSettings';
import { playTestSound } from '@/services/audioService';
import { useAppStore } from '@/store/useAppStore';
import { Settings } from '@/types';
import { formatDuration } from '@/utils/helpers';
import { getProbabilityDescription } from '@/utils/probability';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  Keyboard,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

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
  
  // Quote display countdown
  const [quoteDisplayRemaining, setQuoteDisplayRemaining] = useState(0);
  const [displayedQuoteId, setDisplayedQuoteId] = useState<string | null>(null);
  const countdownProgress = useRef(new Animated.Value(1)).current;
  const quoteDisplayDuration = settings?.quoteDisplayDuration ?? 30;
  
  // Track when currentQuoteId changes to start countdown
  useEffect(() => {
    if (currentQuoteId && currentQuoteId !== displayedQuoteId && isRunning) {
      // New quote started playing
      setDisplayedQuoteId(currentQuoteId);
      setQuoteDisplayRemaining(quoteDisplayDuration);
      
      // Animate progress bar
      countdownProgress.setValue(1);
      Animated.timing(countdownProgress, {
        toValue: 0,
        duration: quoteDisplayDuration * 1000,
        useNativeDriver: false,
      }).start();
    }
  }, [currentQuoteId, displayedQuoteId, quoteDisplayDuration, countdownProgress, isRunning]);
  
  // Clear displayed quote when playback stops
  useEffect(() => {
    if (!isRunning) {
      setDisplayedQuoteId(null);
      setQuoteDisplayRemaining(0);
    }
  }, [isRunning]);
  
  // Countdown timer - only run when playback is running
  useEffect(() => {
    if (!isRunning) return;

    
    if (quoteDisplayRemaining > 0) {
      const timer = setTimeout(() => {
        setQuoteDisplayRemaining(prev => prev - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (quoteDisplayRemaining === 0 && displayedQuoteId) {
      // Time's up, hide the quote
      setDisplayedQuoteId(null);
    }
  }, [quoteDisplayRemaining, displayedQuoteId, isRunning]);
  
  // Get the quote to display (only if countdown hasn't expired)
  const visibleQuote = displayedQuoteId
    ? quotes.find(q => q.id === displayedQuoteId)
    : null;
  
  // Track next quote countdown
  const [nextQuoteIn, setNextQuoteIn] = useState<number | null>(null);
  const lastQuoteTimeRef = useRef<number | null>(null);
  
  // Calculate frequency in milliseconds
  const getFrequencyMs = () => {
    if (!settings) return 10000;
    const { frequencyValue, frequencyUnit } = settings;
    const multipliers = { seconds: 1000, minutes: 60000, hours: 3600000 };
    return frequencyValue * multipliers[frequencyUnit];
  };
  
  // Track when a quote starts playing
  useEffect(() => {
    if (currentQuoteId) {
      lastQuoteTimeRef.current = Date.now();
    }
  }, [currentQuoteId]);
  
  // Update countdown to next quote every second
  useEffect(() => {
    if (!isRunning) {
      setNextQuoteIn(null);
      return;
    }
    
    const updateCountdown = () => {
      if (lastQuoteTimeRef.current) {
        const elapsed = Date.now() - lastQuoteTimeRef.current;
        const frequencyMs = getFrequencyMs();
        const remaining = Math.max(0, Math.ceil((frequencyMs - elapsed) / 1000));
        setNextQuoteIn(remaining);
      } else {
        setNextQuoteIn(0); // First quote plays immediately
      }
    };
    
    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [isRunning, settings]);
  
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

  const handleFrequencyConfirm = () => {
    handleFrequencyBlur();
    Keyboard.dismiss();
  };

  const isFrequencyUnsaved = settings
    ? localFrequency !== String(settings.frequencyValue)
    : false;
  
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
  
  // Get current quote details (for playlist highlighting)
  const currentQuote = currentQuoteId
    ? quotes.find(q => q.id === currentQuoteId)
    : null;
  
  // Get playlist quotes
  // #region agent log
  React.useEffect(()=>{fetch('http://127.0.0.1:7242/ingest/d25782b7-ab8c-4efb-a36c-c1081c41d296',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'index.tsx:154',message:'filtering playlist quotes',data:{allQuotesCount:quotes.length,allQuoteIds:quotes.map(q=>q.id),playlistIds:currentPlaylistQuoteIds,quotesAudioTypes:quotes.map(q=>({id:q.id,audioType:q.audioType,hasRecPath:!!q.recordingPath}))},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'D'})}).catch(()=>{});},[quotes,currentPlaylistQuoteIds]);
  // #endregion
  const playlistQuotes = quotes.filter(q => currentPlaylistQuoteIds.includes(q.id));
  // #region agent log
  React.useEffect(()=>{fetch('http://127.0.0.1:7242/ingest/d25782b7-ab8c-4efb-a36c-c1081c41d296',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'index.tsx:158',message:'playlist quotes filtered',data:{playlistQuotesCount:playlistQuotes.length,playlistQuoteIds:playlistQuotes.map(q=>q.id)},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'D'})}).catch(()=>{});},[playlistQuotes]);
  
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
          Brainwashed By Quote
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
            
            {/* Next quote countdown */}
            {isRunning && nextQuoteIn !== null && (
              <View style={[styles.nextQuoteIndicator, { backgroundColor: colors.primaryLight }]}>
                <MaterialIcons name="schedule" size={14} color={colors.primary} />
                <Text style={[styles.nextQuoteText, { color: colors.primary }]}>
                  Next in {nextQuoteIn}s
                </Text>
              </View>
            )}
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
        
        {/* Current Quote - Show full quote with countdown */}
        {visibleQuote && (
          <View style={[styles.currentQuote, { backgroundColor: colors.primaryLight }]}>
            <View style={styles.currentQuoteHeader}>
              <MaterialIcons name="volume-up" size={16} color={colors.primary} />
              <Text style={[styles.currentQuoteSourceInline, { color: colors.primary }]}>
                {visibleQuote.source}
              </Text>
              {/* Show countdown badge only in debug mode */}
              {settings?.debugMode && (
                <View style={styles.countdownBadge}>
                  <Text style={[styles.countdownText, { color: colors.textSecondary }]}>
                    {quoteDisplayRemaining}s
                  </Text>
                </View>
              )}
            </View>
            <Text style={[styles.currentQuoteText, { color: colors.text }]}>
              "{visibleQuote.content}"
            </Text>
            {/* Countdown progress bar - only show in debug mode */}
            {settings?.debugMode && (
              <View style={[styles.countdownBarContainer, { backgroundColor: colors.border }]}>
                <Animated.View
                  style={[
                    styles.countdownBar,
                    {
                      backgroundColor: colors.primary,
                      width: countdownProgress.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0%', '100%'],
                      }),
                    },
                  ]}
                />
              </View>
            )}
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
        <View style={styles.frequencyFooter}>
          <Text style={[styles.frequencyPreview, { color: colors.textSecondary }]}>
            A quote plays every {localFrequency || '0'} {settings?.frequencyUnit || 'seconds'}
          </Text>
          {isFrequencyUnsaved ? (
            <TouchableOpacity
              style={[styles.frequencySaveButton, { backgroundColor: colors.primary }]}
              onPress={handleFrequencyConfirm}
            >
              <MaterialIcons name="check" size={14} color="#FFFFFF" />
              <Text style={styles.frequencySaveText}>Done</Text>
            </TouchableOpacity>
          ) : (
            <View style={[styles.frequencySavedBadge, { backgroundColor: colors.successLight }]}>
              <MaterialIcons name="check-circle" size={12} color={colors.success} />
              <Text style={[styles.frequencySavedText, { color: colors.success }]}>Saved</Text>
            </View>
          )}
        </View>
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
      
      {/* About Section */}
      <Card style={styles.aboutCard}>
        <View style={styles.aboutHeader}>
          <View style={[styles.aboutIconContainer, { backgroundColor: colors.primaryLight }]}>
            <MaterialIcons name="auto-awesome" size={24} color={colors.primary} />
          </View>
          <Text style={[styles.aboutTitle, { color: colors.text }]}>
            What is Brainwashed By Quote?
          </Text>
        </View>
        
        <Text style={[styles.aboutText, { color: colors.textSecondary }]}>
          Transform idle moments into growth opportunities. This app delivers your chosen quotes at random intervals throughout your day—perfect for:
        </Text>
        
        <View style={styles.aboutFeatures}>
          <View style={styles.aboutFeatureItem}>
            <View style={[styles.aboutFeatureIcon, { backgroundColor: colors.secondaryLight }]}>
              <MaterialIcons name="lightbulb" size={18} color={colors.secondary} />
            </View>
            <View style={styles.aboutFeatureContent}>
              <Text style={[styles.aboutFeatureTitle, { color: colors.text }]}>
                Daily Inspiration
              </Text>
              <Text style={[styles.aboutFeatureDesc, { color: colors.textSecondary }]}>
                Let wisdom from great thinkers guide your mindset and motivation
              </Text>
            </View>
          </View>
          
          <View style={styles.aboutFeatureItem}>
            <View style={[styles.aboutFeatureIcon, { backgroundColor: colors.successLight }]}>
              <MaterialIcons name="school" size={18} color={colors.success} />
            </View>
            <View style={styles.aboutFeatureContent}>
              <Text style={[styles.aboutFeatureTitle, { color: colors.text }]}>
                Study & Memorization
              </Text>
              <Text style={[styles.aboutFeatureDesc, { color: colors.textSecondary }]}>
                Quiz yourself on flashcards, vocabulary, or key concepts through spaced repetition
              </Text>
            </View>
          </View>
          
          <View style={styles.aboutFeatureItem}>
            <View style={[styles.aboutFeatureIcon, { backgroundColor: colors.warningLight }]}>
              <MaterialIcons name="self-improvement" size={18} color={colors.warning} />
            </View>
            <View style={styles.aboutFeatureContent}>
              <Text style={[styles.aboutFeatureTitle, { color: colors.text }]}>
                Personal Affirmations
              </Text>
              <Text style={[styles.aboutFeatureDesc, { color: colors.textSecondary }]}>
                Reinforce positive beliefs and build healthier thought patterns
              </Text>
            </View>
          </View>
        </View>
        
        <View style={[styles.aboutFooter, { borderTopColor: colors.border }]}>
          <MaterialIcons name="format-quote" size={16} color={colors.textTertiary} />
          <Text style={[styles.aboutFooterText, { color: colors.textTertiary }]}>
            "What we repeatedly hear, we eventually believe"
          </Text>
        </View>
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
  nextQuoteIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.sm,
    alignSelf: 'flex-start',
  },
  nextQuoteText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
    marginLeft: Spacing.xs,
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
  countdownBadge: {
    marginLeft: 'auto',
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
  },
  countdownText: {
    fontSize: FontSizes.xs,
    fontVariant: ['tabular-nums'],
  },
  countdownBarContainer: {
    height: 3,
    borderRadius: 2,
    marginTop: Spacing.sm,
    overflow: 'hidden',
  },
  countdownBar: {
    height: '100%',
    borderRadius: 2,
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
  frequencyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
  },
  frequencyPreview: {
    fontSize: FontSizes.xs,
    fontStyle: 'italic',
    flex: 1,
  },
  frequencySaveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    gap: 4,
  },
  frequencySaveText: {
    color: '#FFFFFF',
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
  },
  frequencySavedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    gap: 4,
  },
  frequencySavedText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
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
  aboutCard: {
    marginBottom: Spacing.xl,
    padding: Spacing.lg,
  },
  aboutHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  aboutIconContainer: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  aboutTitle: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
    flex: 1,
  },
  aboutText: {
    fontSize: FontSizes.sm,
    lineHeight: 22,
    marginBottom: Spacing.lg,
  },
  aboutFeatures: {
    gap: Spacing.md,
  },
  aboutFeatureItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  aboutFeatureIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  aboutFeatureContent: {
    flex: 1,
  },
  aboutFeatureTitle: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    marginBottom: 2,
  },
  aboutFeatureDesc: {
    fontSize: FontSizes.xs,
    lineHeight: 18,
  },
  aboutFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
  },
  aboutFooterText: {
    fontSize: FontSizes.xs,
    fontStyle: 'italic',
    marginLeft: Spacing.xs,
    flex: 1,
  },
});
