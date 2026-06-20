import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, Platform } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Sparkles, MessageCircle } from 'lucide-react-native';

import "./global.css";

// Import Components
import { Header } from './src/components/Header';
import { MapGlobe } from './src/components/MapGlobe';
import { SelectedNoteCard } from './src/components/SelectedNoteCard';
import { NoteFormModal } from './src/components/NoteFormModal';
import { ToastNotification } from './src/components/ToastNotification';
import { ChatModal } from './src/components/ChatModal';

// Import Stores & Types
import { useNotesStore, Note } from './src/stores/notesStore';
import { useToastStore } from './src/stores/toastStore';

const checkIsNightPHT = (): boolean => {
  const now = new Date();
  try {
    const phOptionsHour = { timeZone: 'Asia/Manila', hour: '2-digit', hour12: false } as const;
    const formatterHour = new Intl.DateTimeFormat('en-US', phOptionsHour);
    const hour = parseInt(formatterHour.format(now), 10);
    return hour >= 18 || hour < 6;
  } catch (e) {
    const localHour = now.getHours();
    return localHour >= 18 || localHour < 6;
  }
};

export default function App() {
  const { fetchNotes, subscribeToRealtime } = useNotesStore();
  const { toasts, dismissToast } = useToastStore();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  
  // Clustered notes navigation state
  const [selectedClusterNotes, setSelectedClusterNotes] = useState<Note[]>([]);
  const [selectedClusterIndex, setSelectedClusterIndex] = useState(0);

  // Day/Night theme state
  const [isNight, setIsNight] = useState(checkIsNightPHT());
  const [stars, setStars] = useState<{ id: number; top: number; left: number; size: number }[]>([]);

  // Initial data fetch, realtime subscription, and night-theme cron
  useEffect(() => {
    fetchNotes();
    const unsubscribe = subscribeToRealtime();

    const checkTime = () => {
      setIsNight(checkIsNightPHT());
    };

    checkTime();
    const timeInterval = setInterval(checkTime, 30000);

    // Generate static stars for night theme background
    const generatedStars = Array.from({ length: 30 }).map((_, i) => ({
      id: i,
      top: Math.random() * 80, // restrict to top 80%
      left: Math.random() * 100,
      size: Math.random() * 2 + 1, // 1px to 3px
    }));
    setStars(generatedStars);

    return () => {
      unsubscribe();
      clearInterval(timeInterval);
    };
  }, [fetchNotes, subscribeToRealtime]);

  // Handle selecting a pin/cluster from the globe
  const handleSelectNote = (note: Note | null) => {
    setSelectedNote(note);
    if (!note) {
      setSelectedClusterNotes([]);
      setSelectedClusterIndex(0);
    }
  };

  const handleClusterSelected = (notesList: Note[]) => {
    setSelectedClusterNotes(notesList);
    setSelectedClusterIndex(0);
  };

  const handlePrevNote = () => {
    if (selectedClusterIndex > 0) {
      const newIndex = selectedClusterIndex - 1;
      setSelectedClusterIndex(newIndex);
      setSelectedNote(selectedClusterNotes[newIndex]);
    }
  };

  const handleNextNote = () => {
    if (selectedClusterIndex < selectedClusterNotes.length - 1) {
      const newIndex = selectedClusterIndex + 1;
      setSelectedClusterIndex(newIndex);
      setSelectedNote(selectedClusterNotes[newIndex]);
    }
  };

  return (
    <SafeAreaProvider>
      {/* Root Container */}
      <View style={styles.rootContainer}>
        <StatusBar style={isNight ? 'light' : 'dark'} />

        {/* Day Background Layer */}
        {!isNight && (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: '#f5f2eb' }]}>
            {/* Soft yellow glow mimic sun */}
            <View style={styles.sunGlow} />
            {/* Soft blurred clouds */}
            <View style={[styles.cloud, { top: '15%', left: '10%', width: 220, height: 80 }]} />
            <View style={[styles.cloud, { top: '45%', right: '5%', width: 260, height: 90 }]} />
          </View>
        )}

        {/* Night Background Layer */}
        {isNight && (
          <LinearGradient
            colors={['#0b0f19', '#16222f']}
            style={StyleSheet.absoluteFill}
          >
            {/* Soft moon glow */}
            <View style={styles.moonGlow} />

            {/* Twinkling Star grid overlay */}
            <View style={StyleSheet.absoluteFill}>
              {stars.map((star) => (
                <View
                  key={star.id}
                  style={[
                    styles.star,
                    {
                      top: `${star.top}%`,
                      left: `${star.left}%`,
                      width: star.size,
                      height: star.size,
                      opacity: star.id % 2 === 0 ? 0.35 : 0.65, // alternate baseline opacity
                    },
                  ]}
                />
              ))}
            </View>
          </LinearGradient>
        )}

        {/* Foreground Content Area */}
        <SafeAreaView style={styles.safeArea}>
          
          {/* Main vertical layout */}
          <View style={styles.mainLayout}>
            {/* Header section */}
            <View className="px-4 pt-3 z-20">
              <Header isNight={isNight} />
            </View>

            {/* MapGlobe viewport */}
            <View style={styles.globeViewport}>
              <MapGlobe
                isNight={isNight}
                selectedNote={selectedNote}
                onSelectNote={handleSelectNote}
                onClusterSelected={handleClusterSelected}
              />
            </View>
            
            {/* Note details card (positioned absolutely or overlayed above float buttons) */}
            {selectedNote && (
              <View className="px-4 pb-20 z-30">
                <SelectedNoteCard
                  note={selectedNote}
                  onClose={() => handleSelectNote(null)}
                  isNight={isNight}
                  totalNotes={selectedClusterNotes.length}
                  activeIndex={selectedClusterIndex}
                  onPrevNote={handlePrevNote}
                  onNextNote={handleNextNote}
                />
              </View>
            )}

            {/* Action buttons (only show if note card isn't active/selected on mobile viewports) */}
            {!selectedNote && (
              <View className="absolute bottom-6 left-4 right-4 z-40 flex-row gap-x-4 items-center">
                {/* Chat Toggle Button */}
                <TouchableOpacity
                  onPress={() => setIsChatOpen(true)}
                  className={`w-14 h-14 rounded-full items-center justify-center border ${
                    isNight
                      ? 'bg-[#16222f]/85 border-white/10'
                      : 'bg-white/85 border-[#eae6db]'
                  } active:opacity-90`}
                  style={isNight ? styles.chatButtonNight : styles.chatButtonDay}
                >
                  <MessageCircle size={20} color={isNight ? '#e3d3b4' : '#c9a96e'} />
                </TouchableOpacity>

                {/* Drop Note Button */}
                <TouchableOpacity
                  onPress={() => setIsFormOpen(true)}
                  className="flex-1 flex-row items-center justify-center bg-[#c9a96e] rounded-full h-14 px-6 shadow-lg shadow-amber-900/10 active:opacity-90"
                  style={styles.dropNoteButton}
                >
                  <Sparkles size={16} color="#fbf9f4" style={{ marginRight: 8 }} />
                  <Text className="text-[#fbf9f4] font-mono font-bold uppercase tracking-wider text-xs">
                    Drop a Note
                  </Text>
                </TouchableOpacity>
              </View>
            )}

          </View>
        </SafeAreaView>

        {/* Global Toast portal container (at the absolute top) */}
        <SafeAreaView pointerEvents="box-none" style={styles.toastPortal}>
          <View pointerEvents="box-none" style={{ width: '100%' }}>
            {toasts.map((toast) => (
              <ToastNotification
                key={toast.id}
                toast={toast}
                onDismiss={dismissToast}
                isNight={isNight}
              />
            ))}
          </View>
        </SafeAreaView>

        {/* Note Composition Modal absolute overlay */}
        {isFormOpen && (
          <NoteFormModal
            isNight={isNight}
            onClose={() => setIsFormOpen(false)}
          />
        )}

        {/* Chat Drawer Modal overlay */}
        {isChatOpen && (
          <ChatModal
            isOpen={isChatOpen}
            isNight={isNight}
            onClose={() => setIsChatOpen(false)}
          />
        )}

      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    overflow: 'hidden',
  },
  safeArea: {
    flex: 1,
  },
  mainLayout: {
    flex: 1,
    justifyContent: 'space-between',
  },
  globeViewport: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  toastPortal: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 0 : 20,
    left: 0,
    right: 0,
    zIndex: 100000,
    pointerEvents: 'box-none',
  },
  sunGlow: {
    position: 'absolute',
    top: -150,
    left: -150,
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: 'rgba(253, 230, 138, 0.15)', // amber-200/15
    opacity: 0.8,
  },
  cloud: {
    position: 'absolute',
    borderRadius: 100,
    backgroundColor: 'rgba(251, 249, 244, 0.45)', // #fbf9f4/45
    opacity: 0.6,
  },
  moonGlow: {
    position: 'absolute',
    top: -120,
    left: -120,
    width: 350,
    height: 350,
    borderRadius: 175,
    backgroundColor: 'rgba(219, 234, 254, 0.06)', // blue-100/6
    opacity: 0.8,
  },
  star: {
    position: 'absolute',
    backgroundColor: '#ffffff',
    borderRadius: 9999,
  },
  dropNoteButton: {
    shadowColor: '#c9a96e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 4,
  },
  chatButtonNight: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 4,
  },
  chatButtonDay: {
    shadowColor: '#c9a96e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
});
