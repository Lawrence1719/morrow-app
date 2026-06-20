import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { CONFIG } from '../lib/config';

export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  color: string;
  timestamp: string;
  isSystem?: boolean;
  isSelf?: boolean;
}

interface ChatState {
  roomId: string | null;
  loading: boolean;
  errorMsg: string | null;
  messages: ChatMessage[];
  onlineCount: number;
  
  joinRoom: (userToken: string, anonymousName: string, avatarColor: string) => Promise<void>;
  leaveRoom: (userToken: string) => Promise<void>;
  pingHeartbeat: (userToken: string) => Promise<boolean>; // Returns true if rejoin is needed
  sendMessage: (text: string, anonymousName: string, avatarColor: string) => void;
  clearChat: () => void;
}

let channelInstance: any = null;

export const useChatStore = create<ChatState>((set, get) => ({
  roomId: null,
  loading: false,
  errorMsg: null,
  messages: [],
  onlineCount: 1,

  joinRoom: async (userToken, anonymousName, avatarColor) => {
    set({ loading: true, errorMsg: null });
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

    try {
      const response = await fetch(`${CONFIG.apiBaseUrl}/api/chat/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userToken }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error('SERVER_ERROR');
      }

      const data = await response.json();
      const roomId = data.roomId;
      set({ roomId, loading: false });

      // Clean up previous channel if any
      if (channelInstance) {
        channelInstance.unsubscribe();
        channelInstance = null;
      }

      console.log(`🔌 Joining Supabase Chat Room Channel: chat_room:${roomId}`);
      const channel = supabase.channel(`chat_room:${roomId}`, {
        config: {
          broadcast: { self: false },
          presence: { key: userToken },
        },
      });

      channelInstance = channel;

      // Broadcast Message listener
      channel.on('broadcast', { event: 'message' }, ({ payload }) => {
        set((state) => ({
          messages: [
            ...state.messages,
            {
              id: payload.id,
              sender: payload.sender,
              text: payload.text,
              color: payload.color,
              timestamp: payload.timestamp,
              isSelf: false,
            },
          ],
        }));
      });

      // Presence Sync listener
      channel.on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        const activeUsersCount = Object.keys(state).length;
        set({ onlineCount: activeUsersCount > 0 ? activeUsersCount : 1 });
      });

      // Presence Join listener
      channel.on('presence', { event: 'join' }, ({ key, newPresences }) => {
        if (key !== userToken) {
          newPresences.forEach((p: any) => {
            set((state) => ({
              messages: [
                ...state.messages,
                {
                  id: `system-join-${p.name}-${Date.now()}`,
                  sender: 'System',
                  text: `${p.name} joined the room`,
                  color: '#888888',
                  timestamp: new Date().toISOString(),
                  isSystem: true,
                },
              ],
            }));
          });
        }
      });

      // Presence Leave listener
      channel.on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
        if (key !== userToken) {
          leftPresences.forEach((p: any) => {
            set((state) => ({
              messages: [
                ...state.messages,
                {
                  id: `system-leave-${p.name}-${Date.now()}`,
                  sender: 'System',
                  text: `${p.name} left the room`,
                  color: '#888888',
                  timestamp: new Date().toISOString(),
                  isSystem: true,
                },
              ],
            }));
          });
        }
      });

      // Subscribe and Track Presence
      channel.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            name: anonymousName,
            color: avatarColor,
            joinedAt: new Date().toISOString(),
          });
        }
      });

    } catch (err: any) {
      clearTimeout(timeoutId);
      console.error('Join room failed:', err);

      let customErrorMessage = 'Unable to connect to the chat server. Please try again.';

      if (err.name === 'AbortError') {
        customErrorMessage = 'Connection timed out. The network seems slow. Please check your Wi-Fi and try again.';
      } else if (err.message === 'Network request failed') {
        customErrorMessage = 'Network request failed. Please ensure you are connected to the internet and try again.';
      } else if (err.message === 'SERVER_ERROR') {
        customErrorMessage = 'Server error. The chat room is temporarily unavailable. Please try again later.';
      }

      set({ errorMsg: customErrorMessage, loading: false });
    }
  },

  leaveRoom: async (userToken) => {
    const { roomId } = get();
    if (channelInstance) {
      channelInstance.unsubscribe();
      channelInstance = null;
    }
    set({ roomId: null, messages: [], onlineCount: 1 });

    if (roomId) {
      try {
        await fetch(`${CONFIG.apiBaseUrl}/api/chat/leave`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userToken }),
        });
      } catch (err) {
        console.error('Leave room request failed:', err);
      }
    }
  },

  pingHeartbeat: async (userToken) => {
    const { roomId } = get();
    if (!roomId) return false;
    try {
      const res = await fetch(`${CONFIG.apiBaseUrl}/api/chat/ping`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userToken, roomId }),
      });
      const data = await res.json();
      return !!data.reJoinRequired;
    } catch (err) {
      console.error('Heartbeat ping failed:', err);
      return false;
    }
  },

  sendMessage: (text, anonymousName, avatarColor) => {
    if (!channelInstance) return;
    const messageId = Math.random().toString(36).substring(2, 9) + Date.now();
    const timestamp = new Date().toISOString();

    // Broadcast message to other users
    channelInstance.send({
      type: 'broadcast',
      event: 'message',
      payload: {
        id: messageId,
        sender: anonymousName,
        text,
        color: avatarColor,
        timestamp,
      },
    });

    // Add locally for instant response
    set((state) => ({
      messages: [
        ...state.messages,
        {
          id: messageId,
          sender: anonymousName,
          text,
          color: avatarColor,
          timestamp,
          isSelf: true,
        },
      ],
    }));
  },

  clearChat: () => {
    if (channelInstance) {
      channelInstance.unsubscribe();
      channelInstance = null;
    }
    set({ roomId: null, messages: [], onlineCount: 1, errorMsg: null, loading: false });
  },
}));
