import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { X, MapPin, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Note } from '../stores/notesStore';
import { MOOD_STYLES } from '../lib/moods';

interface SelectedNoteCardProps {
  note: Note | null;
  onClose: () => void;
  isNight: boolean;

  // Pagination for clustered notes
  totalNotes?: number;
  activeIndex?: number;
  onPrevNote?: () => void;
  onNextNote?: () => void;
}

export const SelectedNoteCard: React.FC<SelectedNoteCardProps> = ({
  note,
  onClose,
  isNight,
  totalNotes = 1,
  activeIndex = 0,
  onPrevNote,
  onNextNote,
}) => {
  if (!note) return null;

  const moodStyle = MOOD_STYLES[note.mood.toLowerCase()] || MOOD_STYLES.happy;
  
  // Format creation timestamp
  const formattedDate = new Date(note.created_at).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <View 
      className={`w-full rounded-2xl border p-5 shadow-xl backdrop-blur-xl ${
        isNight
          ? 'border-white/20 bg-[#16222f]/85'
          : 'border-white/60 bg-white/75'
      }`}
    >
      {/* Visual Accent Glow bar on top of card */}
      <LinearGradient
        colors={moodStyle.gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.accentBar}
      />

      {/* Card Header Row */}
      <View className="flex-row items-center justify-between mb-3 mt-1.5">
        <View className="flex-row items-center">
          <MapPin size={14} color="#c9a96e" style={{ marginRight: 4 }} />
          <Text 
            className={`text-xs font-semibold font-mono ${
              isNight ? 'text-gray-400' : 'text-[#7d6c56]'
            }`}
          >
            {note.country}
          </Text>
        </View>

        <View className="flex-row items-center space-x-2">
          {/* Mood Badge Tag with Linear Gradient background */}
          <LinearGradient
            colors={moodStyle.gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.moodBadge}
          >
            <Text className="text-[10px] text-white font-bold font-mono">
              {moodStyle.emoji} {moodStyle.label}
            </Text>
          </LinearGradient>

          {/* Close button */}
          <TouchableOpacity 
            onPress={onClose}
            className={`rounded-full p-1 ml-2 ${
              isNight ? 'bg-white/10' : 'bg-[#eae6db]/60'
            }`}
          >
            <X size={14} color={isNight ? '#a1a1aa' : '#7d6c56'} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Message body */}
      <Text 
        className={`text-sm leading-6 italic my-3.5 font-mono ${
          isNight ? 'text-[#eae6db]' : 'text-brand-text'
        }`}
      >
        "{note.message}"
      </Text>

      {/* Cluster Pagination Controls */}
      {totalNotes > 1 && (
        <View 
          className={`flex-row items-center justify-between my-2.5 py-1.5 px-3 rounded-xl ${
            isNight ? 'bg-[#1e293b]/60' : 'bg-[#eae6db]/40'
          }`}
        >
          <TouchableOpacity
            onPress={onPrevNote}
            disabled={activeIndex === 0}
            style={{ opacity: activeIndex === 0 ? 0.35 : 1 }}
          >
            <ChevronLeft size={16} color={isNight ? '#a1a1aa' : '#7d6c56'} />
          </TouchableOpacity>

          <Text 
            className={`text-[10px] font-mono font-semibold ${
              isNight ? 'text-[#a1a1aa]' : 'text-[#7d6c56]'
            }`}
          >
            Note {activeIndex + 1} of {totalNotes} at this location
          </Text>

          <TouchableOpacity
            onPress={onNextNote}
            disabled={activeIndex === totalNotes - 1}
            style={{ opacity: activeIndex === totalNotes - 1 ? 0.35 : 1 }}
          >
            <ChevronRight size={16} color={isNight ? '#a1a1aa' : '#7d6c56'} />
          </TouchableOpacity>
        </View>
      )}

      {/* Card Footer Divider & Info */}
      <View 
        className={`flex-row items-center justify-between mt-3 pt-3 border-t ${
          isNight ? 'border-[#1e293b]' : 'border-[#eae6db]'
        }`}
      >
        <Text 
          className={`text-[10px] font-mono font-semibold ${
            isNight ? 'text-[#a1a1aa]' : 'text-[#7d6c56]'
          }`}
        >
          — {note.random_name}
        </Text>
        <Text 
          className={`text-[9px] font-mono ${
            isNight ? 'text-[#a1a1aa]/70' : 'text-[#7d6c56]/70'
          }`}
        >
          {formattedDate}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  accentBar: {
    position: 'absolute',
    top: 0,
    left: 20,
    height: 3,
    width: 80,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  moodBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
  },
});
