/**
 * Onboarding Screen (Screen E)
 * First-time user wizard: Language → Theme → Add Quote → Add to Playlist → Play
 */

import { BorderRadius, FontSizes, FontWeights, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/useColors';
import { useSettings } from '@/hooks/useQuotes';
import { useUpdateSettings } from '@/hooks/useSettings';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { SUPPORTED_LANGUAGES } from '@/types';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const TOTAL_STEPS = 3;
const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function OnboardingScreen() {
  const colors = useColors();
  const { t } = useTranslation();
  const { data: settings } = useSettings();
  const updateSettingsMutation = useUpdateSettings();
  const setColorMode = useAppStore((state) => state.setColorMode);

  const [step, setStep] = useState(1);

  const selectedLanguage = settings?.language ?? 'en-US';
  const selectedColorMode = settings?.colorMode ?? 'mentalHealth';

  const handleLanguageChange = (code: string) => {
    updateSettingsMutation.mutate({ language: code });
  };

  const handleColorModeChange = (mode: 'mentalHealth' | 'pink' | 'rainbow' | 'rainbowSteroids' | 'dark') => {
    setColorMode(mode);
    updateSettingsMutation.mutate({ colorMode: mode });
  };

  const handleComplete = () => {
    updateSettingsMutation.mutate({ onboardingCompleted: true });
    router.replace('/(tabs)');
  };

  const handleNext = () => {
    if (step < TOTAL_STEPS) {
      setStep(step + 1);
    } else {
      handleComplete();
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  // ---- Step renderers ----

  const renderLanguageStep = () => (
    <View style={styles.stepContainer}>
      <View style={styles.stepHeader}>
        <View style={[styles.stepIconCircle, { backgroundColor: colors.primaryLight }]}>
          <MaterialIcons name="language" size={32} color={colors.primary} />
        </View>
        <Text style={[styles.stepTitle, { color: colors.text }]}>
          {t('onboarding.step1Title')}
        </Text>
        <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
          {t('onboarding.step1Subtitle')}
        </Text>
      </View>
      <ScrollView style={styles.listContainer} showsVerticalScrollIndicator={false}>
        {SUPPORTED_LANGUAGES.map(lang => (
          <TouchableOpacity
            key={lang.code}
            style={[
              styles.langItem,
              { borderBottomColor: colors.borderLight },
              selectedLanguage === lang.code && {
                backgroundColor: colors.primaryLight,
                borderColor: colors.primary,
                borderWidth: 1,
                borderBottomColor: colors.primary,
              },
            ]}
            onPress={() => handleLanguageChange(lang.code)}
            activeOpacity={0.7}
          >
            <Text style={styles.langFlag}>{lang.flag}</Text>
            <Text style={[styles.langName, { color: colors.text }]}>{lang.name}</Text>
            {selectedLanguage === lang.code && (
              <MaterialIcons name="check-circle" size={22} color={colors.primary} />
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderThemeStep = () => {
    const themes: { mode: 'mentalHealth' | 'pink' | 'rainbow' | 'rainbowSteroids' | 'dark'; emoji: string; bgColor: string }[] = [
      { mode: 'mentalHealth', emoji: '🧘', bgColor: '#E8F4F4' },
      { mode: 'pink', emoji: '🌸', bgColor: '#FFE4EC' },
      { mode: 'rainbow', emoji: '🌈', bgColor: '#E8F0FF' },
      { mode: 'rainbowSteroids', emoji: '🌀', bgColor: '#F0E8FF' },
      { mode: 'dark', emoji: '🌙', bgColor: '#2A2A2A' },
    ];

    return (
      <View style={styles.stepContainer}>
        <View style={styles.stepHeader}>
          <View style={[styles.stepIconCircle, { backgroundColor: colors.primaryLight }]}>
            <MaterialIcons name="palette" size={32} color={colors.primary} />
          </View>
          <Text style={[styles.stepTitle, { color: colors.text }]}>
            {t('onboarding.step2Title')}
          </Text>
          <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
            {t('onboarding.step2Subtitle')}
          </Text>
        </View>
        <ScrollView style={styles.listContainer} showsVerticalScrollIndicator={false}>
          {themes.map(({ mode, emoji, bgColor }) => (
            <TouchableOpacity
              key={mode}
              style={[
                styles.themeCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: selectedColorMode === mode ? colors.primary : colors.border,
                  borderWidth: selectedColorMode === mode ? 2 : 1,
                },
              ]}
              onPress={() => handleColorModeChange(mode)}
              activeOpacity={0.7}
            >
              <View style={[styles.themeIconBox, { backgroundColor: bgColor }]}>
                <Text style={styles.themeEmoji}>{emoji}</Text>
              </View>
              <View style={styles.themeTextContainer}>
                <Text style={[styles.themeLabel, { color: colors.text }]}>
                  {t(`settings.${mode === 'rainbowSteroids' ? 'psychedelic' : mode}`)}
                </Text>
                <Text style={[styles.themeDesc, { color: colors.textSecondary }]}>
                  {t(`settings.${mode === 'rainbowSteroids' ? 'psychedelic' : mode}Desc`)}
                </Text>
              </View>
              {selectedColorMode === mode && (
                <MaterialIcons name="check-circle" size={22} color={colors.primary} />
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderOverviewStep = () => {
    const steps = [
      {
        number: 1,
        icon: 'add-circle' as const,
        titleKey: 'onboarding.step3OverviewTitle',
        descKey: 'onboarding.step3ActionDesc',
        color: colors.primary,
        bgColor: colors.primaryLight,
      },
      {
        number: 2,
        icon: 'playlist-add' as const,
        titleKey: 'onboarding.step4OverviewTitle',
        descKey: 'onboarding.step4ActionDesc',
        color: colors.success,
        bgColor: colors.successLight,
      },
      {
        number: 3,
        icon: 'play-circle-filled' as const,
        titleKey: 'onboarding.step5OverviewTitle',
        descKey: 'onboarding.step5ActionDesc',
        color: colors.warning,
        bgColor: colors.warningLight,
      },
    ];

    return (
      <View style={styles.stepContainer}>
        <View style={styles.stepHeader}>
          <View style={[styles.stepIconCircle, { backgroundColor: colors.primaryLight }]}>
            <MaterialIcons name="info-outline" size={32} color={colors.primary} />
          </View>
          <Text style={[styles.stepTitle, { color: colors.text }]}>
            {t('onboarding.step3Title')}
          </Text>
          <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
            {t('onboarding.step3Subtitle')}
          </Text>
        </View>
        
        <ScrollView style={styles.listContainer} showsVerticalScrollIndicator={false}>
          {/* App Description */}
          <View style={[styles.appDescCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
            <Text style={[styles.appDescTitle, { color: colors.text }]}>
              {t('onboarding.appDescriptionTitle')}
            </Text>
            <Text style={[styles.appDescText, { color: colors.textSecondary }]}>
              {t('onboarding.appDescription')}
            </Text>
          </View>

          {/* Three Steps Overview */}
          {steps.map((step) => (
            <View key={step.number} style={styles.overviewStepRow}>
              <View style={[styles.overviewStepNumber, { backgroundColor: step.bgColor }]}>
                <Text style={[styles.overviewStepNumberText, { color: step.color }]}>
                  {step.number}
                </Text>
              </View>
              <View style={[styles.overviewStepCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
                <View style={[styles.overviewStepIconBox, { backgroundColor: step.bgColor }]}>
                  <MaterialIcons name={step.icon} size={24} color={step.color} />
                </View>
                <Text style={[styles.overviewStepTitle, { color: colors.text }]}>
                  {t(step.titleKey)}
                </Text>
                <Text style={[styles.overviewStepDesc, { color: colors.textSecondary }]}>
                  {t(step.descKey)}
                </Text>
              </View>
            </View>
          ))}
          
          <View style={[styles.overviewTip, { backgroundColor: colors.primaryLight }]}>
            <MaterialIcons name="lightbulb-outline" size={20} color={colors.primary} />
            <Text style={[styles.overviewTipText, { color: colors.primary }]}>
              {t('onboarding.step3Tip')}
            </Text>
          </View>
        </ScrollView>
      </View>
    );
  };

  const renderCurrentStep = () => {
    switch (step) {
      case 1: return renderLanguageStep();
      case 2: return renderThemeStep();
      case 3: return renderOverviewStep();
      default: return null;
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Progress dots */}
      <View style={styles.progressContainer}>
        {Array.from({ length: TOTAL_STEPS }, (_, i) => (
          <View
            key={i}
            style={[
              styles.progressDot,
              {
                backgroundColor: i + 1 <= step ? colors.primary : colors.borderLight,
                width: i + 1 === step ? 24 : 8,
              },
            ]}
          />
        ))}
      </View>

      {/* Step content */}
      {renderCurrentStep()}

      {/* Bottom navigation */}
      <View style={[styles.bottomBar, { borderTopColor: colors.borderLight }]}>
        {step > 1 ? (
          <TouchableOpacity style={styles.backButton} onPress={handleBack} activeOpacity={0.7}>
            <MaterialIcons name="arrow-back" size={20} color={colors.textSecondary} />
            <Text style={[styles.backText, { color: colors.textSecondary }]}>
              {t('onboarding.back')}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.backButton} />
        )}

        <TouchableOpacity
          style={[
            styles.nextButton,
            { backgroundColor: colors.primary },
          ]}
          onPress={handleNext}
          activeOpacity={0.7}
        >
          <Text style={styles.nextText}>
            {step === TOTAL_STEPS ? t('onboarding.getStarted') : t('onboarding.next')}
          </Text>
          {step < TOTAL_STEPS && (
            <MaterialIcons name="arrow-forward" size={18} color="#FFFFFF" />
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  progressDot: {
    height: 8,
    borderRadius: 4,
  },
  stepContainer: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
  },
  stepHeader: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  stepIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  stepTitle: {
    fontSize: FontSizes.xxl,
    fontWeight: FontWeights.bold,
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  stepSubtitle: {
    fontSize: FontSizes.md,
    textAlign: 'center',
    lineHeight: 22,
  },
  listContainer: {
    flex: 1,
  },

  // Language step
  langItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xs,
  },
  langFlag: {
    fontSize: 24,
    marginRight: Spacing.md,
  },
  langName: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.medium,
    flex: 1,
  },

  // Theme step
  themeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.sm,
  },
  themeIconBox: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  themeEmoji: {
    fontSize: 22,
  },
  themeTextContainer: {
    flex: 1,
  },
  themeLabel: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
  },
  themeDesc: {
    fontSize: FontSizes.sm,
    marginTop: 2,
  },

  // Overview step
  appDescCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    marginBottom: Spacing.xl,
  },
  appDescTitle: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
    marginBottom: Spacing.sm,
  },
  appDescText: {
    fontSize: FontSizes.sm,
    lineHeight: 22,
  },
  overviewStepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Spacing.lg,
  },
  overviewStepNumber: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
    marginTop: Spacing.sm,
  },
  overviewStepNumberText: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
  },
  overviewStepCard: {
    flex: 1,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  overviewStepIconBox: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  overviewStepTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
    marginBottom: Spacing.xs,
  },
  overviewStepDesc: {
    fontSize: FontSizes.sm,
    lineHeight: 20,
  },
  overviewTip: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  overviewTipText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
    marginLeft: Spacing.sm,
    flex: 1,
  },

  // Bottom bar
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    minWidth: 80,
  },
  backText: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.medium,
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.lg,
    gap: Spacing.xs,
  },
  nextText: {
    color: '#FFFFFF',
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
  },
});
