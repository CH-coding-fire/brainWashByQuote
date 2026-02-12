/**
 * Edit Quote Screen
 * Modal for editing an existing quote's content, tags, and audio settings
 */

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { TagChip } from '@/components/ui/TagChip';
import { BorderRadius, FontSizes, FontWeights, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/useColors';
import { useQuotes, useTags, useUpdateQuote } from '@/hooks/useQuotes';
import { useRecorder } from '@/hooks/useRecorder';
import { useAddTag } from '@/hooks/useTags';
import { playRecording as playAudioFile, speakText, stopSpeaking, stopPlayback } from '@/services/audioService';
import { saveRecording } from '@/services/storageService';
import { useTranslation } from '@/hooks/useTranslation';
import { SUPPORTED_LANGUAGES } from '@/types';
import { detectLanguage, formatDuration } from '@/utils/helpers';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { zodResolver } from '@hookform/resolvers/zod';
import * as DocumentPicker from 'expo-document-picker';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';

const quoteSchema = z.object({
  source: z.string().min(1, 'Source is required'),
  content: z.string().min(1, 'Quote content is required'),
});

type QuoteFormData = z.infer<typeof quoteSchema>;

export default function EditQuoteScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { quoteId } = useLocalSearchParams<{ quoteId: string }>();

  const { data: existingTags = [] } = useTags();
  const { data: existingQuotes = [] } = useQuotes();
  const updateQuoteMutation = useUpdateQuote();

  const addTagMutation = useAddTag();

  // Find the quote to edit
  const quote = useMemo(() => {
    return existingQuotes.find(q => q.id === quoteId) ?? null;
  }, [existingQuotes, quoteId]);

  // Get unique sources from existing quotes
  const existingSources = useMemo(() => {
    const sources = [...new Set(existingQuotes.map(q => q.source))];
    return sources.sort((a, b) => a.localeCompare(b));
  }, [existingQuotes]);

  const recorder = useRecorder();

  const [audioType, setAudioType] = useState<'tts' | 'recording'>('tts');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('en-US');
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [newTagText, setNewTagText] = useState('');
  const [showTagInput, setShowTagInput] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [showSourceSuggestions, setShowSourceSuggestions] = useState(false);
  const [showAllSources, setShowAllSources] = useState(false);
  const [uploadedFileUri, setUploadedFileUri] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<QuoteFormData>({
    resolver: zodResolver(quoteSchema),
    defaultValues: {
      source: '',
      content: '',
    },
  });

  const content = watch('content');
  const sourceValue = watch('source');

  // Pre-fill the form when the quote is loaded
  useEffect(() => {
    if (quote && !initialized) {
      setValue('source', quote.source);
      setValue('content', quote.content);
      setAudioType(quote.audioType);
      setSelectedLanguage(quote.language);
      setSelectedTags([...quote.tags]);
      setInitialized(true);
    }
  }, [quote, initialized, setValue]);

  // Handle audio file upload
  const handleUploadAudio = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        console.log('Audio file selected:', { name: file.name, uri: file.uri, size: file.size });
        setUploadedFileUri(file.uri);
        setUploadedFileName(file.name);
        recorder.reset();
      }
    } catch (err) {
      console.error('Error picking audio file:', err);
      Alert.alert(t('addQuote.uploadError'), t('addQuote.uploadErrorMsg'));
    }
  };

  const clearUploadedFile = () => {
    setUploadedFileUri(null);
    setUploadedFileName(null);
  };

  // Filter source suggestions based on input
  const sourceSuggestions = useMemo(() => {
    if (showAllSources) {
      if (sourceValue && sourceValue.length > 0) {
        const lower = sourceValue.toLowerCase();
        const matching = existingSources.filter(s => s.toLowerCase().includes(lower));
        const nonMatching = existingSources.filter(s => !s.toLowerCase().includes(lower));
        return [...matching, ...nonMatching];
      }
      return existingSources;
    }
    if (!sourceValue || sourceValue.length === 0) return [];
    const lower = sourceValue.toLowerCase();
    return existingSources.filter(s =>
      s.toLowerCase().includes(lower) && s.toLowerCase() !== lower
    );
  }, [sourceValue, existingSources, showAllSources]);

  // Auto-detect language when content changes
  useEffect(() => {
    if (content && content.length > 10 && initialized) {
      const detectedLang = detectLanguage(content);
      setSelectedLanguage(detectedLang);
    }
  }, [content, initialized]);

  const handleTestTTS = async () => {
    if (!content) {
      Alert.alert(t('addQuote.noContent'), t('addQuote.enterQuoteFirst'));
      return;
    }

    try {
      setIsTesting(true);
      await speakText(content, selectedLanguage, () => {
        setIsTesting(false);
      });
    } catch (error) {
      setIsTesting(false);
      Alert.alert(t('common.error'), t('addQuote.ttsError'));
    }
  };

  const handleStopTTS = async () => {
    await stopSpeaking();
    setIsTesting(false);
  };

  const handleAddTag = async () => {
    if (!newTagText.trim()) return;

    const existing = existingTags.find(
      t => t.name.toLowerCase() === newTagText.trim().toLowerCase()
    );

    if (existing) {
      if (!selectedTags.includes(existing.id)) {
        setSelectedTags([...selectedTags, existing.id]);
      }
    } else {
      try {
        const newTag = await addTagMutation.mutateAsync(newTagText.trim());
        setSelectedTags([...selectedTags, newTag.id]);
      } catch (error: any) {
        console.error('Add tag error:', error);
        Alert.alert(t('common.error'), t('addQuote.tagError', { error: error?.message || 'Unknown error' }));
      }
    }

    setNewTagText('');
    setShowTagInput(false);
  };

  const handleRemoveTag = (tagId: string) => {
    setSelectedTags(selectedTags.filter(id => id !== tagId));
  };

  const handleSelectExistingTag = (tagId: string) => {
    if (selectedTags.includes(tagId)) {
      handleRemoveTag(tagId);
    } else {
      setSelectedTags([...selectedTags, tagId]);
    }
  };

  const onSubmit = async (data: QuoteFormData) => {
    if (!quoteId) return;

    // Validate recording if that's the selected type and user changed it
    if (audioType === 'recording' && !recorder.recordingUri && !uploadedFileUri && quote?.audioType !== 'recording') {
      Alert.alert(t('addQuote.audioRequired'), t('addQuote.audioRequiredMsg'));
      return;
    }

    try {
      console.log('Updating quote...', { quoteId, source: data.source, audioType, tagsCount: selectedTags.length });

      const updates: any = {
        source: data.source.trim(),
        content: data.content.trim(),
        audioType,
        language: selectedLanguage,
        tags: selectedTags,
      };

      // Handle new recording or uploaded file
      const newRecordingUri = uploadedFileUri || recorder.recordingUri;
      if (newRecordingUri) {
        const originalExtension = uploadedFileName && uploadedFileName.lastIndexOf('.') > 0
          ? uploadedFileName.substring(uploadedFileName.lastIndexOf('.'))
          : undefined;
        const savedPath = await saveRecording(newRecordingUri, quoteId, originalExtension);
        updates.recordingPath = savedPath;
      }

      await updateQuoteMutation.mutateAsync({ id: quoteId, updates });

      console.log('Quote updated successfully:', quoteId);
      router.back();
    } catch (error: any) {
      console.error('Update quote error:', error);
      Alert.alert(t('common.error'), t('editQuote.saveError', { error: error?.message || 'Unknown error' }));
    }
  };

  const selectedLanguageObj = SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage);

  if (!quote) {
    return (
      <View style={[styles.safeContainer, { backgroundColor: colors.background }]}>
        <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <TouchableOpacity
              onPress={() => router.back()}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <MaterialIcons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={[styles.headerTitle, { color: colors.text }]}>{t('editQuote.title')}</Text>
            <View style={{ width: 24 }} />
          </View>
          <View style={styles.notFoundContainer}>
            <MaterialIcons name="error-outline" size={48} color={colors.textSecondary} />
            <Text style={[styles.notFoundText, { color: colors.textSecondary }]}>
              {t('editQuote.notFound')}
            </Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.safeContainer, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <MaterialIcons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {t('editQuote.title')}
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          style={styles.form}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Source Input with Suggestions */}
          <View style={styles.sourceInputContainer}>
            <View style={styles.sourceInputRow}>
              <View style={styles.sourceInputWrapper}>
                <Controller
                  control={control}
                  name="source"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <Input
                      label={t('addQuote.sourceLabel')}
                      placeholder={t('addQuote.sourcePlaceholder')}
                      value={value}
                      onChangeText={(text) => {
                        onChange(text);
                        setShowAllSources(false);
                        setShowSourceSuggestions(text.length > 0);
                      }}
                      onBlur={() => {
                        onBlur();
                        setTimeout(() => {
                          setShowSourceSuggestions(false);
                          setShowAllSources(false);
                        }, 200);
                      }}
                      onFocus={() => {
                        if (value?.length > 0) {
                          setShowSourceSuggestions(true);
                        }
                      }}
                      error={errors.source?.message}
                      autoCapitalize="words"
                    />
                  )}
                />
              </View>
              {existingSources.length > 0 && (
                <TouchableOpacity
                  style={[styles.dropdownButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={() => {
                    setShowAllSources(!showAllSources);
                    setShowSourceSuggestions(!showAllSources);
                  }}
                  accessibilityLabel="Show all sources"
                >
                  <MaterialIcons
                    name={showAllSources ? 'keyboard-arrow-up' : 'keyboard-arrow-down'}
                    size={24}
                    color={colors.primary}
                  />
                </TouchableOpacity>
              )}
            </View>

            {/* Source Suggestions Dropdown */}
            {(showSourceSuggestions || showAllSources) && sourceSuggestions.length > 0 && (
              <View style={[styles.suggestionsDropdown, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.suggestionsLabel, { color: colors.textSecondary }]}>
                  {showAllSources ? t('addQuote.selectSource') : t('addQuote.existingSources')}
                </Text>
                <ScrollView style={styles.suggestionsList} nestedScrollEnabled keyboardShouldPersistTaps="handled">
                  {sourceSuggestions.slice(0, showAllSources ? 10 : 5).map(source => (
                    <TouchableOpacity
                      key={source}
                      style={[styles.suggestionItem, { borderBottomColor: colors.border }]}
                      onPress={() => {
                        setValue('source', source);
                        setShowSourceSuggestions(false);
                        setShowAllSources(false);
                      }}
                    >
                      <MaterialIcons name="person" size={16} color={colors.primary} />
                      <Text style={[styles.suggestionText, { color: colors.text }]} numberOfLines={1}>
                        {source}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>

          {/* Quote Content */}
          <View style={styles.quoteInputContainer}>
            <View style={styles.quoteInputHeader}>
              <Text style={[styles.quoteInputLabel, { color: colors.text }]}>
                {t('addQuote.quoteLabel')} *
              </Text>
              {/* Action buttons: Paste + Time delays */}
              <View style={styles.quoteActionButtons}>
                <TouchableOpacity
                  style={[styles.timeDelayButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={() => {
                    const currentContent = content || '';
                    setValue('content', currentContent + '{{3s}}');
                  }}
                  accessibilityLabel="Insert 3 second pause"
                >
                  <MaterialIcons name="timer" size={14} color={colors.textSecondary} />
                  <Text style={[styles.timeDelayButtonText, { color: colors.textSecondary }]}>3s</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.timeDelayButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={() => {
                    const currentContent = content || '';
                    setValue('content', currentContent + '{{5s}}');
                  }}
                  accessibilityLabel="Insert 5 second pause"
                >
                  <MaterialIcons name="timer" size={14} color={colors.textSecondary} />
                  <Text style={[styles.timeDelayButtonText, { color: colors.textSecondary }]}>5s</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.timeDelayButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={() => {
                    const currentContent = content || '';
                    setValue('content', currentContent + '{{15s}}');
                  }}
                  accessibilityLabel="Insert 15 second pause"
                >
                  <MaterialIcons name="timer" size={14} color={colors.textSecondary} />
                  <Text style={[styles.timeDelayButtonText, { color: colors.textSecondary }]}>15s</Text>
                </TouchableOpacity>
              </View>
            </View>

            <Controller
              control={control}
              name="content"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  placeholder={t('addQuote.quotePlaceholder')}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.content?.message}
                  multiline
                  numberOfLines={4}
                />
              )}
            />
          </View>

          {/* Audio Type Selection */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('addQuote.audioType')}
            </Text>
            <View style={styles.audioTypeRow}>
              <TouchableOpacity
                style={[
                  styles.audioTypeButton,
                  { borderColor: colors.border },
                  audioType === 'tts' && {
                    backgroundColor: colors.primaryLight,
                    borderColor: colors.primary,
                  },
                ]}
                onPress={() => setAudioType('tts')}
              >
                <MaterialIcons
                  name="record-voice-over"
                  size={18}
                  color={audioType === 'tts' ? colors.primary : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.audioTypeText,
                    { color: audioType === 'tts' ? colors.primary : colors.textSecondary },
                  ]}
                >
                  {t('addQuote.tts')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.audioTypeButton,
                  { borderColor: colors.border },
                  audioType === 'recording' && {
                    backgroundColor: colors.primaryLight,
                    borderColor: colors.primary,
                  },
                ]}
                onPress={() => setAudioType('recording')}
              >
                <MaterialIcons
                  name="mic"
                  size={18}
                  color={audioType === 'recording' ? colors.primary : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.audioTypeText,
                    {
                      color: audioType === 'recording' ? colors.primary : colors.textSecondary,
                    },
                  ]}
                >
                  {t('addQuote.recording')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* TTS Options */}
          {audioType === 'tts' && (
            <Card style={styles.optionsCard}>
              <TouchableOpacity
                style={[styles.languageSelector, { borderColor: colors.border }]}
                onPress={() => setShowLanguageModal(true)}
              >
                <View style={styles.languageSelectorContent}>
                  <Text style={[styles.languageLabel, { color: colors.textSecondary }]}>
                    {t('addQuote.language')}
                  </Text>
                  <Text style={[styles.languageValue, { color: colors.text }]}>
                    {selectedLanguageObj?.flag} {selectedLanguageObj?.name}
                  </Text>
                </View>
                <MaterialIcons name="chevron-right" size={20} color={colors.textSecondary} />
              </TouchableOpacity>

              <Text style={[styles.ttsNote, { color: colors.textTertiary }]}>
                {t('addQuote.languageAutoDetect')}
              </Text>

              <Button
                title={isTesting ? t('addQuote.stop') : t('addQuote.testTTS')}
                onPress={isTesting ? handleStopTTS : handleTestTTS}
                variant="outline"
                size="sm"
                fullWidth
                icon={
                  <MaterialIcons
                    name={isTesting ? 'stop' : 'play-arrow'}
                    size={18}
                    color={colors.primary}
                  />
                }
              />
            </Card>
          )}

          {/* Recording Options */}
          {audioType === 'recording' && (
            <Card style={styles.optionsCard}>
              <View style={styles.recorderContainer}>
                {/* Existing recording note */}
                {quote.audioType === 'recording' && !uploadedFileUri && recorder.state === 'idle' && (
                  <View style={[styles.existingRecordingNote, { backgroundColor: colors.primaryLight, borderColor: colors.primary }]}>
                    <MaterialIcons name="audio-file" size={20} color={colors.primary} />
                    <Text style={[styles.existingRecordingText, { color: colors.primary }]}>
                      {t('editQuote.existingRecording')}
                    </Text>
                  </View>
                )}

                {/* Upload Audio File */}
                {!uploadedFileUri && recorder.state === 'idle' && (
                  <TouchableOpacity
                    style={[styles.uploadButton, { backgroundColor: colors.primaryLight, borderColor: colors.primary }]}
                    onPress={handleUploadAudio}
                  >
                    <MaterialIcons name="file-upload" size={20} color={colors.primary} />
                    <Text style={[styles.uploadButtonText, { color: colors.primary }]}>
                      {t('addQuote.uploadAudio')}
                    </Text>
                  </TouchableOpacity>
                )}

                {/* Uploaded File Info */}
                {uploadedFileUri && (
                  <View style={[styles.uploadedFileCard, { backgroundColor: colors.successLight, borderColor: colors.success }]}>
                    <MaterialIcons name="audio-file" size={20} color={colors.success} />
                    <Text style={[styles.uploadedFileName, { color: colors.success }]} numberOfLines={1}>
                      {uploadedFileName || t('addQuote.audioFile')}
                    </Text>
                    <View style={styles.uploadedFileActions}>
                      <TouchableOpacity
                        style={[styles.controlButton, { backgroundColor: colors.primary }]}
                        onPress={() => {
                          if (uploadedFileUri) {
                            playAudioFile(uploadedFileUri, () => {});
                          }
                        }}
                      >
                        <MaterialIcons name="play-arrow" size={24} color="#FFFFFF" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.controlButton, { backgroundColor: colors.error }]}
                        onPress={clearUploadedFile}
                      >
                        <MaterialIcons name="delete" size={24} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {/* Divider between upload and record */}
                {!uploadedFileUri && recorder.state === 'idle' && (
                  <View style={styles.orDivider}>
                    <View style={[styles.orLine, { backgroundColor: colors.border }]} />
                    <Text style={[styles.orText, { color: colors.textSecondary }]}>{t('addQuote.orRecord')}</Text>
                    <View style={[styles.orLine, { backgroundColor: colors.border }]} />
                  </View>
                )}

                {/* Recording Status */}
                {!uploadedFileUri && (
                  <View style={styles.recorderStatus}>
                    {recorder.state === 'idle' && (
                      <Text style={[styles.recorderText, { color: colors.textSecondary }]}>
                        {t('addQuote.tapToRecord')}
                      </Text>
                    )}
                    {recorder.state === 'recording' && (
                      <View style={styles.recordingIndicator}>
                        <View style={[styles.recordingDot, { backgroundColor: colors.error }]} />
                        <Text style={[styles.recordingTime, { color: colors.text }]}>
                          {formatDuration(recorder.duration)}
                        </Text>
                      </View>
                    )}
                    {recorder.state === 'recorded' && (
                      <Text style={[styles.recorderText, { color: colors.success }]}>
                        {t('addQuote.recordingSaved', { duration: formatDuration(recorder.duration) })}
                      </Text>
                    )}
                    {recorder.state === 'playing' && (
                      <Text style={[styles.recorderText, { color: colors.primary }]}>
                        {t('addQuote.playingRecording')}
                      </Text>
                    )}
                  </View>
                )}

                {/* Recording Controls */}
                {!uploadedFileUri && (
                  <View style={styles.recorderControls}>
                    {recorder.state === 'idle' && (
                      <TouchableOpacity
                        style={[styles.recordButton, { backgroundColor: colors.error }]}
                        onPress={recorder.startRecording}
                      >
                        <MaterialIcons name="mic" size={32} color="#FFFFFF" />
                      </TouchableOpacity>
                    )}

                    {recorder.state === 'recording' && (
                      <TouchableOpacity
                        style={[styles.recordButton, { backgroundColor: colors.error }]}
                        onPress={recorder.stopRecording}
                      >
                        <MaterialIcons name="stop" size={32} color="#FFFFFF" />
                      </TouchableOpacity>
                    )}

                    {recorder.state === 'recorded' && (
                      <View style={styles.playbackControls}>
                        <TouchableOpacity
                          style={[styles.controlButton, { backgroundColor: colors.primary }]}
                          onPress={recorder.playRecording}
                        >
                          <MaterialIcons name="play-arrow" size={24} color="#FFFFFF" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.controlButton, { backgroundColor: colors.error }]}
                          onPress={recorder.reset}
                        >
                          <MaterialIcons name="delete" size={24} color="#FFFFFF" />
                        </TouchableOpacity>
                      </View>
                    )}

                    {recorder.state === 'playing' && (
                      <TouchableOpacity
                        style={[styles.recordButton, { backgroundColor: colors.primary }]}
                        onPress={recorder.stopPlaying}
                      >
                        <MaterialIcons name="stop" size={32} color="#FFFFFF" />
                      </TouchableOpacity>
                    )}
                  </View>
                )}

                {recorder.error && (
                  <Text style={[styles.errorText, { color: colors.error }]}>
                    {recorder.error}
                  </Text>
                )}
              </View>
            </Card>
          )}

          {/* Tags */}
          <View style={styles.tagsSection}>
            <View style={styles.tagsSectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0 }]}>
                {t('addQuote.tags')}
              </Text>
              {!showTagInput && (
                <TouchableOpacity
                  style={[styles.addTagButtonCompact, { backgroundColor: colors.primaryLight }]}
                  onPress={() => setShowTagInput(true)}
                >
                  <MaterialIcons name="add" size={18} color={colors.primary} />
                  <Text style={[styles.addTagText, { color: colors.primary }]}>{t('addQuote.newTag')}</Text>
                </TouchableOpacity>
              )}
            </View>

            {showTagInput && (
              <View style={[styles.tagInputRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Input
                  placeholder={t('addQuote.tagPlaceholder')}
                  value={newTagText}
                  onChangeText={setNewTagText}
                  onSubmitEditing={handleAddTag}
                  autoFocus
                  containerStyle={styles.tagInputContainer}
                />
                <TouchableOpacity onPress={handleAddTag} style={styles.tagInputAction}>
                  <MaterialIcons name="check" size={20} color={colors.primary} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowTagInput(false)} style={styles.tagInputAction}>
                  <MaterialIcons name="close" size={20} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.tagsContainer}>
              {selectedTags.map(tagId => {
                const tag = existingTags.find(t => t.id === tagId);
                return tag ? (
                  <TagChip
                    key={tagId}
                    label={tag.name}
                    selected
                    onRemove={() => handleRemoveTag(tagId)}
                  />
                ) : null;
              })}
              {existingTags
                .filter(t => !selectedTags.includes(t.id))
                .slice(0, 8)
                .map(tag => (
                  <TagChip
                    key={tag.id}
                    label={tag.name}
                    variant="outline"
                    onPress={() => handleSelectExistingTag(tag.id)}
                  />
                ))}
            </View>
          </View>

          {/* Submit Button */}
          <Button
            title={t('editQuote.saveChanges')}
            onPress={handleSubmit(onSubmit)}
            variant="primary"
            fullWidth
            loading={updateQuoteMutation.isPending}
            style={styles.submitButton}
          />

          <View style={styles.bottomSpacer} />
        </ScrollView>

        {/* Language Selection Modal */}
        {showLanguageModal && (
          <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
            <View style={[styles.languageModal, { backgroundColor: colors.surface }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {t('addQuote.selectLanguage')}
              </Text>
              <ScrollView style={styles.languageList}>
                {SUPPORTED_LANGUAGES.map(lang => (
                  <TouchableOpacity
                    key={lang.code}
                    style={[
                      styles.languageItem,
                      { borderBottomColor: colors.border },
                      selectedLanguage === lang.code && {
                        backgroundColor: colors.primaryLight,
                      },
                    ]}
                    onPress={() => {
                      setSelectedLanguage(lang.code);
                      setShowLanguageModal(false);
                    }}
                  >
                    <Text style={styles.languageFlag}>{lang.flag}</Text>
                    <Text style={[styles.languageName, { color: colors.text }]}>
                      {lang.name}
                    </Text>
                    {selectedLanguage === lang.code && (
                      <MaterialIcons name="check" size={20} color={colors.primary} />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <Button
                title={t('common.cancel')}
                onPress={() => setShowLanguageModal(false)}
                variant="ghost"
              />
            </View>
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
  },
  form: {
    flex: 1,
    paddingTop: Spacing.lg,
  },
  notFoundContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  notFoundText: {
    fontSize: FontSizes.md,
  },
  quoteInputContainer: {
    marginBottom: Spacing.md,
  },
  quoteInputHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  quoteInputLabel: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
  },
  quoteActionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  timeDelayButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  timeDelayButtonText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
    marginLeft: 2,
  },
  sourceInputContainer: {
    position: 'relative',
    zIndex: 10,
  },
  sourceInputRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  sourceInputWrapper: {
    flex: 1,
  },
  dropdownButton: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: Spacing.sm,
    marginTop: 24,
  },
  suggestionsDropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    marginTop: -Spacing.sm,
    maxHeight: 180,
    zIndex: 100,
  },
  suggestionsLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xs,
    textTransform: 'uppercase',
  },
  suggestionsList: {
    maxHeight: 150,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
  },
  suggestionText: {
    fontSize: FontSizes.md,
    marginLeft: Spacing.sm,
    flex: 1,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    marginBottom: Spacing.sm,
  },
  audioTypeRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  audioTypeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
  },
  audioTypeText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
    marginLeft: Spacing.xs,
  },
  optionsCard: {
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  languageSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.xs,
    borderBottomWidth: 1,
    marginBottom: Spacing.xs,
  },
  languageSelectorContent: {
    flex: 1,
  },
  languageLabel: {
    fontSize: FontSizes.xs,
    marginBottom: 2,
  },
  languageValue: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.medium,
  },
  ttsNote: {
    fontSize: FontSizes.xs,
    marginBottom: Spacing.sm,
  },
  recorderContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  existingRecordingNote: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    width: '100%',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  existingRecordingText: {
    flex: 1,
    fontSize: FontSizes.sm,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    gap: Spacing.sm,
    width: '100%',
  },
  uploadButtonText: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.medium,
  },
  uploadedFileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    width: '100%',
    gap: Spacing.sm,
  },
  uploadedFileName: {
    flex: 1,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
  },
  uploadedFileActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  orDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginVertical: Spacing.md,
  },
  orLine: {
    flex: 1,
    height: 1,
  },
  orText: {
    fontSize: FontSizes.sm,
    marginHorizontal: Spacing.md,
  },
  recorderStatus: {
    marginBottom: Spacing.lg,
    alignItems: 'center',
  },
  recorderText: {
    fontSize: FontSizes.sm,
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recordingDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: Spacing.sm,
  },
  recordingTime: {
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.semibold,
    fontVariant: ['tabular-nums'],
  },
  recorderControls: {
    alignItems: 'center',
  },
  recordButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playbackControls: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  controlButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: FontSizes.sm,
    marginTop: Spacing.md,
  },
  tagsSection: {
    marginBottom: Spacing.lg,
  },
  tagsSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  addTagButtonCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  addTagText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
    marginLeft: Spacing.xs,
  },
  tagInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    paddingRight: Spacing.xs,
  },
  tagInputContainer: {
    flex: 1,
    marginBottom: 0,
  },
  tagInputAction: {
    padding: Spacing.xs,
  },
  submitButton: {
    marginTop: Spacing.md,
  },
  bottomSpacer: {
    height: 50,
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  languageModal: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
  },
  modalTitle: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
    marginBottom: Spacing.md,
    textAlign: 'center',
  },
  languageList: {
    maxHeight: 400,
  },
  languageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  languageFlag: {
    fontSize: 24,
    marginRight: Spacing.md,
  },
  languageName: {
    flex: 1,
    fontSize: FontSizes.md,
  },
});
