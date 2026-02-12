/**
 * Home Screen (Screen A)
 * Shows playback state, cumulative time, test sound, and randomness info
 */

import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/ui/LoadingState';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { BorderRadius, FontSizes, FontWeights, Shadows, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/useColors';
import { usePlaybackEngine } from '@/hooks/usePlaybackEngine';
import { useQuotes, useSettings, useTags } from '@/hooks/useQuotes';
import { useTranslation } from '@/hooks/useTranslation';
import { playTestSound } from '@/services/audioService';
import { useAppStore } from '@/store/useAppStore';
import { formatDuration } from '@/utils/helpers';
import { getProbabilityDescriptionKey } from '@/utils/probability';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
    Animated,
    FlatList,
    Linking,
    Modal,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

export default function HomeScreen() {
  const colors = useColors();
  const { t } = useTranslation();
  
  const { data: quotes = [], isLoading, isError, refetch } = useQuotes();
  const { data: tags = [] } = useTags();
  const { data: settings } = useSettings();
  
  const {
    playbackStatus,
    cumulativeTimeMs,
    currentQuoteId,
    currentPlaylistQuoteIds,
    sessionStartTime,
    isAudioPlaying,
  } = useAppStore();
  
  const setSettingsScrollTarget = useAppStore((state) => state.setSettingsScrollTarget);
  
  const { isRunning, canStart, playlistQuoteCount, toggle } = usePlaybackEngine();
  
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [displayTime, setDisplayTime] = useState(cumulativeTimeMs);
  
  // Quote display countdown
  const [quoteDisplayRemaining, setQuoteDisplayRemaining] = useState(0);
  const [displayedQuoteId, setDisplayedQuoteId] = useState<string | null>(null);
  const countdownProgress = useRef(new Animated.Value(1)).current;
  const quoteDisplayDuration = settings?.quoteDisplayDuration ?? 30;
  
  // Speaker icon animation (pulses when audio is playing)
  const speakerPulse = useRef(new Animated.Value(1)).current;
  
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
  
  // Animate speaker icon when audio is actively playing
  useEffect(() => {
    if (isAudioPlaying) {
      // Start pulsing animation
      const pulseAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(speakerPulse, {
            toValue: 1.3,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(speakerPulse, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
        ])
      );
      pulseAnimation.start();
      return () => {
        pulseAnimation.stop();
        speakerPulse.setValue(1);
      };
    } else {
      // Reset to normal size when audio stops
      speakerPulse.setValue(1);
    }
  }, [isAudioPlaying, speakerPulse]);
  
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
  
  // Get frequency display text
  const frequencyDisplayText = settings
    ? `${settings.frequencyValue} ${settings.frequencyUnit === 'seconds' ? t('home.unitSec') : settings.frequencyUnit === 'minutes' ? t('home.unitMin') : t('home.unitHr')}`
    : '...';
  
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
  const playlistQuotes = quotes.filter(q => currentPlaylistQuoteIds.includes(q.id));
  
  const handleTestSound = async () => {
    try {
      await playTestSound();
    } catch (error) {
      console.error('Error playing test sound:', error);
    }
  };
  
  const setShowLibraryTooltip = useAppStore((state) => state.setShowLibraryTooltip);
  
  const handleTogglePlayback = () => {
    if (!canStart && !isRunning) {
      setShowLibraryTooltip(true);
      return;
    }
    toggle();
  };
  
  if (isLoading) {
    return (
      <ScreenContainer>
        <LoadingState message={t('home.loading')} />
      </ScreenContainer>
    );
  }
  
  if (isError) {
    return (
      <ScreenContainer>
        <ErrorState
          title={t('home.errorTitle')}
          message={t('home.errorMessage')}
          onRetry={refetch}
        />
      </ScreenContainer>
    );
  }
  
  return (
    <ScreenContainer scrollable>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>
          {t('home.title')}
        </Text>
      </View>
      
      {/* Status Card */}
      <Card style={styles.statusCard}>
        {/* Prominent Play/Stop Button - Centered */}
        <View style={styles.playButtonContainer}>
          {/* Total time + next quote countdown - only visible when playing */}
          {isRunning && (
            <View style={styles.runningInfoRow}>
              <Text style={[styles.timeLabel, { color: colors.textSecondary }]}>
                {t('home.totalTime')}
              </Text>
              <View style={styles.timeRow}>
                <Text style={[styles.timeValue, { color: colors.text }]}>
                  {formatDuration(displayTime)}
                </Text>
                {nextQuoteIn !== null && (
                  <View style={[styles.nextQuoteIndicator, { backgroundColor: colors.primaryLight }, Shadows.sm]}>
                    <MaterialIcons name="schedule" size={18} color={colors.primary} />
                    <Text style={[styles.nextQuoteText, { color: colors.primary }]}>
                      {t('home.nextIn', { n: nextQuoteIn })}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          )}
          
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
            accessibilityLabel={isRunning ? t('home.stopPlayback') : t('home.startPlayback')}
            accessibilityRole="button"
          >
            <MaterialIcons
              name={isRunning ? 'stop' : 'play-arrow'}
              size={36}
              color="#FFFFFF"
            />
            <Text style={styles.playButtonText}>
              {isRunning ? t('home.stopPlayback') : t('home.startPlayback')}
            </Text>
          </TouchableOpacity>
          
          {/* CTA hint below button */}
          {!canStart && !isRunning && (
            <Text style={[styles.playButtonLabel, { color: colors.textSecondary }]}>
              {t('home.selectQuotes')}
            </Text>
          )}
          {canStart && !isRunning && (
            <Text style={[styles.playButtonLabel, { color: colors.primary }]}>
              {t('home.startPlaylistCTA')}
            </Text>
          )}
          
        </View>
        
        {/* Current Quote - Show full quote with countdown */}
        {visibleQuote && (
          <View style={[styles.currentQuote, { backgroundColor: colors.primaryLight }]}>
            <View style={styles.currentQuoteHeader}>
              <Animated.View style={{ transform: [{ scale: speakerPulse }] }}>
                <MaterialIcons name="volume-up" size={16} color={colors.primary} />
              </Animated.View>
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
        
        {/* Compact summary rows */}
        <View style={[styles.summarySection, { borderTopColor: colors.border }]}>
          {/* Audio Test */}
          <View style={styles.summaryRow}>
            <MaterialIcons name="volume-up" size={16} color={colors.textSecondary} />
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
              {t('home.audioTest')}
            </Text>
            <TouchableOpacity
              onPress={handleTestSound}
              style={[styles.summaryActionButton, { backgroundColor: colors.primaryLight }]}
            >
              <Text style={[styles.summaryActionText, { color: colors.primary }]}>
                {t('home.playTest')}
              </Text>
            </TouchableOpacity>
          </View>
          
          {/* Playlist info */}
          <View style={styles.summaryRow}>
            <MaterialIcons name="playlist-play" size={16} color={colors.textSecondary} />
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
              {t('home.inPlaylist')}: {t('home.nQuotes', { n: playlistQuoteCount })}
            </Text>
            {playlistQuoteCount > 0 && (
              <TouchableOpacity
                onPress={() => setShowPlaylistModal(true)}
                style={[styles.summaryActionButton, { backgroundColor: colors.primaryLight }]}
              >
                <Text style={[styles.summaryActionText, { color: colors.primary }]}>
                  {t('home.viewPlaylist')}
                </Text>
              </TouchableOpacity>
            )}
          </View>
          
          {/* Frequency */}
          <View style={styles.summaryRow}>
            <MaterialIcons name="timer" size={16} color={colors.textSecondary} />
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
              {t('home.quoteFrequency')}: {frequencyDisplayText}
            </Text>
            <TouchableOpacity
              onPress={() => {
                setSettingsScrollTarget('frequency');
                router.push('/settings');
              }}
              style={[styles.summaryActionButton, { backgroundColor: colors.primaryLight }]}
            >
              <Text style={[styles.summaryActionText, { color: colors.primary }]}>
                {t('home.edit')}
              </Text>
            </TouchableOpacity>
          </View>
          
          {/* Randomness */}
          <View style={styles.summaryRow}>
            <MaterialIcons name="tune" size={16} color={colors.textSecondary} />
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]} numberOfLines={1}>
              {t('home.randomness')}: {settings ? t(getProbabilityDescriptionKey(settings.probabilityBalance)).split('.')[0] : '...'}
            </Text>
            <TouchableOpacity
              onPress={() => {
                setSettingsScrollTarget('randomness');
                router.push('/settings');
              }}
              style={[styles.summaryActionButton, { backgroundColor: colors.primaryLight }]}
            >
              <Text style={[styles.summaryActionText, { color: colors.primary }]}>
                {t('home.edit')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Card>
      
      {/* About Section */}
      <Card style={styles.aboutCard}>
        <View style={styles.aboutHeader}>
          <View style={[styles.aboutIconContainer, { backgroundColor: colors.primaryLight }]}>
            <MaterialIcons name="auto-awesome" size={24} color={colors.primary} />
          </View>
          <Text style={[styles.aboutTitle, { color: colors.text }]}>
            {t('home.aboutTitle')}
          </Text>
        </View>
        
        <Text style={[styles.aboutText, { color: colors.textSecondary }]}>
          {t('home.aboutDesc')}
        </Text>
        
        <View style={styles.aboutFeatures}>
          <View style={styles.aboutFeatureItem}>
            <View style={[styles.aboutFeatureIcon, { backgroundColor: colors.secondaryLight }]}>
              <MaterialIcons name="lightbulb" size={18} color={colors.secondary} />
            </View>
            <View style={styles.aboutFeatureContent}>
              <Text style={[styles.aboutFeatureTitle, { color: colors.text }]}>
                {t('home.featureInspiration')}
              </Text>
              <Text style={[styles.aboutFeatureDesc, { color: colors.textSecondary }]}>
                {t('home.featureInspirationDesc')}
              </Text>
            </View>
          </View>
          
          <View style={styles.aboutFeatureItem}>
            <View style={[styles.aboutFeatureIcon, { backgroundColor: colors.successLight }]}>
              <MaterialIcons name="school" size={18} color={colors.success} />
            </View>
            <View style={styles.aboutFeatureContent}>
              <Text style={[styles.aboutFeatureTitle, { color: colors.text }]}>
                {t('home.featureStudy')}
              </Text>
              <Text style={[styles.aboutFeatureDesc, { color: colors.textSecondary }]}>
                {t('home.featureStudyDesc')}
              </Text>
            </View>
          </View>
          
          <View style={styles.aboutFeatureItem}>
            <View style={[styles.aboutFeatureIcon, { backgroundColor: colors.warningLight }]}>
              <MaterialIcons name="self-improvement" size={18} color={colors.warning} />
            </View>
            <View style={styles.aboutFeatureContent}>
              <Text style={[styles.aboutFeatureTitle, { color: colors.text }]}>
                {t('home.featureAffirmation')}
              </Text>
              <Text style={[styles.aboutFeatureDesc, { color: colors.textSecondary }]}>
                {t('home.featureAffirmationDesc')}
              </Text>
            </View>
          </View>
        </View>
        
        <View style={[styles.aboutFooter, { borderTopColor: colors.border }]}>
          <MaterialIcons name="format-quote" size={16} color={colors.textTertiary} />
          <Text style={[styles.aboutFooterText, { color: colors.textTertiary }]}>
            {t('home.aboutQuote')}
          </Text>
        </View>
      </Card>
      
      {/* Tutorial Videos Section */}
      <Card style={styles.aboutCard}>
        <View style={styles.aboutHeader}>
          <View style={[styles.aboutIconContainer, { backgroundColor: colors.primaryLight }]}>
            <MaterialIcons name="ondemand-video" size={24} color={colors.primary} />
          </View>
          <Text style={[styles.aboutTitle, { color: colors.text }]}>
            {t('home.tutorialTitle')}
          </Text>
        </View>

        {/* Beginner Video */}
        <TouchableOpacity
          style={[styles.tutorialVideoItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => Linking.openURL('https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=RDdQw4w9WgXcQ&start_radio=1')}
          activeOpacity={0.7}
        >
          <View style={[styles.tutorialVideoIcon, { backgroundColor: colors.successLight }]}>
            <MaterialIcons name="play-circle-outline" size={28} color={colors.success} />
          </View>
          <View style={styles.tutorialVideoContent}>
            <Text style={[styles.tutorialVideoTitle, { color: colors.text }]}>
              {t('home.tutorialBeginnerTitle')}
            </Text>
            <Text style={[styles.tutorialVideoDesc, { color: colors.textSecondary }]}>
              {t('home.tutorialBeginnerDesc')}
            </Text>
          </View>
          <MaterialIcons name="open-in-new" size={18} color={colors.textSecondary} />
        </TouchableOpacity>

        {/* Advanced Video */}
        <TouchableOpacity
          style={[styles.tutorialVideoItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => Linking.openURL('https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=RDdQw4w9WgXcQ&start_radio=1')}
          activeOpacity={0.7}
        >
          <View style={[styles.tutorialVideoIcon, { backgroundColor: colors.warningLight }]}>
            <MaterialIcons name="star-outline" size={28} color={colors.warning} />
          </View>
          <View style={styles.tutorialVideoContent}>
            <Text style={[styles.tutorialVideoTitle, { color: colors.text }]}>
              {t('home.tutorialAdvancedTitle')}
            </Text>
            <Text style={[styles.tutorialVideoDesc, { color: colors.textSecondary }]}>
              {t('home.tutorialAdvancedDesc')}
            </Text>
          </View>
          <MaterialIcons name="open-in-new" size={18} color={colors.textSecondary} />
        </TouchableOpacity>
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
              {t('home.currentPlaylist')}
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
              title={t('home.noQuotesInPlaylist')}
              message={t('home.goToPlaylistMsg')}
              actionLabel={t('home.goToPlaylist')}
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
    paddingVertical: Spacing.lg,
    marginBottom: Spacing.md,
  },
  runningInfoRow: {
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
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
  },
  nextQuoteText: {
    fontSize: FontSizes.sm,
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
  playButtonContainer: {
    alignItems: 'center',
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xxl,
    borderRadius: BorderRadius.xl,
    gap: Spacing.sm,
  },
  playButtonText: {
    color: '#FFFFFF',
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.bold,
  },
  playButtonLabel: {
    fontSize: FontSizes.sm,
    marginTop: Spacing.md,
    textAlign: 'center',
  },
  summarySection: {
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    gap: Spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  summaryLabel: {
    fontSize: FontSizes.xs,
    flex: 1,
  },
  summaryActionButton: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  summaryActionText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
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
  tutorialVideoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginTop: Spacing.sm,
  },
  tutorialVideoIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  tutorialVideoContent: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  tutorialVideoTitle: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    marginBottom: 2,
  },
  tutorialVideoDesc: {
    fontSize: FontSizes.xs,
    lineHeight: 18,
  },
});
