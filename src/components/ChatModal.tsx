import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Modal,
  StyleSheet,
  Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { X, Send, RotateCw, Users } from 'lucide-react-native';

import { useChatStore } from '../stores/chatStore';
import { generateRandomName } from '../lib/nameGenerator';

interface ChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  isNight: boolean;
}

const getAvatarColor = (name: string) => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const colors = [
    '#ef4444', // Red
    '#f97316', // Orange
    '#f59e0b', // Amber
    '#10b981', // Emerald
    '#06b6d4', // Cyan
    '#3b82f6', // Blue
    '#6366f1', // Indigo
    '#8b5cf6', // Violet
    '#ec4899', // Pink
  ];
  return colors[Math.abs(hash) % colors.length];
};

const formatTime = (isoString: string) => {
  try {
    const date = new Date(isoString);
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
  } catch (e) {
    return '';
  }
};

const PulsingDot: React.FC<{ active: boolean }> = ({ active }) => {
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.4,
          duration: 1200,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={{
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: active ? '#10b981' : '#f59e0b',
        opacity,
        marginRight: 6,
      }}
    />
  );
};

export const ChatModal: React.FC<ChatModalProps> = ({ isOpen, onClose, isNight }) => {
  const insets = useSafeAreaInsets();
  const {
    roomId,
    loading,
    errorMsg,
    messages,
    onlineCount,
    joinRoom,
    leaveRoom,
    pingHeartbeat,
    sendMessage,
    clearChat,
  } = useChatStore();

  const [userToken, setUserToken] = useState('');
  const [anonymousName, setAnonymousName] = useState('');
  const [identityLoaded, setIdentityLoaded] = useState(false);
  const [inputText, setInputText] = useState('');

  const flatListRef = useRef<FlatList>(null);

  // 1. Resolve user token and random name from AsyncStorage on open
  useEffect(() => {
    if (!isOpen) return;

    const loadIdentity = async () => {
      try {
        let token = await AsyncStorage.getItem('morrow_chat_token');
        if (!token) {
          token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
          await AsyncStorage.setItem('morrow_chat_token', token);
        }

        let name = await AsyncStorage.getItem('morrow_chat_name');
        if (!name) {
          name = generateRandomName(isNight);
          await AsyncStorage.setItem('morrow_chat_name', name);
        }

        setUserToken(token);
        setAnonymousName(name);
        setIdentityLoaded(true);
      } catch (err) {
        console.error('Failed to load identity in ChatModal:', err);
      }
    };

    loadIdentity();
  }, [isOpen, isNight]);

  // 2. Handle room join, heartbeat pings, and leave cleanup
  useEffect(() => {
    if (!isOpen || !identityLoaded || !userToken || !anonymousName) return;

    const avatarColor = getAvatarColor(anonymousName);

    // Join room channel
    joinRoom(userToken, anonymousName, avatarColor);

    const pingServer = async () => {
      const reJoin = await pingHeartbeat(userToken);
      if (reJoin) {
        console.warn('Chat session expired. Re-joining...');
        await joinRoom(userToken, anonymousName, avatarColor);
      }
    };

    // Ping every 25 seconds
    const interval = setInterval(pingServer, 25000);

    return () => {
      clearInterval(interval);
      leaveRoom(userToken);
      clearChat();
      setIdentityLoaded(false);
      setUserToken('');
      setAnonymousName('');
    };
  }, [isOpen, identityLoaded, userToken, anonymousName]);

  // 3. Scroll message board to bottom on message load
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages.length]);

  const handleSendMessage = () => {
    if (!inputText.trim() || !roomId || loading) return;

    const textToSend = inputText.trim().substring(0, 150);
    const avatarColor = getAvatarColor(anonymousName);

    sendMessage(textToSend, anonymousName, avatarColor);
    setInputText('');
  };

  const handleRerollName = async () => {
    if (loading) return;
    const newName = generateRandomName(isNight);
    setAnonymousName(newName);
    await AsyncStorage.setItem('morrow_chat_name', newName);

    // Re-join with the new name to update Presence metadata
    const newColor = getAvatarColor(newName);
    await joinRoom(userToken, newName, newColor);
  };

  const avatarColor = getAvatarColor(anonymousName);

  return (
    <Modal visible={isOpen} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View
        style={[
          styles.modalContainer,
          isNight ? styles.containerNight : styles.containerDay,
          { paddingTop: insets.top, paddingBottom: insets.bottom }
        ]}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          {/* Panel Header */}
          <View
            className={`px-6 py-5 flex-row items-center justify-between border-b ${
              isNight ? 'border-white/10' : 'border-black/10'
            }`}
          >
            <View>
              <View className="flex-row items-center space-x-2">
                <PulsingDot active={!!roomId} />
                <Text
                  className={`text-lg font-bold font-mono tracking-tight ${
                    isNight ? 'text-[#eae6db]' : 'text-[#4a3e2e]'
                  }`}
                >
                  Live Chat {roomId ? `#${roomId.slice(0, 4)}` : ''}
                </Text>
              </View>
              {roomId && (
                <View className="flex-row items-center mt-1 space-x-1.5 opacity-75">
                  <Users size={12} color={isNight ? '#eae6db' : '#4a3e2e'} style={{ marginRight: 4 }} />
                  <Text className={`text-[10px] font-mono ${isNight ? 'text-[#eae6db]' : 'text-[#4a3e2e]'}`}>
                    {onlineCount} traveler{onlineCount !== 1 ? 's' : ''} online
                  </Text>
                </View>
              )}
            </View>
            <TouchableOpacity
              onPress={onClose}
              className={`p-2 rounded-full ${isNight ? 'bg-white/10' : 'bg-black/5'}`}
            >
              <X size={20} color={isNight ? '#eae6db' : '#4a3e2e'} />
            </TouchableOpacity>
          </View>

          {/* User Name Bar */}
          {anonymousName ? (
            <View
              className={`px-6 py-3 flex-row items-center justify-between border-b ${
                isNight ? 'bg-white/5 border-white/10' : 'bg-black/5 border-black/10'
              }`}
            >
              <Text className={`text-xs font-mono opacity-70 ${isNight ? 'text-[#eae6db]' : 'text-[#4a3e2e]'}`}>
                Chatting as:
              </Text>
              <View className="flex-row items-center space-x-2">
                <View
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: avatarColor, marginRight: 6 }}
                />
                <Text
                  className={`text-xs font-bold font-mono ${
                    isNight ? 'text-[#e3d3b4]' : 'text-[#c9a96e]'
                  }`}
                >
                  {anonymousName}
                </Text>
                <TouchableOpacity
                  onPress={handleRerollName}
                  className={`p-1 rounded-md ml-1.5 ${isNight ? 'bg-white/10' : 'bg-black/10'}`}
                >
                  <RotateCw size={12} color={isNight ? '#eae6db' : '#4a3e2e'} />
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          {/* Messages Area */}
          <View style={{ flex: 1, paddingHorizontal: 16 }}>
            {loading && (
              <View className="flex-1 items-center justify-center space-y-2">
                <ActivityIndicator size="small" color={isNight ? '#e3d3b4' : '#c9a96e'} />
                <Text className={`text-xs font-mono mt-2 ${isNight ? 'text-[#eae6db]/70' : 'text-[#4a3e2e]/70'}`}>
                  Entering chatroom...
                </Text>
              </View>
            )}

            {errorMsg && (
              <View className="flex-1 items-center justify-center p-4">
                <Text className="text-red-500 font-mono text-sm mb-4 text-center">⚠️ {errorMsg}</Text>
                <TouchableOpacity
                  onPress={() => joinRoom(userToken, anonymousName, avatarColor)}
                  className="px-6 py-2.5 bg-[#c9a96e] rounded-full active:scale-95"
                >
                  <Text className="text-[#fbf9f4] font-mono font-bold uppercase tracking-wider text-xs">
                    Retry
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {!loading && !errorMsg && (
              <FlatList
                ref={flatListRef}
                data={messages}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{ paddingVertical: 16 }}
                ListEmptyComponent={
                  <View className="flex-1 items-center justify-center p-6 mt-10">
                    <Text
                      className={`text-xs font-mono text-center opacity-40 leading-relaxed ${
                        isNight ? 'text-[#eae6db]' : 'text-[#4a3e2e]'
                      }`}
                    >
                      Room is quiet.{"\n"}Be the first to speak anonymously under the same skies.
                    </Text>
                  </View>
                }
                renderItem={({ item }) => {
                  if (item.isSystem) {
                    return (
                      <View className="items-center my-2">
                        <View
                          className={`px-4 py-1.5 rounded-full ${
                            isNight ? 'bg-white/5' : 'bg-black/5'
                          }`}
                        >
                          <Text
                            className={`font-mono text-[10px] italic ${
                              isNight ? 'text-[#eae6db]/60' : 'text-[#4a3e2e]/60'
                            }`}
                          >
                            {item.text}
                          </Text>
                        </View>
                      </View>
                    );
                  }

                  const isSelf = item.isSelf;
                  return (
                    <View className={`my-2 flex-col ${isSelf ? 'items-end' : 'items-start'}`}>
                      {/* Sender Info (for others only) */}
                      {!isSelf && (
                        <View className="flex-row items-center mb-1 ml-1 space-x-1.5">
                          <View
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: item.color, marginRight: 4 }}
                          />
                          <Text
                            className={`text-[10px] font-mono font-bold ${
                              isNight ? 'text-[#eae6db]/70' : 'text-[#4a3e2e]/70'
                            }`}
                          >
                            {item.sender}
                          </Text>
                        </View>
                      )}

                      {/* Bubble */}
                      <View
                        className={`px-4 py-2.5 rounded-2xl max-w-[85%] ${
                          isSelf
                            ? 'bg-[#c9a96e] rounded-tr-none'
                            : isNight
                            ? 'bg-white/5 border border-white/5 rounded-tl-none'
                            : 'bg-white border border-black/5 rounded-tl-none'
                        }`}
                        style={isSelf ? styles.bubbleSelf : styles.bubbleOther}
                      >
                        <Text
                          className={`font-mono text-xs leading-relaxed ${
                            isSelf
                              ? 'text-white'
                              : isNight
                              ? 'text-[#eae6db]'
                              : 'text-[#4a3e2e]'
                          }`}
                        >
                          {item.text}
                        </Text>
                      </View>

                      {/* Timestamp */}
                      <Text
                        className={`text-[9px] font-mono mt-1 opacity-50 px-1 ${
                          isNight ? 'text-[#eae6db]' : 'text-[#4a3e2e]'
                        }`}
                      >
                        {formatTime(item.timestamp)}
                      </Text>
                    </View>
                  );
                }}
              />
            )}
          </View>

          {/* Input Area */}
          <View
            className={`p-4 border-t ${
              isNight ? 'border-white/10' : 'border-black/10 bg-white/20'
            }`}
          >
            <View className="relative flex-row items-center">
              <TextInput
                value={inputText}
                onChangeText={(text) => setInputText(text.substring(0, 150))}
                placeholder={roomId ? 'Share your thoughts anonymously...' : 'Connecting...'}
                placeholderTextColor={isNight ? 'rgba(255,255,255,0.4)' : 'rgba(74,62,46,0.4)'}
                editable={!!roomId && !loading}
                maxLength={150}
                className={`flex-1 font-mono text-xs pl-4 pr-12 py-3.5 rounded-full border ${
                  isNight
                    ? 'bg-white/5 border-white/10 text-white'
                    : 'bg-white border-black/10 text-[#4a3e2e]'
                }`}
                style={styles.textInput}
              />
              <TouchableOpacity
                onPress={handleSendMessage}
                disabled={!roomId || !inputText.trim() || loading}
                className="absolute right-2 p-2 rounded-full"
                style={[
                  styles.sendButton,
                  inputText.trim() && roomId && !loading
                    ? styles.sendButtonActive
                    : styles.sendButtonDisabled,
                ]}
              >
                <Send size={14} color="#ffffff" />
              </TouchableOpacity>
            </View>
            <View className="flex-row justify-between items-center mt-2 px-1">
              <Text
                className={`text-[9px] font-mono opacity-50 ${
                  isNight ? 'text-[#eae6db]' : 'text-[#4a3e2e]'
                }`}
              >
                Max 150 characters
              </Text>
              <Text
                className={`text-[9px] font-mono opacity-50 ${
                  isNight ? 'text-[#eae6db]' : 'text-[#4a3e2e]'
                }`}
              >
                {inputText.length}/150
              </Text>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
  },
  containerNight: {
    backgroundColor: '#16222f',
  },
  containerDay: {
    backgroundColor: '#fcfbf9',
  },
  bubbleSelf: {
    shadowColor: '#c9a96e',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 1,
  },
  bubbleOther: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  textInput: {
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
  },
  sendButton: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonActive: {
    backgroundColor: '#c9a96e',
  },
  sendButtonDisabled: {
    backgroundColor: '#d1d1d1',
    opacity: 0.4,
  },
});
