/**
 * Add Quote Screen (Screen D)
 * Modal for adding new quotes with TTS or recording
 */

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { TagChip } from '@/components/ui/TagChip';
import { BorderRadius, FontSizes, FontWeights, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/useColors';
import { useAddQuote, useQuotes, useTags } from '@/hooks/useQuotes';
import { useRecorder } from '@/hooks/useRecorder';
import { useAddTag } from '@/hooks/useTags';
import { useTranslation } from '@/hooks/useTranslation';
import { playRecording as playAudioFile, speakText, stopSpeaking } from '@/services/audioService';
import { useAppStore } from '@/store/useAppStore';
import { SUPPORTED_LANGUAGES } from '@/types';
import { detectLanguage, formatDuration } from '@/utils/helpers';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { zodResolver } from '@hookform/resolvers/zod';
import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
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

export default function AddQuoteScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  
  const { data: existingTags = [] } = useTags();
  const { data: existingQuotes = [] } = useQuotes();
  const addQuoteMutation = useAddQuote();
  const addTagMutation = useAddTag();
  const { addQuoteToPlaylist } = useAppStore();
  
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
  const [lockedQuotes, setLockedQuotes] = useState<string[]>([]);
  const [uploadedFileUri, setUploadedFileUri] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [addToPlaylist, setAddToPlaylist] = useState(false);
  const [showQuoteInput, setShowQuoteInput] = useState(true);
  
  const {
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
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
  
  // Check if current content has multiple quotes (separated by //)
  const currentContentQuotes = useMemo(() => {
    if (!content) return [];
    return content.split('//').map(q => q.trim()).filter(q => q.length > 0);
  }, [content]);
  
  // Total quotes = locked quotes + quotes in current content (split by /)
  const totalQuoteCount = lockedQuotes.length + Math.max(currentContentQuotes.length, content?.trim() ? 1 : 0);
  const isMultiQuoteMode = totalQuoteCount > 1;
  
  // Progressive form enablement states
  const isSourceFilled = !!sourceValue?.trim();
  const hasQuoteContent = !!content?.trim() || lockedQuotes.length > 0;
  
  // Lock current quote(s) and hide input until user clicks "Add another"
  const handleLockQuote = () => {
    if (!content?.trim()) return;
    // Split by "//" and add all to locked quotes
    const quotesToLock = content.split('//').map(q => q.trim()).filter(q => q.length > 0);
    setLockedQuotes([...lockedQuotes, ...quotesToLock]);
    setValue('content', '');
    setShowQuoteInput(false);
  };
  
  // Delete a locked quote
  const handleDeleteLockedQuote = (index: number) => {
    const newLocked = [...lockedQuotes];
    newLocked.splice(index, 1);
    setLockedQuotes(newLocked);
  };
  
  // Edit a locked quote: move it back to the input for editing
  const handleEditLockedQuote = (index: number) => {
    const quoteToEdit = lockedQuotes[index];
    const newLocked = [...lockedQuotes];
    newLocked.splice(index, 1);
    setLockedQuotes(newLocked);
    setValue('content', quoteToEdit);
    setShowQuoteInput(true);
  };
  
  // Force TTS mode when in multi-quote mode
  useEffect(() => {
    if (isMultiQuoteMode && audioType === 'recording') {
      setAudioType('tts');
    }
  }, [isMultiQuoteMode, audioType]);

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
        // Reset any existing recording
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
  
  // Filter source suggestions based on input (or show all if dropdown is open)
  const sourceSuggestions = useMemo(() => {
    if (showAllSources) {
      // Show all sources, but put matching ones first
      if (sourceValue && sourceValue.length > 0) {
        const lower = sourceValue.toLowerCase();
        const matching = existingSources.filter(s => s.toLowerCase().includes(lower));
        const nonMatching = existingSources.filter(s => !s.toLowerCase().includes(lower));
        return [...matching, ...nonMatching];
      }
      return existingSources;
    }
    // Filter mode: only show if user is typing
    if (!sourceValue || sourceValue.length === 0) return [];
    const lower = sourceValue.toLowerCase();
    return existingSources.filter(s => 
      s.toLowerCase().includes(lower) && s.toLowerCase() !== lower
    );
  }, [sourceValue, existingSources, showAllSources]);
  
  // Auto-detect language when content changes
  useEffect(() => {
    if (content && content.length > 10) {
      const detectedLang = detectLanguage(content);
      setSelectedLanguage(detectedLang);
    }
  }, [content]);
  
  const handleTestTTS = async () => {
    const textToSpeak = content?.trim()
      ? content
      : lockedQuotes.length > 0
        ? lockedQuotes[lockedQuotes.length - 1]
        : null;

    if (!textToSpeak) {
      Alert.alert(t('addQuote.noContent'), t('addQuote.enterQuoteFirst'));
      return;
    }
    
    try {
      setIsTesting(true);
      await speakText(textToSpeak, selectedLanguage, () => {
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
    
    // Check if tag already exists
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
  
  // Reset all form state back to initial
  const resetForm = () => {
    reset({ source: '', content: '' });
    setAudioType('tts');
    setSelectedLanguage('en-US');
    setSelectedTags([]);
    setNewTagText('');
    setShowTagInput(false);
    setIsTesting(false);
    setShowSourceSuggestions(false);
    setShowAllSources(false);
    setLockedQuotes([]);
    setUploadedFileUri(null);
    setUploadedFileName(null);
    setAddToPlaylist(false);
    setShowQuoteInput(true);
    recorder.reset();
  };

  const saveQuotes = async (data: QuoteFormData, quotesToSave: string[]) => {
    const hasMultiple = quotesToSave.length > 1;
    
    try {
      console.log('Saving quotes...', { source: data.source, count: quotesToSave.length, audioType, tagsCount: selectedTags.length, addToPlaylist });
      
      const savedQuoteIds: string[] = [];
      
      for (const quoteContent of quotesToSave) {
        const savedQuote = await addQuoteMutation.mutateAsync({
          quote: {
            source: data.source.trim(),
            content: quoteContent.trim(),
            audioType: hasMultiple ? 'tts' : audioType,
            language: selectedLanguage,
            tags: selectedTags,
          },
          tempRecordingUri: !hasMultiple ? (uploadedFileUri || recorder.recordingUri || undefined) : undefined,
          originalExtension: !hasMultiple && uploadedFileName && uploadedFileName.lastIndexOf('.') > 0
            ? uploadedFileName.substring(uploadedFileName.lastIndexOf('.'))
            : undefined,
        });
        savedQuoteIds.push(savedQuote.id);
      }
      
      // Reset form state after successful save
      resetForm();
      
      // Add to playlist if checkbox is checked
      if (addToPlaylist) {
        savedQuoteIds.forEach(quoteId => addQuoteToPlaylist(quoteId));
        console.log(`${quotesToSave.length} quote(s) saved and added to playlist`);
        // Show success feedback for playlist addition
        const countText = quotesToSave.length > 1 ? `${quotesToSave.length} quotes` : '1 quote';
        Alert.alert(
          t('addQuote.addedToPlaylist'),
          t('addQuote.savedToPlaylistMsg', { count: countText }),
          [{ text: 'OK', onPress: () => router.navigate('/(tabs)/library') }]
        );
      } else {
        console.log(`${quotesToSave.length} quote(s) saved successfully`);
        router.navigate('/(tabs)/library');
      }
    } catch (error: any) {
      console.error('Save quote error:', error);
      Alert.alert(t('common.error'), t('addQuote.saveError', { error: error?.message || 'Unknown error' }));
    }
  };

  const onSubmit = async (data: QuoteFormData) => {
    // Collect all quotes: locked quotes + current content (split by //)
    const currentQuotes = data.content?.trim() 
      ? data.content.split('//').map(q => q.trim()).filter(q => q.length > 0)
      : [];
    const allQuotes = [...lockedQuotes, ...currentQuotes];
    
    if (allQuotes.length === 0) {
      Alert.alert(t('addQuote.noQuotes'), t('addQuote.enterAtLeastOne'));
      return;
    }
    
    const hasMultiple = allQuotes.length > 1;
    
    // Validate recording if that's the selected type (only for single quote)
    if (!hasMultiple && audioType === 'recording' && !recorder.recordingUri && !uploadedFileUri) {
      Alert.alert(t('addQuote.audioRequired'), t('addQuote.audioRequiredMsg'));
      return;
    }
    
    // Check for duplicates in the same source
    const sourceTrimmedLower = data.source.trim().toLowerCase();
    const existingInSource = existingQuotes.filter(
      q => q.source.trim().toLowerCase() === sourceTrimmedLower
    );
    const duplicates = allQuotes.filter(newQ =>
      existingInSource.some(
        existing => existing.content.trim().toLowerCase() === newQ.trim().toLowerCase()
      )
    );
    
    if (duplicates.length > 0) {
      const nonDuplicates = allQuotes.filter(newQ =>
        !existingInSource.some(
          existing => existing.content.trim().toLowerCase() === newQ.trim().toLowerCase()
        )
      );
      
      const snippets = duplicates
        .map(d => `"${d.length > 60 ? d.substring(0, 60) + '...' : d}"`)
        .join('\n');
      
      const buttons: { text: string; style?: 'cancel' | 'destructive' | 'default'; onPress?: () => void }[] = [
        { text: t('common.cancel'), style: 'cancel' },
      ];
      
      if (nonDuplicates.length > 0) {
        buttons.push({
          text: t('addQuote.omitDuplicates', { n: duplicates.length }),
          onPress: () => saveQuotes(data, nonDuplicates),
        });
      }
      
      buttons.push({
        text: t('addQuote.keepAll'),
        onPress: () => saveQuotes(data, allQuotes),
      });
      
      Alert.alert(
        t('addQuote.duplicatesFound'),
        t('addQuote.duplicatesMsg', { n: duplicates.length, source: data.source.trim(), snippets }),
        buttons
      );
      return;
    }
    
    await saveQuotes(data, allQuotes);
  };
  
  const selectedLanguageObj = SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage);
  
  return (
    <View style={[styles.safeContainer, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={[styles.container, { paddingTop: insets.top }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {t('addQuote.title')}
          </Text>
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
                      }}
                      onFocus={() => {
                        setShowSourceSuggestions(true);
                        if (!value || value.length === 0) {
                          setShowAllSources(true);
                        }
                      }}
                      error={errors.source?.message}
                      autoCapitalize="words"
                    />
                  )}
                />
              </View>
              {/* Dropdown toggle button */}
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
                {sourceSuggestions.slice(0, showAllSources ? 20 : 10).map(source => (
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
              </View>
            )}
            
            {/* Source helper text */}
            <Text style={[styles.sourceHelperText, { color: colors.textSecondary }]}>
              {t('addQuote.sourceHelperText')}
            </Text>
          </View>
          
          {/* Quote Content - disabled until source is filled */}
          <View style={!isSourceFilled ? styles.disabledSection : undefined} pointerEvents={isSourceFilled ? 'auto' : 'none'}>
          <View style={styles.quoteInputContainer}>
            <View style={styles.quoteInputHeader}>
              <Text style={[styles.quoteInputLabel, { color: colors.text }]}>
                {totalQuoteCount > 1 ? t('addQuote.quoteCount', { n: totalQuoteCount }) : `${t('addQuote.quoteLabel')} *`}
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
                <TouchableOpacity
                  style={[styles.pasteButton, { backgroundColor: colors.primaryLight }]}
                  onPress={async () => {
                    try {
                      const text = await Clipboard.getStringAsync();
                      if (text) {
                        setValue('content', text);
                      } else {
                        Alert.alert(t('addQuote.clipboardEmpty'), t('addQuote.clipboardEmptyMsg'));
                      }
                    } catch (error) {
                      Alert.alert(t('common.error'), t('addQuote.clipboardError'));
                    }
                  }}
                  accessibilityLabel="Paste from clipboard"
                >
                  <MaterialIcons name="content-paste" size={16} color={colors.primary} />
                  <Text style={[styles.pasteButtonText, { color: colors.primary }]}>{t('addQuote.paste')}</Text>
                </TouchableOpacity>
              </View>
            </View>
            
            {/* Locked Quotes Display */}
            {lockedQuotes.length > 0 && (
              <View style={styles.lockedQuotesContainer}>
                {lockedQuotes.map((quote, index) => (
                  <View 
                    key={index} 
                    style={[styles.lockedQuoteItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  >
                    <Text style={[styles.lockedQuoteText, { color: colors.text }]} numberOfLines={2}>
                      {quote}
                    </Text>
                    <View style={styles.lockedQuoteActions}>
                      <TouchableOpacity
                        onPress={() => handleEditLockedQuote(index)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <MaterialIcons name="edit" size={18} color={colors.primary} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleDeleteLockedQuote(index)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        disabled={lockedQuotes.length <= 1}
                        style={lockedQuotes.length <= 1 ? { opacity: 0.3 } : undefined}
                      >
                        <MaterialIcons name="close" size={18} color={lockedQuotes.length <= 1 ? colors.textTertiary : colors.textSecondary} />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
            
            {/* Active Quote Input - hidden after locking until user clicks "Add another" */}
            {showQuoteInput && (
              <>
                {/* Dismiss button for the additional quote input */}
                {lockedQuotes.length > 0 && (
                  <View style={styles.quoteInputDismissRow}>
                    <TouchableOpacity
                      onPress={() => {
                        setValue('content', '');
                        setShowQuoteInput(false);
                      }}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      style={styles.quoteInputDismissButton}
                    >
                      <MaterialIcons name="close" size={18} color={colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                )}
                <Controller
                  control={control}
                  name="content"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <Input
                      placeholder={lockedQuotes.length > 0 ? t('addQuote.quotePlaceholderMulti') : t('addQuote.quotePlaceholderSingle')}
                      value={value}
                      onChangeText={(text) => {
                        // If user pressed Enter (newline), treat it as "lock quote"
                        if (text.endsWith('\n') && value && !value.endsWith('\n')) {
                          const trimmed = text.replace(/\n+$/, '').trim();
                          if (trimmed.length > 0) {
                            // Set content first, then lock
                            onChange(trimmed);
                            setTimeout(() => handleLockQuote(), 0);
                            return;
                          }
                        }
                        onChange(text);
                      }}
                      onBlur={onBlur}
                      error={errors.content?.message}
                      multiline
                      numberOfLines={lockedQuotes.length > 0 ? 3 : 4}
                      blurOnSubmit
                      onSubmitEditing={() => {
                        if (content?.trim()) {
                          handleLockQuote();
                        }
                      }}
                    />
                  )}
                />
                
                {/* Lock Quote Button */}
                {content?.trim() && (
                  <TouchableOpacity
                    style={[styles.lockQuoteButton, { backgroundColor: colors.primaryLight }]}
                    onPress={handleLockQuote}
                  >
                    <MaterialIcons name="lock" size={18} color={colors.primary} />
                    <Text style={[styles.lockQuoteButtonText, { color: colors.primary }]}>
                      {t('addQuote.lockQuote')}
                    </Text>
                  </TouchableOpacity>
                )}
              </>
            )}
            
            {/* Add Another Quote Button - appears after locking when input is hidden */}
            {lockedQuotes.length > 0 && !showQuoteInput && (
              <TouchableOpacity
                style={[
                  styles.lockQuoteButton,
                  { backgroundColor: audioType === 'recording' ? colors.border : colors.primaryLight },
                ]}
                onPress={() => {
                  setShowQuoteInput(true);
                }}
                disabled={audioType === 'recording'}
              >
                <MaterialIcons 
                  name="add-circle-outline" 
                  size={18} 
                  color={audioType === 'recording' ? colors.textSecondary : colors.primary} 
                />
                <Text style={[
                  styles.lockQuoteButtonText, 
                  { color: audioType === 'recording' ? colors.textSecondary : colors.primary },
                ]}>
                  {audioType === 'recording' ? t('addQuote.recordSingleOnly') : t('addQuote.addAnother')}
                </Text>
              </TouchableOpacity>
            )}
            
            {/* Multi-quote hint */}
            {currentContentQuotes.length > 1 && (
              <Text style={[styles.multiQuoteHint, { color: colors.textSecondary }]}>
                {t('addQuote.multiQuoteHint', { n: currentContentQuotes.length })}
              </Text>
            )}
          </View>
          </View>
          
          {/* Audio, Tags, Playlist, Save - disabled until quote content exists */}
          <View style={(!isSourceFilled || !hasQuoteContent) ? styles.disabledSection : undefined} pointerEvents={(isSourceFilled && hasQuoteContent) ? 'auto' : 'none'}>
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
                  isMultiQuoteMode && { opacity: 0.5 },
                  audioType === 'recording' && !isMultiQuoteMode && {
                    backgroundColor: colors.primaryLight,
                    borderColor: colors.primary,
                  },
                ]}
                onPress={() => !isMultiQuoteMode && setAudioType('recording')}
                disabled={isMultiQuoteMode}
              >
                <MaterialIcons
                  name="mic"
                  size={18}
                  color={audioType === 'recording' && !isMultiQuoteMode ? colors.primary : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.audioTypeText,
                    {
                      color:
                        audioType === 'recording' && !isMultiQuoteMode ? colors.primary : colors.textSecondary,
                    },
                  ]}
                >
                  {t('addQuote.recording')}
                </Text>
              </TouchableOpacity>
            </View>
            {isMultiQuoteMode && (
              <Text style={[styles.multiQuoteModeNote, { color: colors.textTertiary }]}>
                {t('addQuote.recordingDisabled')}
              </Text>
            )}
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
            {/* Header with Add button */}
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
            
            {/* Tag input (when adding new) */}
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
            
            {/* All tags (selected + existing) */}
            <View style={styles.tagsContainer}>
              {/* Selected tags first */}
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
              {/* Existing unselected tags */}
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
          
          {/* Add to Playlist Option */}
          <TouchableOpacity
            style={[styles.playlistOption, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => setAddToPlaylist(!addToPlaylist)}
            activeOpacity={0.7}
          >
            <View style={[
              styles.checkbox,
              { borderColor: colors.border },
              addToPlaylist && { backgroundColor: colors.primary, borderColor: colors.primary }
            ]}>
              {addToPlaylist && (
                <MaterialIcons name="check" size={16} color="#FFFFFF" />
              )}
            </View>
            <View style={styles.playlistOptionContent}>
              <Text style={[styles.playlistOptionTitle, { color: colors.text }]}>
                {t('addQuote.addToPlaylist')}
              </Text>
              <Text style={[styles.playlistOptionDesc, { color: colors.textSecondary }]}>
                {totalQuoteCount > 1 ? t('addQuote.includeInPlaylistMultiple') : t('addQuote.includeInPlaylistSingle')}
              </Text>
            </View>
          </TouchableOpacity>
          
          {/* Submit Button */}
          <Button
            title={t('addQuote.saveQuote')}
            onPress={handleSubmit(onSubmit)}
            variant="primary"
            fullWidth
            loading={addQuoteMutation.isPending}
            style={styles.submitButton}
          />
          
          <View style={styles.bottomSpacer} />
          </View>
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
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  headerTitle: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
  },
  form: {
    flex: 1,
    paddingTop: Spacing.lg,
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
  pasteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  pasteButtonText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
    marginLeft: Spacing.xs,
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
  lockedQuotesContainer: {
    marginBottom: Spacing.sm,
  },
  lockedQuoteItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.xs,
  },
  lockedQuoteText: {
    flex: 1,
    fontSize: FontSizes.sm,
    fontStyle: 'italic',
    marginRight: Spacing.sm,
  },
  lockedQuoteActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  quoteInputDismissRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: Spacing.xs,
  },
  quoteInputDismissButton: {
    padding: Spacing.xs,
  },
  lockQuoteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.sm,
  },
  lockQuoteButtonText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
    marginLeft: Spacing.xs,
  },
  multiQuoteHint: {
    fontSize: FontSizes.xs,
    marginTop: Spacing.xs,
    fontStyle: 'italic',
  },
  multiQuoteModeNote: {
    fontSize: FontSizes.xs,
    marginTop: Spacing.sm,
    fontStyle: 'italic',
  },
  disabledSection: {
    opacity: 0.2,
  },
  sourceHelperText: {
    fontSize: FontSizes.xs,
    fontStyle: 'italic',
    marginTop: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  sourceInputContainer: {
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
    marginTop: 24, // Align with input field (accounting for label)
  },
  suggestionsDropdown: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    marginTop: -Spacing.sm,
    marginBottom: Spacing.sm,
  },
  suggestionsLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xs,
    textTransform: 'uppercase',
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
  playlistOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginTop: Spacing.lg,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: BorderRadius.sm,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  playlistOptionContent: {
    flex: 1,
  },
  playlistOptionTitle: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
    marginBottom: 2,
  },
  playlistOptionDesc: {
    fontSize: FontSizes.xs,
    lineHeight: 16,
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
