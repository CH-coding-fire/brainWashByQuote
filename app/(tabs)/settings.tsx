/**
 * Settings Screen (Screen C)
 * Configure frequency, probability, dark mode, and export
 */

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/ui/LoadingState';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Slider } from '@/components/ui/Slider';
import { BorderRadius, FontSizes, FontWeights, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/useColors';
import { useAppData, useSettings } from '@/hooks/useQuotes';
import { useUpdateSettings } from '@/hooks/useSettings';
import { useTranslation } from '@/hooks/useTranslation';
import { exportData, formatBytes, getExportSize, importData } from '@/services/exportService';
import { useAppStore } from '@/store/useAppStore';
import { Settings, SUPPORTED_LANGUAGES } from '@/types';
import { getProbabilityDescriptionKey } from '@/utils/probability';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Keyboard,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

type FrequencyUnit = Settings['frequencyUnit'];

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  
  const { data: settings, isLoading, isError, refetch } = useSettings();
  const { data: appData } = useAppData();
  const updateSettingsMutation = useUpdateSettings();
  
  const { t } = useTranslation();
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [exportSize, setExportSize] = useState<string | null>(null);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  
  // ScrollView ref for programmatic scrolling
  const scrollViewRef = useRef<ScrollView>(null);
  
  // Section Y offsets for scroll-to
  const sectionOffsets = useRef<Record<string, number>>({});
  
  // Blink animation
  const blinkOpacity = useRef(new Animated.Value(1)).current;
  const [highlightedSection, setHighlightedSection] = useState<string | null>(null);
  
  // Read and consume scroll target from store
  const settingsScrollTarget = useAppStore((state) => state.settingsScrollTarget);
  const setSettingsScrollTarget = useAppStore((state) => state.setSettingsScrollTarget);
  
  // Handle scroll-to + blink when target is set
  useEffect(() => {
    if (settingsScrollTarget && !isLoading) {
      const target = settingsScrollTarget;
      // Clear it immediately so it doesn't re-trigger
      setSettingsScrollTarget(null);
      
      // Wait a bit for layout to be measured
      setTimeout(() => {
        const yOffset = sectionOffsets.current[target];
        if (yOffset !== undefined && scrollViewRef.current) {
          scrollViewRef.current.scrollTo({ y: yOffset, animated: true });
        }
        
        // Start blink animation
        setHighlightedSection(target);
        blinkOpacity.setValue(1);
        
        const blinkAnimation = Animated.loop(
          Animated.sequence([
            Animated.timing(blinkOpacity, {
              toValue: 0.3,
              duration: 300,
              useNativeDriver: true,
            }),
            Animated.timing(blinkOpacity, {
              toValue: 1,
              duration: 300,
              useNativeDriver: true,
            }),
          ]),
          { iterations: 3 }
        );
        
        blinkAnimation.start(() => {
          blinkOpacity.setValue(1);
          setHighlightedSection(null);
        });
      }, 400);
    }
  }, [settingsScrollTarget, isLoading]);
  
  const handleSectionLayout = useCallback((sectionName: string, y: number) => {
    sectionOffsets.current[sectionName] = y;
  }, []);
  
  // Local state for display duration input to prevent jittering
  const [localDisplayDuration, setLocalDisplayDuration] = useState('30');
  
  // Local state for frequency
  const [localFrequency, setLocalFrequency] = useState('10');
  
  // Sync local state when settings load (initial load only)
  useEffect(() => {
    if (settings?.quoteDisplayDuration !== undefined) {
      setLocalDisplayDuration(String(settings.quoteDisplayDuration));
    }
  }, [settings?.quoteDisplayDuration]);
  
  // Sync frequency state when settings load
  useEffect(() => {
    if (settings?.frequencyValue !== undefined) {
      setLocalFrequency(String(settings.frequencyValue));
    }
  }, [settings?.frequencyValue]);
  
  // Load export size on mount
  useEffect(() => {
    getExportSize().then(size => setExportSize(formatBytes(size)));
  }, [appData]);
  
  const handleDisplayDurationChange = (value: string) => {
    const numericValue = value.replace(/[^0-9]/g, '');
    setLocalDisplayDuration(numericValue);
  };
  
  const handleDisplayDurationBlur = () => {
    const num = parseInt(localDisplayDuration, 10);
    if (!isNaN(num) && num >= 5) {
      updateSettingsMutation.mutate({ quoteDisplayDuration: num });
    } else {
      setLocalDisplayDuration(String(settings?.quoteDisplayDuration ?? 30));
    }
  };
  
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
  
  const handleReadSourceToggle = () => {
    updateSettingsMutation.mutate({ readSourceAfterQuote: !settings?.readSourceAfterQuote });
  };
  
  const handleDebugModeToggle = () => {
    updateSettingsMutation.mutate({ debugMode: !settings?.debugMode });
  };
  
  const handleResetOnboarding = () => {
    updateSettingsMutation.mutate({ onboardingCompleted: false });
    router.replace('/onboarding');
  };
  
  const handleLanguageChange = (languageCode: string) => {
    updateSettingsMutation.mutate({ language: languageCode });
    setShowLanguageModal(false);
  };
  
  const selectedLanguageObj = SUPPORTED_LANGUAGES.find(l => l.code === (settings?.language ?? 'en-US'));
  
  // Local state for slider to provide smooth visual feedback
  const [localProbability, setLocalProbability] = useState(settings?.probabilityBalance ?? 1);
  
  // Sync local state when settings load
  useEffect(() => {
    if (settings?.probabilityBalance !== undefined) {
      setLocalProbability(settings.probabilityBalance);
    }
  }, [settings?.probabilityBalance]);
  
  // Update local state during drag (no persistence yet)
  const handleProbabilityChange = (value: number) => {
    setLocalProbability(value);
  };
  
  // Persist to storage only when sliding completes
  const handleProbabilityComplete = (value: number) => {
    updateSettingsMutation.mutate({ probabilityBalance: value });
  };
  
  const setColorMode = useAppStore((state) => state.setColorMode);
  
  const handleColorModeChange = (mode: 'mentalHealth' | 'pink' | 'rainbow' | 'rainbowSteroids' | 'dark') => {
    // Update both the store (for immediate UI update) and settings (for persistence)
    setColorMode(mode);
    updateSettingsMutation.mutate({ colorMode: mode });
  };
  
  const handleExport = async () => {
    try {
      setIsExporting(true);
      await exportData();
    } catch (error) {
      Alert.alert(
        t('settings.exportFailed'),
        t('settings.exportFailedMsg')
      );
    } finally {
      setIsExporting(false);
    }
  };
  
  const handleImport = async () => {
    try {
      setIsImporting(true);
      const result = await importData();
      // Refetch app data to reflect imported content
      refetch();
      // Refresh export size
      getExportSize().then(size => setExportSize(formatBytes(size)));
      Alert.alert(
        t('settings.importSuccess'),
        t('settings.importSummary', {
          quotes: result.quotesAdded,
          tags: result.tagsAdded,
          playlists: result.playlistsAdded,
          skipped: result.quotesSkipped,
        })
      );
    } catch (error: any) {
      if (error?.message === 'CANCELLED') {
        // User cancelled the file picker - do nothing
        return;
      }
      Alert.alert(
        t('settings.importFailed'),
        error?.message?.includes('Invalid import file')
          ? t('settings.importInvalidFile')
          : t('settings.importFailedMsg')
      );
    } finally {
      setIsImporting(false);
    }
  };
  
  if (isLoading) {
    return (
      <ScreenContainer>
        <LoadingState message={t('settings.loading')} />
      </ScreenContainer>
    );
  }
  
  if (isError || !settings) {
    return (
      <ScreenContainer>
        <ErrorState onRetry={refetch} />
      </ScreenContainer>
    );
  }
  
  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      <ScrollView
        ref={scrollViewRef}
        style={[styles.scrollContainer, { backgroundColor: colors.background }]}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Spacing.xxl + insets.bottom }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
      <View style={styles.padded}>
      <Text style={[styles.title, { color: colors.text }]}>{t('settings.title')}</Text>
      
      {/* Language */}
      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <MaterialIcons name="language" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('settings.language')}
          </Text>
        </View>
        <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
          {t('settings.languageDesc')}
        </Text>
        
        <TouchableOpacity
          style={[styles.languageSelector, { backgroundColor: colors.background, borderColor: colors.border }]}
          onPress={() => setShowLanguageModal(true)}
          activeOpacity={0.7}
        >
          <Text style={styles.languageFlag}>{selectedLanguageObj?.flag}</Text>
          <View style={styles.languageSelectorContent}>
            <Text style={[styles.languageName, { color: colors.text }]}>
              {selectedLanguageObj?.name ?? 'English (US)'}
            </Text>
            <Text style={[styles.languageCode, { color: colors.textSecondary }]}>
              {settings?.language ?? 'en-US'}
            </Text>
          </View>
          <MaterialIcons name="chevron-right" size={24} color={colors.textSecondary} />
        </TouchableOpacity>
      </Card>
      
      {/* Quote Frequency */}
      <Animated.View
        onLayout={(e) => handleSectionLayout('frequency', e.nativeEvent.layout.y)}
        style={highlightedSection === 'frequency' ? { opacity: blinkOpacity } : undefined}
      >
      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <MaterialIcons name="timer" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('settings.quoteFrequency')}
          </Text>
        </View>
        <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
          {t('settings.quoteFrequencyDesc')}
        </Text>
        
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
                  {unit === 'seconds' ? t('home.unitSec') : unit === 'minutes' ? t('home.unitMin') : t('home.unitHr')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        <View style={styles.frequencyFooter}>
          <Text style={[styles.frequencyPreview, { color: colors.textSecondary }]}>
            {t('home.frequencyPreview', { n: localFrequency || '0', unit: settings?.frequencyUnit || 'seconds' })}
          </Text>
          {isFrequencyUnsaved ? (
            <TouchableOpacity
              style={[styles.frequencySaveButton, { backgroundColor: colors.primary }]}
              onPress={handleFrequencyConfirm}
            >
              <MaterialIcons name="check" size={14} color="#FFFFFF" />
              <Text style={styles.frequencySaveText}>{t('home.done')}</Text>
            </TouchableOpacity>
          ) : (
            <View style={[styles.frequencySavedBadge, { backgroundColor: colors.successLight }]}>
              <MaterialIcons name="check-circle" size={12} color={colors.success} />
              <Text style={[styles.frequencySavedText, { color: colors.success }]}>{t('home.saved')}</Text>
            </View>
          )}
        </View>
      </Card>
      </Animated.View>
      
      {/* Quote Read Source Aloud */}
      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <MaterialIcons name="record-voice-over" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('settings.audioOptions')}
          </Text>
        </View>
        
        <TouchableOpacity
          style={styles.settingRow}
          onPress={handleReadSourceToggle}
          activeOpacity={0.7}
        >
          <View style={styles.settingInfo}>
            <Text style={[styles.settingLabel, { color: colors.text }]}>
              {t('settings.readSourceAloud')}
            </Text>
            <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
              {t('settings.readSourceAloudDesc')}
            </Text>
          </View>
          <View
            style={[
              styles.toggleButton,
              {
                backgroundColor: settings.readSourceAfterQuote
                  ? colors.primary
                  : colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.toggleKnob,
                {
                  backgroundColor: colors.surface,
                  alignSelf: settings.readSourceAfterQuote ? 'flex-end' : 'flex-start',
                },
              ]}
            />
          </View>
        </TouchableOpacity>
      </Card>
      
      {/* Probability Distribution */}
      <Animated.View
        onLayout={(e) => handleSectionLayout('randomness', e.nativeEvent.layout.y)}
        style={highlightedSection === 'randomness' ? { opacity: blinkOpacity } : undefined}
      >
      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <MaterialIcons name="tune" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('settings.randomnessDistribution')}
          </Text>
        </View>
        <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
          {t('settings.adjustRandomness')}
        </Text>
        
        <Slider
          value={1 - localProbability}
          onValueChange={(v) => handleProbabilityChange(1 - v)}
          onSlidingComplete={(v) => handleProbabilityComplete(1 - v)}
          minimumValue={0}
          maximumValue={1}
          step={0.1}
          leftLabel={t('settings.quoteWeighted')}
          rightLabel={t('settings.sourceWeighted')}
        />
        
        <View style={[styles.probabilityInfo, { backgroundColor: colors.primaryLight }]}>
          <Text style={[styles.probabilityText, { color: colors.text }]}>
            {t(getProbabilityDescriptionKey(localProbability))}
          </Text>
        </View>
        
        <View style={styles.extremeInfo}>
          <View style={styles.extremeItem}>
            <Text style={[styles.extremeLabel, { color: colors.textSecondary }]}>
              {t('settings.extremeALabel')}
            </Text>
            <Text style={[styles.extremeDesc, { color: colors.textSecondary }]}>
              {t('settings.extremeADesc')}
            </Text>
          </View>
          <View style={styles.extremeItem}>
            <Text style={[styles.extremeLabel, { color: colors.textSecondary }]}>
              {t('settings.extremeBLabel')}
            </Text>
            <Text style={[styles.extremeDesc, { color: colors.textSecondary }]}>
              {t('settings.extremeBDesc')}
            </Text>
          </View>
        </View>
      </Card>
      </Animated.View>
      
      {/* Quote Display Duration */}
      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <MaterialIcons name="visibility" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('settings.quoteDisplayDuration')}
          </Text>
        </View>
        <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
          {t('settings.quoteDisplayDurationDesc')}
        </Text>
        
        <View style={styles.displayDurationRow}>
          <View style={[styles.frequencyInput, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <TextInput
              style={[styles.frequencyText, { color: colors.text }]}
              value={localDisplayDuration}
              onChangeText={handleDisplayDurationChange}
              onBlur={handleDisplayDurationBlur}
              keyboardType="number-pad"
              selectTextOnFocus
            />
          </View>
          <Text style={[styles.durationUnit, { color: colors.textSecondary }]}>
            {t('settings.seconds')}
          </Text>
        </View>
        
        <Text style={[styles.frequencyPreview, { color: colors.textSecondary }]}>
          {t('settings.displayDurationPreview', { n: localDisplayDuration || '0' })}
        </Text>
      </Card>
      
      {/* Appearance */}
      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <MaterialIcons name="palette" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('settings.appearance')}
          </Text>
        </View>
        <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
          {t('settings.chooseTheme')}
        </Text>
        
        <View style={styles.colorModeContainer}>
          {/* Mental Health Mode */}
          <TouchableOpacity
            style={[
              styles.colorModeCard,
              { 
                backgroundColor: colors.surface,
                borderColor: settings?.colorMode === 'mentalHealth' ? colors.primary : colors.border,
                borderWidth: settings?.colorMode === 'mentalHealth' ? 2 : 1,
              }
            ]}
            onPress={() => handleColorModeChange('mentalHealth')}
            activeOpacity={0.7}
          >
            <View style={[styles.colorModeIcon, { backgroundColor: '#E8F4F4' }]}>
              <Text style={styles.colorModeEmoji}>🧘</Text>
            </View>
            <Text style={[styles.colorModeLabel, { color: colors.text }]}>
              {t('settings.mentalHealth')}
            </Text>
            <Text style={[styles.colorModeDesc, { color: colors.textSecondary }]}>
              {t('settings.mentalHealthDesc')}
            </Text>
            {settings?.colorMode === 'mentalHealth' && (
              <View style={styles.colorModeCheck}>
                <MaterialIcons name="check-circle" size={20} color={colors.primary} />
              </View>
            )}
          </TouchableOpacity>
          
          {/* Pink Mode */}
          <TouchableOpacity
            style={[
              styles.colorModeCard,
              { 
                backgroundColor: colors.surface,
                borderColor: settings?.colorMode === 'pink' ? colors.primary : colors.border,
                borderWidth: settings?.colorMode === 'pink' ? 2 : 1,
              }
            ]}
            onPress={() => handleColorModeChange('pink')}
            activeOpacity={0.7}
          >
            <View style={[styles.colorModeIcon, { backgroundColor: '#FFF0F7' }]}>
              <Text style={styles.colorModeEmoji}>💖</Text>
            </View>
            <Text style={[styles.colorModeLabel, { color: colors.text }]}>
              {t('settings.pink')}
            </Text>
            <Text style={[styles.colorModeDesc, { color: colors.textSecondary }]}>
              {t('settings.pinkDesc')}
            </Text>
            {settings?.colorMode === 'pink' && (
              <View style={styles.colorModeCheck}>
                <MaterialIcons name="check-circle" size={20} color={colors.primary} />
              </View>
            )}
          </TouchableOpacity>
          
          {/* Rainbow Mode */}
          <TouchableOpacity
            style={[
              styles.colorModeCard,
              { 
                backgroundColor: colors.surface,
                borderColor: settings?.colorMode === 'rainbow' ? colors.primary : colors.border,
                borderWidth: settings?.colorMode === 'rainbow' ? 2 : 1,
              }
            ]}
            onPress={() => handleColorModeChange('rainbow')}
            activeOpacity={0.7}
          >
            <View style={[styles.colorModeIcon, { backgroundColor: '#FFF4E6' }]}>
              <Text style={styles.colorModeEmoji}>🌈</Text>
            </View>
            <Text style={[styles.colorModeLabel, { color: colors.text }]}>
              {t('settings.rainbow')}
            </Text>
            <Text style={[styles.colorModeDesc, { color: colors.textSecondary }]}>
              {t('settings.rainbowDesc')}
            </Text>
            {settings?.colorMode === 'rainbow' && (
              <View style={styles.colorModeCheck}>
                <MaterialIcons name="check-circle" size={20} color={colors.primary} />
              </View>
            )}
          </TouchableOpacity>
          
          {/* Rainbow on Steroids Mode */}
          <TouchableOpacity
            style={[
              styles.colorModeCard,
              { 
                backgroundColor: colors.surface,
                borderColor: settings?.colorMode === 'rainbowSteroids' ? colors.primary : colors.border,
                borderWidth: settings?.colorMode === 'rainbowSteroids' ? 2 : 1,
              }
            ]}
            onPress={() => handleColorModeChange('rainbowSteroids')}
            activeOpacity={0.7}
          >
            <View style={[styles.colorModeIcon, { backgroundColor: '#FFE0F0' }]}>
              <Text style={styles.colorModeEmoji}>🤯</Text>
            </View>
            <Text style={[styles.colorModeLabel, { color: colors.text }]}>
              {t('settings.psychedelic')}
            </Text>
            <Text style={[styles.colorModeDesc, { color: colors.textSecondary }]}>
              {t('settings.psychedelicDesc')}
            </Text>
            {settings?.colorMode === 'rainbowSteroids' && (
              <View style={styles.colorModeCheck}>
                <MaterialIcons name="check-circle" size={20} color={colors.primary} />
              </View>
            )}
          </TouchableOpacity>
          
          {/* Dark Mode */}
          <TouchableOpacity
            style={[
              styles.colorModeCard,
              { 
                backgroundColor: colors.surface,
                borderColor: settings?.colorMode === 'dark' ? colors.primary : colors.border,
                borderWidth: settings?.colorMode === 'dark' ? 2 : 1,
              }
            ]}
            onPress={() => handleColorModeChange('dark')}
            activeOpacity={0.7}
          >
            <View style={[styles.colorModeIcon, { backgroundColor: '#1E2D2D' }]}>
              <Text style={styles.colorModeEmoji}>🌙</Text>
            </View>
            <Text style={[styles.colorModeLabel, { color: colors.text }]}>
              {t('settings.dark')}
            </Text>
            <Text style={[styles.colorModeDesc, { color: colors.textSecondary }]}>
              {t('settings.darkDesc')}
            </Text>
            {settings?.colorMode === 'dark' && (
              <View style={styles.colorModeCheck}>
                <MaterialIcons name="check-circle" size={20} color={colors.primary} />
              </View>
            )}
          </TouchableOpacity>
        </View>
      </Card>
      
      {/* Export & Import Data */}
      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <MaterialIcons name="cloud-download" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('settings.exportData')}
          </Text>
        </View>
        <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
          {t('settings.exportDesc')}
        </Text>
        
        <View style={styles.exportInfo}>
          <View style={styles.exportStat}>
            <Text style={[styles.exportStatValue, { color: colors.text }]}>
              {appData?.quotes.length || 0}
            </Text>
            <Text style={[styles.exportStatLabel, { color: colors.textSecondary }]}>
              {t('common.quotes')}
            </Text>
          </View>
          <View style={styles.exportStat}>
            <Text style={[styles.exportStatValue, { color: colors.text }]}>
              {appData?.playlists.length || 0}
            </Text>
            <Text style={[styles.exportStatLabel, { color: colors.textSecondary }]}>
              {t('common.playlists')}
            </Text>
          </View>
          <View style={styles.exportStat}>
            <Text style={[styles.exportStatValue, { color: colors.text }]}>
              {exportSize || '...'}
            </Text>
            <Text style={[styles.exportStatLabel, { color: colors.textSecondary }]}>
              {t('settings.estSize')}
            </Text>
          </View>
        </View>
        
        <Button
          title={isExporting ? t('settings.exporting') : t('settings.exportAllData')}
          onPress={handleExport}
          variant="primary"
          fullWidth
          loading={isExporting}
          disabled={isExporting}
          icon={<MaterialIcons name="file-download" size={18} color="#FFFFFF" />}
        />
        
        <Text style={[styles.exportNote, { color: colors.textTertiary }]}>
          {t('settings.exportNote')}
        </Text>
        
        <View style={[styles.divider, { backgroundColor: colors.border, marginVertical: Spacing.lg }]} />
        
        <View style={styles.sectionHeader}>
          <MaterialIcons name="cloud-upload" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('settings.importData')}
          </Text>
        </View>
        <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
          {t('settings.importDesc')}
        </Text>
        
        <Button
          title={isImporting ? t('settings.importing') : t('settings.importAllData')}
          onPress={handleImport}
          variant="secondary"
          fullWidth
          loading={isImporting}
          disabled={isImporting || isExporting}
          icon={<MaterialIcons name="file-upload" size={18} color={colors.primary} />}
        />
      </Card>
      
      {/* Debug Mode */}
      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <MaterialIcons name="bug-report" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('settings.debugMode')}
          </Text>
        </View>
        
        <TouchableOpacity
          style={styles.settingRow}
          onPress={handleDebugModeToggle}
          activeOpacity={0.7}
        >
          <View style={styles.settingInfo}>
            <Text style={[styles.settingLabel, { color: colors.text }]}>
              {t('settings.debugMode')}
            </Text>
            <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
              {t('settings.debugModeDesc')}
            </Text>
          </View>
          <View
            style={[
              styles.toggleButton,
              {
                backgroundColor: settings.debugMode
                  ? colors.primary
                  : colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.toggleKnob,
                {
                  backgroundColor: colors.surface,
                  alignSelf: settings.debugMode ? 'flex-end' : 'flex-start',
                },
              ]}
            />
          </View>
        </TouchableOpacity>
        
        {/* Debug: Reset Onboarding Button - Only visible when debug mode is enabled */}
        {settings?.debugMode && (
          <TouchableOpacity
            style={[styles.debugButton, { backgroundColor: colors.warningLight, borderColor: colors.warning }]}
            onPress={handleResetOnboarding}
            activeOpacity={0.7}
          >
            <MaterialIcons name="refresh" size={20} color={colors.warning} />
            <Text style={[styles.debugButtonText, { color: colors.warning }]}>
              {t('settings.resetOnboarding')}
            </Text>
          </TouchableOpacity>
        )}
      </Card>
      
      {/* App Info */}
      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <MaterialIcons name="info-outline" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('settings.about')}
          </Text>
        </View>
        <View style={styles.aboutRow}>
          <Text style={[styles.aboutLabel, { color: colors.textSecondary }]}>
            {t('settings.version')}
          </Text>
          <Text style={[styles.aboutValue, { color: colors.text }]}>
            1.0.0
          </Text>
        </View>
        <View style={styles.aboutRow}>
          <Text style={[styles.aboutLabel, { color: colors.textSecondary }]}>
            {t('settings.dataVersion')}
          </Text>
          <Text style={[styles.aboutValue, { color: colors.text }]}>
            {appData?.version || 1}
          </Text>
        </View>
        <Text style={[styles.aboutDesc, { color: colors.textTertiary }]}>
          {t('settings.aboutDesc')}
        </Text>
      </Card>
      
      <View style={styles.bottomSpacer} />
      </View>
      </ScrollView>
      
      {/* Language Selection Modal */}
      <Modal
        visible={showLanguageModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowLanguageModal(false)}
      >
        <View style={[styles.langModalContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.langModalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.langModalTitle, { color: colors.text }]}>
              {t('settings.selectLanguage')}
            </Text>
            <TouchableOpacity onPress={() => setShowLanguageModal(false)}>
              <MaterialIcons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.langList}>
            {SUPPORTED_LANGUAGES.map(lang => (
              <TouchableOpacity
                key={lang.code}
                style={[
                  styles.langItem,
                  { borderBottomColor: colors.border },
                  settings?.language === lang.code && {
                    backgroundColor: colors.primaryLight,
                  },
                ]}
                onPress={() => handleLanguageChange(lang.code)}
              >
                <Text style={styles.langItemFlag}>{lang.flag}</Text>
                <Text style={[styles.langItemName, { color: colors.text }]}>
                  {lang.name}
                </Text>
                {settings?.language === lang.code && (
                  <MaterialIcons name="check" size={20} color={colors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  padded: {
    paddingHorizontal: Spacing.lg,
  },
  title: {
    fontSize: FontSizes.xxl,
    fontWeight: FontWeights.bold,
    marginTop: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  frequencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
    marginLeft: Spacing.sm,
  },
  sectionDesc: {
    fontSize: FontSizes.sm,
    lineHeight: 20,
    marginBottom: Spacing.md,
  },
  frequencyInput: {
    width: 80,
    height: 48,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  frequencyText: {
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.semibold,
    textAlign: 'center',
  },
  frequencyPreview: {
    fontSize: FontSizes.sm,
    fontStyle: 'italic',
  },
  displayDurationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  durationUnit: {
    fontSize: FontSizes.md,
    marginLeft: Spacing.md,
  },
  probabilityInfo: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.md,
  },
  probabilityText: {
    fontSize: FontSizes.sm,
    lineHeight: 20,
    textAlign: 'center',
  },
  extremeInfo: {
    marginTop: Spacing.md,
  },
  extremeItem: {
    marginBottom: Spacing.sm,
  },
  extremeLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
  },
  extremeDesc: {
    fontSize: FontSizes.xs,
    lineHeight: 16,
    marginTop: 2,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
  },
  settingInfo: {
    flex: 1,
    marginRight: Spacing.lg,
  },
  settingLabel: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.medium,
  },
  settingDesc: {
    fontSize: FontSizes.sm,
    marginTop: 2,
  },
  divider: {
    height: 1,
    marginVertical: Spacing.md,
  },
  toggleButton: {
    width: 50,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  toggleKnob: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  debugButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginTop: Spacing.md,
    gap: Spacing.sm,
  },
  debugButtonText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  exportInfo: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  exportStat: {
    alignItems: 'center',
  },
  exportStatValue: {
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.semibold,
  },
  exportStatLabel: {
    fontSize: FontSizes.xs,
    marginTop: 2,
  },
  exportNote: {
    fontSize: FontSizes.xs,
    textAlign: 'center',
    marginTop: Spacing.md,
  },
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  aboutLabel: {
    fontSize: FontSizes.sm,
  },
  aboutValue: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
  },
  aboutDesc: {
    fontSize: FontSizes.sm,
    lineHeight: 20,
    marginTop: Spacing.md,
    textAlign: 'center',
  },
  colorModeContainer: {
    gap: Spacing.md,
  },
  colorModeCard: {
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    position: 'relative',
  },
  colorModeIcon: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  colorModeEmoji: {
    fontSize: 24,
  },
  colorModeLabel: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
    marginBottom: 2,
  },
  colorModeDesc: {
    fontSize: FontSizes.sm,
  },
  colorModeCheck: {
    position: 'absolute',
    top: Spacing.md,
    right: Spacing.md,
  },
  languageSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  languageFlag: {
    fontSize: 28,
    marginRight: Spacing.md,
  },
  languageSelectorContent: {
    flex: 1,
  },
  languageName: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.medium,
  },
  languageCode: {
    fontSize: FontSizes.xs,
    marginTop: 2,
  },
  langModalContainer: {
    flex: 1,
  },
  langModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.lg,
    borderBottomWidth: 1,
  },
  langModalTitle: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
  },
  langList: {
    flex: 1,
    padding: Spacing.md,
  },
  langItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
  },
  langItemFlag: {
    fontSize: 24,
    marginRight: Spacing.md,
  },
  langItemName: {
    flex: 1,
    fontSize: FontSizes.md,
  },
  bottomSpacer: {
    height: 100,
  },
});
