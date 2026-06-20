import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Animated, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { X, Bell, CheckCircle2, AlertCircle } from 'lucide-react-native';
import { ToastMessage } from '../stores/toastStore';
import { MOOD_STYLES } from '../lib/moods';

interface ToastNotificationProps {
  toast: ToastMessage;
  onDismiss: (id: string) => void;
  isNight: boolean;
}

export const ToastNotification: React.FC<ToastNotificationProps> = ({
  toast,
  onDismiss,
  isNight,
}) => {
  const slideAnim = useRef(new Animated.Value(-120)).current; // Start hidden above screen

  // Slide down animation on mount
  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: 0,
      tension: 50,
      friction: 8,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleDismiss = () => {
    // Slide up then trigger dismiss callback
    Animated.timing(slideAnim, {
      toValue: -120,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      onDismiss(toast.id);
    });
  };

  const isMoodType = toast.type === 'mood';
  const moodStyle = isMoodType && toast.mood ? MOOD_STYLES[toast.mood.toLowerCase()] : null;

  return (
    <Animated.View
      style={[
        styles.toastWrapper,
        { transform: [{ translateY: slideAnim }] }
      ]}
    >
      <View 
        className={`w-full rounded-2xl border p-4 shadow-xl flex-row items-center backdrop-blur-xl ${
          isNight 
            ? 'border-white/10 bg-[#16222f]/90' 
            : 'border-white/60 bg-white/90'
        }`}
      >
        {/* Left Icon or Mood Indicator */}
        <View style={styles.iconContainer}>
          {isMoodType && moodStyle ? (
            <LinearGradient
              colors={moodStyle.gradientColors}
              style={styles.moodEmojiBg}
            >
              <Text className="text-sm">{moodStyle.emoji}</Text>
            </LinearGradient>
          ) : (
            <View 
              className={`h-9 w-9 rounded-full items-center justify-center ${
                toast.type === 'success' 
                  ? 'bg-green-500/10' 
                  : toast.type === 'error' 
                    ? 'bg-red-500/10' 
                    : 'bg-blue-500/10'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 size={18} color="#22c55e" />
              ) : toast.type === 'error' ? (
                <AlertCircle size={18} color="#ef4444" />
              ) : (
                <Bell size={18} color="#c9a96e" />
              )}
            </View>
          )}
        </View>

        {/* Center Text Details */}
        <View className="flex-1 pr-2">
          {isMoodType && moodStyle ? (
            <View>
              <Text 
                className={`text-[10px] font-bold font-mono tracking-wide uppercase ${
                  isNight ? 'text-brand-nightAccent' : 'text-brand-gold'
                }`}
              >
                New {moodStyle.label} Note
              </Text>
              <Text 
                className={`text-[11px] font-bold font-mono mt-0.5 ${
                  isNight ? 'text-brand-nightText' : 'text-brand-text'
                }`}
              >
                Shared in {toast.country}
              </Text>
            </View>
          ) : (
            toast.title && (
              <Text 
                className={`text-xs font-bold font-mono ${
                  isNight ? 'text-brand-nightAccent' : 'text-brand-text'
                }`}
              >
                {toast.title}
              </Text>
            )
          )}
          
          <Text 
            numberOfLines={2}
            className={`text-[11px] font-mono leading-4 mt-0.5 ${
              isNight ? 'text-gray-400' : 'text-[#7d6c56]'
            }`}
          >
            {toast.message}
          </Text>
        </View>

        {/* Close Button */}
        <TouchableOpacity 
          onPress={handleDismiss}
          className={`rounded-full p-1 ${
            isNight ? 'bg-white/10' : 'bg-[#eae6db]/60'
          }`}
        >
          <X size={12} color={isNight ? '#a1a1aa' : '#7d6c56'} />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  toastWrapper: {
    width: Dimensions.get('window').width - 32,
    alignSelf: 'center',
    marginVertical: 4,
  },
  iconContainer: {
    marginRight: 12,
  },
  moodEmojiBg: {
    height: 36,
    width: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
