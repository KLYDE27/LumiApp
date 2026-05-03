// =============================================================================
// ADMIN CHAT SESSION — takeover view
// - Admin claims the session on mount (ChatService.claimHandoff)
// - Admin messages go as role='admin' (student sees a coral "ADMIN" badge)
// - Realtime subscription surfaces the student's replies instantly
// - "Mark Resolved" button takes the session back to AI mode
// =============================================================================

import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet, View, ScrollView, TextInput, TouchableOpacity, Image,
  KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Send, CheckCircle, Sparkles } from 'lucide-react-native';
import { useRouter, useLocalSearchParams, Stack } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import * as ChatService from '@/services/chat.service';
import { useAuth } from '@/contexts/AuthContext';
import type { ChatMessage, ChatSession } from '@/types';

import SendChatButton from '@/assets/icons/Send-chat-button.png';

export default function AdminChatSessionScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { chatId } = useLocalSearchParams<{ chatId: string }>();
  const scrollRef = useRef<ScrollView>(null);

  const [session, setSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);

  // -----------------------------------------------------------------------
  // Boot: load session + messages, then claim the handoff
  // -----------------------------------------------------------------------
  useEffect(() => {
    if (!chatId || !user) return;

    (async () => {
      const msgs = await ChatService.getMessages(chatId);
      setMessages(msgs);
      // Claim the handoff so other admins know it's being handled
      await ChatService.claimHandoff(chatId, user.id);

      // Find session metadata from the handoff list (backend could expose a
      // dedicated endpoint later; for now we filter the same query)
      const all = await ChatService.getHandoffSessions();
      setSession(all.find((s) => s.id === chatId) ?? null);
    })();
  }, [chatId, user?.id]);

  // -----------------------------------------------------------------------
  // Realtime: listen for new student messages
  // -----------------------------------------------------------------------
  useEffect(() => {
    if (!chatId) return;
    const unsub = ChatService.subscribeToMessages(chatId, (msg) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    });
    return unsub;
  }, [chatId]);

  // -----------------------------------------------------------------------
  // Send admin message (role='admin' — student sees coral bubble)
  // -----------------------------------------------------------------------
  const handleSend = async () => {
    const text = inputText.trim();
    if (!text || !user || !chatId || isSending) return;

    setIsSending(true);
    setInputText('');

    // Optimistic bubble
    const optimistic: ChatMessage = {
      id: `local-${Date.now()}`,
      sessionId: chatId,
      role: 'admin',
      senderId: user.id,
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);

    try {
      await ChatService.sendMessage(chatId, 'admin', text, user.id);
    } catch (e) {
      console.error('[admin-chat] send failed', e);
    } finally {
      setIsSending(false);
    }
  };

  // -----------------------------------------------------------------------
  // Resolve = take the chat back to AI mode. Optionally prompts admin.
  // -----------------------------------------------------------------------
  const handleResolve = () => {
    Alert.alert(
      'Mark as resolved?',
      'The chat will return to AI mode. The student can keep asking follow-up questions and Lumi will handle them.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Resolve',
          onPress: async () => {
            if (!chatId) return;
            await ChatService.resolveHandoff(chatId);
            // Leave a system note so the student sees the handoff end
            await ChatService.sendMessage(chatId, 'system', 'Admin marked this chat as resolved. Lumi AI is back online.');
            router.back();
          },
        },
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <Stack.Screen options={{ headerShown: false }} />

      {/* ============ HEADER ============ */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <ArrowLeft color={Colors.brand.stallionBlack} size={20} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <ThemedText type="caption" style={styles.handoffLabel}>ADMIN TAKEOVER</ThemedText>
          <ThemedText type="defaultSemiBold" style={styles.headerTitle} numberOfLines={1}>
            {session?.title ?? 'Loading...'}
          </ThemedText>
        </View>

        <TouchableOpacity style={styles.resolveBtn} onPress={handleResolve} activeOpacity={0.85}>
          <CheckCircle color={Colors.brand.green} size={18} />
        </TouchableOpacity>
      </View>

      {/* Context banner — shows handoff reason */}
      {session && (
        <LinearGradient colors={['rgba(244,145,109,0.15)', 'rgba(244,211,109,0.08)']} style={styles.infoBanner}>
          <Sparkles color={Colors.brand.oxfordBlue} size={16} />
          <ThemedText type="caption" style={styles.infoBannerText}>
            {session.handoffReason ?? 'Escalated by student'}
          </ThemedText>
        </LinearGradient>
      )}

      {/* ============ MESSAGES ============ */}
      <ScrollView
        ref={scrollRef}
        style={styles.messages}
        contentContainerStyle={styles.messagesContent}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
      >
        {messages.map((msg) => {
          if (msg.role === 'user') return <StudentBubble key={msg.id} message={msg} />;
          if (msg.role === 'admin') return <AdminBubble key={msg.id} message={msg} />;
          if (msg.role === 'system') return <SystemNote key={msg.id} message={msg} />;
          return <AiBubble key={msg.id} message={msg} />;
        })}
      </ScrollView>

      {/* ============ INPUT ============ */}
      <View style={styles.inputSection}>
        <View style={styles.inputRow}>
          <TextInput
            value={inputText}
            onChangeText={setInputText}
            placeholder="Reply as admin..."
            placeholderTextColor={Colors.brand.textMuted}
            style={styles.textInput}
            multiline maxLength={1000}
          />
          <TouchableOpacity
            style={[styles.sendBtn, !inputText.trim() && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!inputText.trim() || isSending}
          >
            <Image 
              source={SendChatButton} 
              style={{ width: 48, height: 48 }}
              resizeMode="cover" 
            />
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

// ---------------- Bubbles (from admin POV: student on LEFT, admin on RIGHT) ----------------
function AiBubble({ message }: { message: ChatMessage }) {
  return (
    <View style={styles.aiBubble}>
      <ThemedText style={styles.aiLabel}>LUMI AI</ThemedText>
      <ThemedText style={styles.aiText}>{message.content}</ThemedText>
    </View>
  );
}

function StudentBubble({ message }: { message: ChatMessage }) {
  return (
    <View style={styles.studentBubble}>
      <ThemedText style={styles.studentLabel}>STUDENT</ThemedText>
      <ThemedText style={styles.bubbleText}>{message.content}</ThemedText>
    </View>
  );
}

function AdminBubble({ message }: { message: ChatMessage }) {
  return (
    <View style={styles.adminBubbleWrapper}>
      <View style={styles.adminBubble}>
        <ThemedText style={styles.adminText}>{message.content}</ThemedText>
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
  container: { flex: 1, backgroundColor: Colors.brand.creamWhite },

  header: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    paddingTop: 56, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.md,
    backgroundColor: Colors.brand.stallionBlack,
  },
  backBtn: {
    width: 40, height: 40, backgroundColor: Colors.brand.yellow,
    borderRadius: Radius.sm, justifyContent: 'center', alignItems: 'center',
  },
  headerCenter: { flex: 1 },
  handoffLabel: { color: Colors.brand.yellow, letterSpacing: 1.5, fontSize: 12 },
  headerTitle: { color: Colors.brand.creamWhite },
  resolveBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(16,185,129,0.15)',
    borderWidth: 1, borderColor: Colors.brand.green,
    justifyContent: 'center', alignItems: 'center',
  },

  infoBanner: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm,
    borderBottomWidth: 1, borderBottomColor: Colors.brand.stallionBlack, backgroundColor: Colors.brand.yellow
  },
  infoBannerText: { color: Colors.brand.oxfordBlue, flex: 1, fontSize: 12, fontFamily: Fonts.bold },

  messages: { flex: 1, backgroundColor: Colors.brand.oxfordBlue },
  messagesContent: { padding: Spacing.lg, gap: Spacing.md },

  // AI bubble — white on dark bg, stallionBlack text
  aiBubble: {
    alignSelf: 'flex-start', backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl, borderBottomLeftRadius: 2,
    padding: Spacing.base, maxWidth: '88%',
    shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 }, elevation: 3,
  },
  aiLabel: { color: Colors.brand.stallionBlack, fontFamily: Fonts.heading, fontSize: 12, letterSpacing: 1, marginBottom: Spacing.xs },
  aiText: { color: Colors.brand.stallionBlack, fontFamily: Fonts.body, fontSize: 16, lineHeight: 20 },

  // Student bubble — yellow on dark bg, stallionBlack text
  studentBubble: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.brand.yellow,
    borderRadius: Radius.xl, borderBottomLeftRadius: 2,
    padding: Spacing.base, maxWidth: '88%',
  },
  studentLabel: { color: Colors.brand.stallionBlack, fontFamily: Fonts.heading, fontSize: 12, letterSpacing: 1, marginBottom: Spacing.xs },
  bubbleText: { color: Colors.brand.stallionBlack, fontFamily: Fonts.body, fontSize: 16, lineHeight: 20 },

  // Admin's own messages — coral bubble, stallionBlack text, right-aligned
  adminBubbleWrapper: { alignSelf: 'flex-end', maxWidth: '88%' },
  adminBubble: {
    backgroundColor: '#00172E',
    borderRadius: Radius.xl, borderBottomRightRadius: 2,
    padding: Spacing.base,
  },
  adminText: { color: Colors.brand.creamWhite, fontFamily: Fonts.body, fontSize: 16, lineHeight: 20 },

  systemNote: {
    alignSelf: 'center', backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: Radius.pill, paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs,
  },
  systemText: { color: Colors.brand.creamWhite, opacity: 0.6, fontSize: 11, fontFamily: Fonts.functional },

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

});