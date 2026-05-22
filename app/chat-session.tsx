// =============================================================================
// STUDENT CHAT SESSION
// - If route param `autoSubmit` is present, the message is sent immediately
//   on mount (this is the home-page "quick ask" passthrough).
// - If route param `chatId` is present, the session history is loaded.
// - If neither, we create a NEW session on first send.
// - Realtime subscription applies when session is in handoff mode — the
//   student will see admin replies appear live.
// - When AI confidence < 0.5, show "Talk to Admin" button → user confirms → handoff
// =============================================================================

import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet, View, ScrollView, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, Modal, Alert, Image
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Send, UserCheck, AlertCircle } from 'lucide-react-native';
import { useRouter, useLocalSearchParams, Stack } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import * as ChatService from '@/services/chat.service';
import { useAuth } from '@/contexts/AuthContext';
import type { ChatMessage, ChatSession } from '@/types';

import ChatIcon from '@/assets/icons/Home-Ai-Chat-Logo.png';
import BlobGradient from '@/assets/icons/Blob-radial-gradient.png';

import ChatSendButton from '@/assets/icons/Send-chat-button.svg';
import SendChatButton from '@/assets/icons/Send-chat-button.png';

export default function ChatSessionScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ chatId?: string; autoSubmit?: string }>();
  const scrollRef = useRef<ScrollView>(null);

  const [session, setSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [showHandoffButton, setShowHandoffButton] = useState(false);
  const [handoffModalVisible, setHandoffModalVisible] = useState(false);

  // -----------------------------------------------------------------------
  // Boot: load existing session OR seed an empty state for a new chat
  // -----------------------------------------------------------------------
  useEffect(() => {
    if (!user) return;

    (async () => {
      if (params.chatId) {
        const [msgs, sessions] = await Promise.all([
          ChatService.getMessages(params.chatId),
          ChatService.getSessionsForUser(user.id),
        ]);
        setMessages(msgs);
        const s = sessions.find((s) => s.id === params.chatId) ?? null;
        setSession(s);
        if (s?.isHandoff) setShowHandoffButton(false);
      } else {
        // Fresh chat — show greeting
        setMessages([
          {
            id: 'greet',
            sessionId: 'pending',
            role: 'assistant',
            content: "Hi! How can I help you today?",
            createdAt: new Date().toISOString(),
          },
        ]);
      }

      if (params.autoSubmit) {
        setTimeout(() => handleSend(params.autoSubmit!), 250);
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, params.chatId]);

  // Realtime
  useEffect(() => {
    if (!session?.id) return;
    const unsub = ChatService.subscribeToMessages(session.id, (msg) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    });
    return unsub;
  }, [session?.id]);

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? inputText).trim();
    if (!text || !user || isLoading) return;

    setIsLoading(true);
    setInputText('');

    let currentSession = session;
    if (!currentSession) {
      currentSession = await ChatService.createSession(user.id, text);
      setSession(currentSession);
    }

    const optimistic: ChatMessage = {
      id: `local-${Date.now()}`,
      sessionId: currentSession.id,
      role: 'user',
      senderId: user.id,
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);

    try {
      await ChatService.sendMessage(currentSession.id, 'user', text, user.id);

      if (currentSession.isHandoff) {
        setIsLoading(false);
        return;
      }

      const { answer, confidence } = await ChatService.askLumiAI(currentSession.id, text);
      const aiMsg = await ChatService.sendMessage(currentSession.id, 'assistant', answer);
      setMessages((prev) => [...prev, aiMsg]);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);

      if (confidence < 0.5) {
        setShowHandoffButton(true);
      }
    } catch (e) {
      console.error('[chat-session] send failed', e);
    } finally {
      setIsLoading(false);
    }
  };

  const confirmHandoff = async () => {
    if (!session) return;
    setHandoffModalVisible(false);
    try {
      await ChatService.requestHandoff(session.id, 'Student requested human assistance');
      setSession((s) => (s ? { ...s, isHandoff: true } : s));
      setShowHandoffButton(false);
      Alert.alert('Handoff requested', 'An admin will join this chat shortly.');
    } catch (e: any) {
      Alert.alert('Handoff failed', e?.message ?? 'Please try again.');
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.topHeader}>

      <TouchableOpacity 
      style={styles.backBtn} 
      onPress={() => router.back()}
      hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
      >
        <ArrowLeft color={Colors.brand.stallionBlack} size={20} />
      </TouchableOpacity>
      </View>

      <View style={styles.headerTitleBlock}>
        <ThemedText type="sectionHeader" style={styles.headerTitle}>LUMI AI</ThemedText>
      </View>
      <View style={styles.headerBanner} >

        <Image 
        source={ChatIcon} 
        style={styles.lumiAvatarContainer} 
        resizeMode="cover" 
        />

        <ThemedText type="sectionHeader" style={styles.heroText}>
          Hi! How can I help{'\n'}you today?
        </ThemedText>
      </View>

      {session?.isHandoff && (
        <View style={styles.handoffBanner}>
          <UserCheck color={Colors.brand.stallionBlack} size={16} />
          <ThemedText type="caption" style={styles.handoffText}>
            An admin has taken over this chat. They'll reply shortly.
          </ThemedText>
        </View>
      )}

      <ScrollView
        ref={scrollRef}
        style={styles.messagesContainer}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
      >
        {messages.map((msg) => {
          if (msg.role === 'user') return <UserBubble key={msg.id} message={msg} />;
          if (msg.role === 'admin') return <AdminBubble key={msg.id} message={msg} />;
          if (msg.role === 'system') return <SystemNote key={msg.id} message={msg} />;
          return <AiBubble key={msg.id} message={msg} />;
        })}
        {isLoading && (
          <View style={styles.aiBubble}>
            <ThemedText style={styles.loadingDots}>• • •</ThemedText>
          </View>
        )}

        {showHandoffButton && !session?.isHandoff && (
          <TouchableOpacity
            style={styles.handoffOfferCard}
            onPress={() => setHandoffModalVisible(true)}
            activeOpacity={0.85}
          >
            <AlertCircle color={Colors.brand.coral} size={20} />
            <View style={{ flex: 1 }}>
              <ThemedText type="defaultSemiBold" style={styles.handoffOfferTitle}>
                Need more help?
              </ThemedText>
              <ThemedText type="caption" style={styles.handoffOfferText}>
                Tap here to connect with a staff member for direct assistance.
              </ThemedText>
            </View>
          </TouchableOpacity>
        )}
      </ScrollView>

      <View style={styles.inputSection}>
        <View style={styles.inputRow}>
          <TextInput
            value={inputText} onChangeText={setInputText}
            placeholder="Ask about enrollment, grades, or..."
            placeholderTextColor={Colors.brand.textMuted}
            style={styles.textInput} multiline maxLength={500}
            onSubmitEditing={() => handleSend()} blurOnSubmit={false}
          />
        <TouchableOpacity
            style={[styles.sendBtn, !inputText.trim() && styles.sendBtnDisabled]}
            onPress={() => handleSend()}
            disabled={!inputText.trim() || isLoading}
          >
            <Image 
              source={SendChatButton} 
              style={{ width: 48, height: 48 }}
              resizeMode="cover" 
            />
          </TouchableOpacity>
        </View>
      </View>

      <Modal
        animationType="fade"
        transparent
        visible={handoffModalVisible}
        onRequestClose={() => setHandoffModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <AlertCircle color={Colors.brand.coral} size={40} style={{ alignSelf: 'center', marginBottom: Spacing.md }} />
            <ThemedText type="sectionHeader" style={styles.modalTitle}>
              Connect with a Staff Member?
            </ThemedText>
            <ThemedText type="body" style={styles.modalBody}>
              Your conversation will be shared with an admin so they can better assist you. They'll be able to see your entire chat history.
            </ThemedText>
            <ThemedText type="caption" style={styles.modalDisclaimer}>
              This action cannot be undone. An admin will join this chat within a few minutes.
            </ThemedText>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setHandoffModalVisible(false)}
              >
                <ThemedText style={styles.modalCancelText}>Cancel</ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={confirmHandoff}
                activeOpacity={0.85}
              >
                <ThemedText style={styles.modalConfirmText}>Yes, Connect Me</ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

// ---------------- Bubbles ----------------
function AiBubble({ message }: { message: ChatMessage }) {
  return (
    <View style={styles.aiBubble}>
      <ThemedText style={styles.aiText}>{message.content}</ThemedText>
    </View>
  );
}

function AdminBubble({ message }: { message: ChatMessage }) {
  return (
    <View style={styles.adminBubble}>
      <View style={styles.adminHeader}>
        <UserCheck color={Colors.brand.creamWhite} size={16} />
        <ThemedText style={styles.adminLabel}>ADMIN</ThemedText>
      </View>
      <ThemedText style={styles.adminText}>{message.content}</ThemedText>
    </View>
  );
}

function UserBubble({ message }: { message: ChatMessage }) {
  return (
    <View style={styles.userBubbleWrapper}>
      <View style={styles.userBubble}>
        <ThemedText style={styles.userText}>{message.content}</ThemedText>
      </View>
    </View>
  );
}

function SystemNote({ message }: { message: ChatMessage }) {
  return (
    <View style={styles.systemNote}>
      <ThemedText style={styles.systemText}>{message.content}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  // Oxford Blue container — bubbles contrast sharply against dark bg
  container: { flex: 1, backgroundColor: Colors.brand.stallionBlack },
  topHeader: {
    paddingTop: 60, paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl, position: 'relative',
    zIndex: 1,
  },
  headerBanner: {
    backgroundColor: Colors.brand.oxfordBlue,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl, position: 'relative', minHeight: 220,
  },
  backBtn: {
    width: 40, height: 40, backgroundColor: Colors.brand.yellow,
    borderRadius: Radius.sm, justifyContent: 'center', alignItems: 'center',
    alignSelf: 'flex-start',
    zIndex: 10,
  },
  headerTitleBlock: { color: Colors.brand.creamWhite, position: 'absolute', top: 68, left: 0, right: 0, alignItems: 'center' },
  headerTitle: { fontFamily: Fonts.display, color: Colors.brand.yellow, letterSpacing: 2 },
  lumiAvatarContainer: { alignSelf: 'center'},
  heroText: { color: Colors.brand.creamWhite, textAlign: 'center', fontSize: 24, lineHeight: 32 },

  handoffBanner: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm,
    borderBottomWidth: 1, backgroundColor: Colors.brand.yellow,
  },
  handoffText: { color: Colors.brand.stallionBlack, flex: 1, fontSize: 12, fontFamily: Fonts.bold },

  // Messages — oxford blue bg, bubbles pop against it
  messagesContainer: { flex: 1, backgroundColor: '#00172E' },
  messagesContent: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.lg },

  // AI bubble — white on dark bg, stallionBlack text
  aiBubble: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.brand.creamWhite,
    borderRadius: Radius.xl, borderBottomLeftRadius: 2,
    padding: Spacing.base, maxWidth: '88%',
    shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 }, elevation: 3,
  },
  aiText: {
    color: Colors.brand.stallionBlack,
    fontFamily: Fonts.body, fontSize: 16, lineHeight: 20,
  },

  // Admin bubble — solid coral on dark bg, stallionBlack text
  adminBubble: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.brand.oxfordBlue,
    borderRadius: Radius.xl, borderBottomLeftRadius: 2,
    padding: Spacing.base, maxWidth: '88%',
  },
  adminHeader: {
    flexDirection: 'row', alignItems: 'center', 
    gap: Spacing.sm, paddingBottom: Spacing.xs
  },
  adminLabel: {
    color: Colors.brand.creamWhite,
    fontFamily: Fonts.heading, fontSize: 12, letterSpacing: 1,
  },
  adminText: {
    color: Colors.brand.creamWhite,
    fontFamily: Fonts.body, fontSize: 16, lineHeight: 20,
  },

  // User bubble — yellow, stallionBlack text
  userBubbleWrapper: { alignSelf: 'flex-end', maxWidth: '88%' },
  userBubble: {
    backgroundColor: Colors.brand.yellow,
    borderRadius: Radius.xl, borderBottomRightRadius: 2,
    padding: Spacing.base,
  },
  userText: {
    color: Colors.brand.stallionBlack,
    fontFamily: Fonts.body, fontSize: 16, lineHeight: 20,
  },

  systemNote: {
    alignSelf: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs,
  },
  systemText: {
    color: Colors.brand.creamWhite,
    opacity: 0.6, fontSize: 11, fontFamily: Fonts.functional,
  },

  loadingDots: {
    color: Colors.brand.creamWhite,
    opacity: 0.5,
    letterSpacing: 4,
  },

  handoffOfferCard: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: 'rgba(244,145,109,0.15)',
    borderRadius: Radius.xl, padding: Spacing.base,
    borderWidth: 1, borderColor: Colors.brand.coral,
    marginTop: Spacing.sm,
  },
  handoffOfferTitle: { color: Colors.brand.coral, fontSize: 14 },
  handoffOfferText: { color: Colors.brand.creamWhite, opacity: 0.75, marginTop: 2 },

  inputSection: {
    backgroundColor: Colors.brand.stallionBlack,
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
    paddingBottom: Platform.OS === 'ios' ? 34 : Spacing.lg,
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)',
  },
  inputRow: {
    flexDirection: 'row', backgroundColor: Colors.brand.stallionBlack,
    borderWidth: 2,
    borderColor: Colors.brand.yellow,
    borderRadius: Radius.pill, alignItems: 'center', color: Colors.brand.yellow,
    paddingLeft: Spacing.base, paddingRight: Spacing.xs,
    paddingVertical: Spacing.xs,
    gap: Spacing.md,
  },
  textInput: {
    flex: 1, color: Colors.brand.creamWhite,
    fontFamily: Fonts.body, fontSize: 14,
    paddingVertical: Spacing.sm, maxHeight: 100,
  },
  sendBtn: {
    width: 42, height: 42, borderRadius: 20,
    padding: 8, marginRight: Spacing.sm,
    justifyContent: 'center', alignItems: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },

  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center', padding: Spacing.xl,
  },
  modalCard: {
    backgroundColor: Colors.brand.stallionBlack,
    borderRadius: Radius.xxl, padding: Spacing.xl,
  },
  modalTitle: { color: Colors.brand.creamWhite, textAlign: 'center', marginBottom: Spacing.sm },
  modalBody: { color: Colors.brand.textMuted, textAlign: 'center', marginBottom: Spacing.base, lineHeight: 22 },
  modalDisclaimer: {
    color: Colors.brand.coral, textAlign: 'center',
    fontStyle: 'italic', marginBottom: Spacing.xl,
  },
  modalActions: { flexDirection: 'row', gap: Spacing.md },
  modalCancelBtn: {
    flex: 1, paddingVertical: Spacing.base,
    borderRadius: Radius.xl, alignItems: 'center',
    backgroundColor: Colors.brand.inputBackground,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },
  modalCancelText: { color: Colors.brand.creamWhite, fontFamily: Fonts.heading },
  modalConfirmBtn: {
    flex: 1, paddingVertical: Spacing.base,
    borderRadius: Radius.xl, alignItems: 'center',
    backgroundColor: Colors.brand.coral,
  },
  modalConfirmText: { color: Colors.brand.creamWhite, fontFamily: Fonts.heading },
});