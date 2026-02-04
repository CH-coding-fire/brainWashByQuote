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
import { BorderRadius, Colors, FontSizes, FontWeights, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAppData, useSettings } from '@/hooks/useQuotes';
import { useUpdateSettings } from '@/hooks/useSettings';
import { exportData, formatBytes, getExportSize } from '@/services/exportService';
import { Settings } from '@/types';
import { getProbabilityDescription } from '@/utils/probability';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

type FrequencyUnit = Settings['frequencyUnit'];

export default function SettingsScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  
  const { data: settings, isLoading, isError, refetch } = useSettings();
  const { data: appData } = useAppData();
  const updateSettingsMutation = useUpdateSettings();
  
  const [isExporting, setIsExporting] = useState(false);
  const [exportSize, setExportSize] = useState<string | null>(null);
  
  // Local state for frequency input to prevent jittering
  const [localFrequency, setLocalFrequency] = useState('10');
  const [localDisplayDuration, setLocalDisplayDuration] = useState('30');
  
  // Sync local state when settings load (initial load only)
  useEffect(() => {
    if (settings?.frequencyValue !== undefined) {
      setLocalFrequency(String(settings.frequencyValue));
    }
  }, [settings?.frequencyValue]);
  
  useEffect(() => {
    if (settings?.quoteDisplayDuration !== undefined) {
      setLocalDisplayDuration(String(settings.quoteDisplayDuration));
    }
  }, [settings?.quoteDisplayDuration]);
  
  // Load export size on mount
  useEffect(() => {
    getExportSize().then(size => setExportSize(formatBytes(size)));
  }, [appData]);
  
  // Update local state immediately (no jitter)
  const handleFrequencyChange = (value: string) => {
    // Only allow numeric input
    const numericValue = value.replace(/[^0-9]/g, '');
    setLocalFrequency(numericValue);
  };
  
  // Persist to storage on blur (when user finishes editing)
  const handleFrequencyBlur = () => {
    const num = parseInt(localFrequency, 10);
    if (!isNaN(num) && num > 0) {
      updateSettingsMutation.mutate({ frequencyValue: num });
    } else {
      // Reset to last valid value if invalid
      setLocalFrequency(String(settings?.frequencyValue ?? 10));
    }
  };
  
  const handleUnitChange = (unit: FrequencyUnit) => {
    updateSettingsMutation.mutate({ frequencyUnit: unit });
  };
  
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
  
  const handleReadSourceToggle = () => {
    updateSettingsMutation.mutate({ readSourceAfterQuote: !settings?.readSourceAfterQuote });
  };
  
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
  
  const handleDarkModeToggle = () => {
    // This is just a button without functionality as specified
    Alert.alert(
      'Dark Mode',
      'Dark mode toggle is not yet implemented. The app follows your system settings.',
      [{ text: 'OK' }]
    );
  };
  
  const handleExport = async () => {
    try {
      setIsExporting(true);
      await exportData();
    } catch (error) {
      Alert.alert(
        'Export Failed',
        'There was an error exporting your data. Please try again.'
      );
    } finally {
      setIsExporting(false);
    }
  };
  
  if (isLoading) {
    return (
      <ScreenContainer>
        <LoadingState message="Loading settings..." />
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
    <ScreenContainer scrollable>
      <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
      
      {/* Frequency Settings */}
      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <MaterialIcons name="timer" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Quote Frequency
          </Text>
        </View>
        <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
          How often should quotes be played?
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
                  settings.frequencyUnit === unit && {
                    backgroundColor: colors.primary,
                  },
                ]}
                onPress={() => handleUnitChange(unit)}
              >
                <Text
                  style={[
                    styles.unitButtonText,
                    {
                      color:
                        settings.frequencyUnit === unit
                          ? '#FFFFFF'
                          : colors.textSecondary,
                    },
                  ]}
                >
                  {unit === 'seconds' ? 'Sec' : unit === 'minutes' ? 'Min' : 'Hour'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        
        <Text style={[styles.frequencyPreview, { color: colors.textSecondary }]}>
          A quote will play every {localFrequency || '0'}{' '}
          {settings.frequencyUnit}
        </Text>
      </Card>
      
      {/* Quote Display Duration */}
      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <MaterialIcons name="visibility" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Quote Display Duration
          </Text>
        </View>
        <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
          How long should the current quote remain visible on the home screen?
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
            seconds
          </Text>
        </View>
        
        <Text style={[styles.frequencyPreview, { color: colors.textSecondary }]}>
          Quote will be visible for {localDisplayDuration || '0'} seconds after playing
        </Text>
      </Card>
      
      {/* Audio Options */}
      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <MaterialIcons name="record-voice-over" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Audio Options
          </Text>
        </View>
        
        <TouchableOpacity
          style={styles.settingRow}
          onPress={handleReadSourceToggle}
          activeOpacity={0.7}
        >
          <View style={styles.settingInfo}>
            <Text style={[styles.settingLabel, { color: colors.text }]}>
              Read Source Aloud
            </Text>
            <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
              After playing a quote, also read the source name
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
      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <MaterialIcons name="tune" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Randomness Distribution
          </Text>
        </View>
        <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
          Adjust how quotes are randomly selected
        </Text>
        
        <Slider
          value={localProbability}
          onValueChange={handleProbabilityChange}
          onSlidingComplete={handleProbabilityComplete}
          minimumValue={0}
          maximumValue={1}
          step={0.1}
          leftLabel="Source-weighted"
          rightLabel="Quote-weighted"
        />
        
        <View style={[styles.probabilityInfo, { backgroundColor: colors.primaryLight }]}>
          <Text style={[styles.probabilityText, { color: colors.text }]}>
            {getProbabilityDescription(localProbability)}
          </Text>
        </View>
        
        <View style={styles.extremeInfo}>
          <View style={styles.extremeItem}>
            <Text style={[styles.extremeLabel, { color: colors.textSecondary }]}>
              Extreme A (Left):
            </Text>
            <Text style={[styles.extremeDesc, { color: colors.textSecondary }]}>
              Each source plays equally often. Sources with fewer quotes will repeat more.
            </Text>
          </View>
          <View style={styles.extremeItem}>
            <Text style={[styles.extremeLabel, { color: colors.textSecondary }]}>
              Extreme B (Right):
            </Text>
            <Text style={[styles.extremeDesc, { color: colors.textSecondary }]}>
              Each quote plays equally often. Sources with more quotes will dominate.
            </Text>
          </View>
        </View>
      </Card>
      
      {/* Appearance */}
      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <MaterialIcons name="palette" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Appearance
          </Text>
        </View>
        
        <TouchableOpacity
          style={[styles.settingRow, { borderBottomColor: colors.border }]}
          onPress={handleDarkModeToggle}
        >
          <View style={styles.settingInfo}>
            <Text style={[styles.settingLabel, { color: colors.text }]}>
              Dark Mode
            </Text>
            <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
              Currently follows system settings
            </Text>
          </View>
          <View style={[styles.toggleButton, { backgroundColor: colors.border }]}>
            <View
              style={[
                styles.toggleKnob,
                { backgroundColor: colors.surface },
              ]}
            />
          </View>
        </TouchableOpacity>
      </Card>
      
      {/* Export */}
      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <MaterialIcons name="cloud-download" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Export Data
          </Text>
        </View>
        <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
          Export all your quotes, playlists, tags, and recordings as a ZIP file
        </Text>
        
        <View style={styles.exportInfo}>
          <View style={styles.exportStat}>
            <Text style={[styles.exportStatValue, { color: colors.text }]}>
              {appData?.quotes.length || 0}
            </Text>
            <Text style={[styles.exportStatLabel, { color: colors.textSecondary }]}>
              Quotes
            </Text>
          </View>
          <View style={styles.exportStat}>
            <Text style={[styles.exportStatValue, { color: colors.text }]}>
              {appData?.playlists.length || 0}
            </Text>
            <Text style={[styles.exportStatLabel, { color: colors.textSecondary }]}>
              Playlists
            </Text>
          </View>
          <View style={styles.exportStat}>
            <Text style={[styles.exportStatValue, { color: colors.text }]}>
              {exportSize || '...'}
            </Text>
            <Text style={[styles.exportStatLabel, { color: colors.textSecondary }]}>
              Est. Size
            </Text>
          </View>
        </View>
        
        <Button
          title={isExporting ? 'Exporting...' : 'Export All Data'}
          onPress={handleExport}
          variant="primary"
          fullWidth
          loading={isExporting}
          disabled={isExporting}
          icon={<MaterialIcons name="file-download" size={18} color="#FFFFFF" />}
        />
        
        <Text style={[styles.exportNote, { color: colors.textTertiary }]}>
          The exported ZIP contains data.json and a recordings/ folder
        </Text>
      </Card>
      
      {/* App Info */}
      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <MaterialIcons name="info-outline" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            About
          </Text>
        </View>
        <View style={styles.aboutRow}>
          <Text style={[styles.aboutLabel, { color: colors.textSecondary }]}>
            Version
          </Text>
          <Text style={[styles.aboutValue, { color: colors.text }]}>
            1.0.0
          </Text>
        </View>
        <View style={styles.aboutRow}>
          <Text style={[styles.aboutLabel, { color: colors.textSecondary }]}>
            Data Version
          </Text>
          <Text style={[styles.aboutValue, { color: colors.text }]}>
            {appData?.version || 1}
          </Text>
        </View>
        <Text style={[styles.aboutDesc, { color: colors.textTertiary }]}>
          Train your mind with inspiring quotes. Designed for mental wellness.
        </Text>
      </Card>
      
      <View style={styles.bottomSpacer} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: FontSizes.xxl,
    fontWeight: FontWeights.bold,
    marginTop: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  section: {
    marginBottom: Spacing.lg,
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
  frequencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
  unitToggle: {
    flexDirection: 'row',
    marginLeft: Spacing.md,
    flex: 1,
  },
  unitButton: {
    flex: 1,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  unitButtonText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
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
  },
  settingLabel: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.medium,
  },
  settingDesc: {
    fontSize: FontSizes.sm,
    marginTop: 2,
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
  bottomSpacer: {
    height: 100,
  },
});
