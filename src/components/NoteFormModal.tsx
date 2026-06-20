import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { X, Send } from 'lucide-react-native';
import { useNotesStore } from '../stores/notesStore';
import { useToastStore } from '../stores/toastStore';
import { MOOD_STYLES } from '../lib/moods';

interface NoteFormModalProps {
  onClose: () => void;
  isNight: boolean;
}

// Generate/fetch user device ID for backend deletion synchronization
const getOrCreateDeviceId = async (): Promise<string> => {
  try {
    let id = await AsyncStorage.getItem('morrow_device_id');
    if (!id) {
      // Generate a simple, unique device identifier
      id = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      await AsyncStorage.setItem('morrow_device_id', id);
    }
    return id;
  } catch (err) {
    return 'fallback_mobile_device_id';
  }
};

export const NoteFormModal: React.FC<NoteFormModalProps> = ({ onClose, isNight }) => {
  const { addNote, isSubmitting, error: storeError } = useNotesStore();
  const { showToast } = useToastStore();

  const [message, setMessage] = useState('');
  const [selectedMood, setSelectedMood] = useState('happy');
  const [localError, setLocalError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [deviceId, setDeviceId] = useState('');

  // Load device identifier on mount
  useEffect(() => {
    getOrCreateDeviceId().then(setDeviceId);
  }, []);

  const handleMoodSelect = (mood: string) => {
    setSelectedMood(mood);
    setLocalError(null);
  };

  const handleSubmit = async () => {
    setLocalError(null);

    if (!message.trim()) {
      setLocalError('Please write a message.');
      return;
    }

    if (message.length > 280) {
      setLocalError('Message must be 280 characters or less.');
      return;
    }

    const res = await addNote(message, selectedMood, deviceId);
    if (res.success) {
      showToast({
        type: 'success',
        title: 'Success',
        message: 'Your mood note has been successfully dropped!',
      });
      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 2200);
    } else {
      showToast({
        type: 'error',
        title: 'Submission Failed',
        message: res.error || 'Something went wrong while dropping your note.',
      });
      setLocalError(res.error || 'Something went wrong.');
    }
  };

  const remainingChars = 280 - message.length;
  const moodStyle = MOOD_STYLES[selectedMood] || MOOD_STYLES.happy;

  return (
    <View 
      className={`absolute inset-0 z-[9999] justify-center p-4 ${
        isNight ? 'bg-black/75' : 'bg-[#4a3e2e]/50'
      }`}
    >
      <View 
        className={`w-full rounded-3xl border shadow-2xl overflow-hidden max-h-[85vh] ${
          isNight 
            ? 'border-white/10 bg-[#16222f] text-brand-nightText' 
            : 'border-white bg-[#fcfbf9] text-brand-text'
        }`}
      >
        {/* Glow behind modal header */}
        <LinearGradient
          colors={moodStyle.gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.accentBar}
        />

        {/* Modal Header */}
        <View 
          className={`flex-row items-center justify-between border-b px-6 py-4.5 ${
            isNight ? 'border-white/10' : 'border-[#eae6db]'
          }`}
        >
          <View>
            <Text 
              className={`text-lg font-bold font-mono ${
                isNight ? 'text-brand-nightAccent' : 'text-brand-text'
              }`}
            >
              Share your mood
            </Text>
            <Text 
              className={`text-[10px] font-mono mt-0.5 ${
                isNight ? 'text-gray-400' : 'text-[#7d6c56]'
              }`}
            >
              Your note will be pinned to your approximate location.
            </Text>
          </View>
          <TouchableOpacity 
            onPress={onClose}
            className={`rounded-full p-1.5 ${
              isNight ? 'bg-white/10' : 'bg-[#eae6db]/60'
            }`}
          >
            <X size={18} color={isNight ? '#a1a1aa' : '#7d6c56'} />
          </TouchableOpacity>
        </View>

        {success ? (
          // Success Screen
          <View className="items-center justify-center py-20 px-6 space-y-6">
            <LinearGradient
              colors={moodStyle.gradientColors}
              style={styles.successEmojiBg}
            >
              <Text className="text-4xl">{moodStyle.emoji}</Text>
            </LinearGradient>
            <View className="items-center space-y-1">
              <Text 
                className={`text-xl font-bold font-mono ${
                  isNight ? 'text-brand-nightAccent' : 'text-brand-text'
                }`}
              >
                Note dropped!
              </Text>
              <Text 
                className={`text-sm text-center font-mono ${
                  isNight ? 'text-gray-400' : 'text-[#7d6c56]'
                }`}
              >
                Your anonymous thoughts have been shared with the world.
              </Text>
            </View>
          </View>
        ) : (
          // Input Form View
          <ScrollView className="p-6" contentContainerStyle={{ paddingBottom: 24 }}>
            <View className="space-y-5">
              
              {/* Mood Selector Grid */}
              <View>
                <Text 
                  className={`text-[11px] font-bold font-mono uppercase tracking-wider mb-2.5 ${
                    isNight ? 'text-gray-400' : 'text-[#7d6c56]'
                  }`}
                >
                  How are you feeling?
                </Text>
                
                <View className="flex-row flex-wrap justify-between">
                  {Object.entries(MOOD_STYLES).map(([key, style]) => {
                    const isSelected = selectedMood === key;
                    return (
                      <TouchableOpacity
                        key={key}
                        onPress={() => handleMoodSelect(key)}
                        style={[
                          styles.moodButton,
                          isSelected && (isNight ? styles.moodButtonSelectedNight : styles.moodButtonSelectedDay),
                          !isSelected && (isNight ? styles.moodButtonIdleNight : styles.moodButtonIdleDay),
                        ]}
                      >
                        <Text className="text-xl mb-0.5">{style.emoji}</Text>
                        <Text 
                          className={`text-[10px] font-semibold font-mono ${
                            isNight ? 'text-brand-nightText' : 'text-brand-text'
                          }`}
                        >
                          {style.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Message Input Text Area */}
              <View className="mt-4">
                <View className="flex-row justify-between items-center mb-1.5">
                  <Text 
                    className={`text-[11px] font-bold font-mono uppercase tracking-wider ${
                      isNight ? 'text-gray-400' : 'text-[#7d6c56]'
                    }`}
                  >
                    Your message
                  </Text>
                  <Text 
                    className={`text-[10px] font-mono ${
                      remainingChars < 20
                        ? 'text-red-500 font-bold'
                        : isNight ? 'text-gray-400' : 'text-[#7d6c56]'
                    }`}
                  >
                    {remainingChars} chars left
                  </Text>
                </View>

                <TextInput
                  multiline
                  numberOfLines={4}
                  maxLength={280}
                  value={message}
                  onChangeText={setMessage}
                  placeholder="What's on your mind? Keep it anonymous, keep it real..."
                  placeholderTextColor={isNight ? '#a1a1aa/50' : '#a3907a/75'}
                  style={[
                    styles.textInput,
                    isNight ? styles.textInputNight : styles.textInputDay
                  ]}
                  textAlignVertical="top"
                />
              </View>

              {/* Error messages */}
              {(localError || storeError) ? (
                <View 
                  className={`rounded-xl border px-4 py-3 mt-4 ${
                    isNight 
                      ? 'border-red-950/30 bg-red-950/20 text-red-400' 
                      : 'border-red-200 bg-red-50 text-red-700'
                  }`}
                >
                  <Text 
                    className={`text-xs font-mono ${
                      isNight ? 'text-red-400' : 'text-red-700'
                    }`}
                  >
                    {localError || storeError}
                  </Text>
                </View>
              ) : null}

              {/* Submit button */}
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={isSubmitting}
                style={{ marginTop: 20 }}
              >
                <LinearGradient
                  colors={moodStyle.gradientColors}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.submitButton, isSubmitting && { opacity: 0.5 }]}
                >
                  {isSubmitting ? (
                    <ActivityIndicator size="small" color="#fbf9f4" />
                  ) : (
                    <View className="flex-row items-center justify-center space-x-2">
                      <Text className="text-[#fbf9f4] font-mono font-bold uppercase tracking-wider text-xs mr-2">
                        Drop Note
                      </Text>
                      <Send size={14} color="#fbf9f4" />
                    </View>
                  )}
                </LinearGradient>
              </TouchableOpacity>

            </View>
          </ScrollView>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  accentBar: {
    height: 4,
    width: '100%',
  },
  successEmojiBg: {
    height: 72,
    width: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#c9a96e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  moodButton: {
    width: '23%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 8,
  },
  moodButtonIdleDay: {
    borderColor: '#eae6db',
    backgroundColor: '#eae6db/20',
  },
  moodButtonIdleNight: {
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  moodButtonSelectedDay: {
    borderColor: '#c9a96e',
    backgroundColor: '#f5f2eb',
    shadowColor: 'rgba(201,169,110,0.15)',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 2,
  },
  moodButtonSelectedNight: {
    borderColor: '#e3d3b4',
    backgroundColor: 'rgba(22,34,47,0.85)',
    shadowColor: 'rgba(227,211,180,0.1)',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 2,
  },
  textInput: {
    width: '100%',
    height: 100,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontFamily: 'monospace',
    fontSize: 13,
  },
  textInputDay: {
    borderColor: '#eae6db',
    backgroundColor: '#fdfcfb',
    color: '#4a3e2e',
  },
  textInputNight: {
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.03)',
    color: '#eae6db',
  },
  submitButton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
});
