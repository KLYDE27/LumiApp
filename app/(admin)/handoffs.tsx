// =============================================================================
// ADMIN HANDOFFS — full list of urgent handoffs
// Reached from the dashboard's Urgent Handoffs card or "See all" link.
// =============================================================================

import React, { useEffect, useState } from 'react';
import { StyleSheet, View, TouchableOpacity, FlatList } from 'react-native';
import { ArrowLeft, ChevronRight, UserCheck } from 'lucide-react-native';
import { useRouter, Stack } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import * as ChatService from '@/services/chat.service';
import { useAuth } from '@/contexts/AuthContext';
import type { ChatSession } from '@/types';

export default function HandoffsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [sessions, setSessions] = useState<ChatSession[]>([]);

  useEffect(() => {
    ChatService.getHandoffSessions(user?.id).then(setSessions);
  }, [user?.id]);

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <ArrowLeft color={Colors.brand.stallionBlack} size={20} />
        </TouchableOpacity>
        <ThemedText type="sectionHeader" style={styles.headerTitle}>
          Urgent{' '}
          <ThemedText type="sectionHeader" style={{ color: Colors.brand.red }}>Handoffs</ThemedText>
        </ThemedText>
        <View style={{ width: 40 }} />
      </View>

      <ThemedText type="caption" style={styles.subtitle}>
        {sessions.length} question{sessions.length === 1 ? '' : 's'} awaiting human review.
      </ThemedText>

      <FlatList
        data={sessions}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ height: Spacing.md }} />}
        ListEmptyComponent={
          <ThemedText type="body" style={styles.emptyText}>
            Queue is clear! No urgent handoffs right now.
          </ThemedText>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            activeOpacity={0.85}
            onPress={() =>
              router.push({
                pathname: '/admin-chat-session',
                params: { chatId: item.id },
              })
            }
          >
            <View style={styles.cardHeader}>
              <View style={styles.titleRow}>
                <UserCheck color={Colors.brand.coral} size={16} />
                <ThemedText type="defaultSemiBold" style={styles.title} numberOfLines={1}>
                  {item.title}
                </ThemedText>
              </View>
              <ChevronRight color={Colors.brand.yellow} size={20} />
            </View>
            <ThemedText type="body" style={styles.preview} numberOfLines={2}>
              {item.preview}
            </ThemedText>
            {item.handoffReason && (
              <ThemedText type="caption" style={styles.reason}>
                Reason: {item.handoffReason}
              </ThemedText>
            )}
            <View style={styles.meta}>
              <ThemedText type="caption" style={styles.time}>
                {formatRelative(item.lastMessageAt)}
              </ThemedText>
              {item.handoffAdminId === user?.id && (
                <ThemedText style={styles.mineTag}>CLAIMED BY YOU</ThemedText>
              )}
              {!item.handoffAdminId && (
                <ThemedText style={styles.unclaimedTag}>UNCLAIMED</ThemedText>
              )}
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.brand.oxfordBlue },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 56, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.base,
    backgroundColor: Colors.brand.stallionBlack,
  },
  backBtn: {
    width: 40, height: 40, backgroundColor: Colors.brand.yellow,
    borderRadius: Radius.sm, justifyContent: 'center', alignItems: 'center',
  },
  headerTitle: { color: Colors.brand.creamWhite },
  subtitle: {
    color: Colors.brand.textMuted, paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.base, paddingBottom: Spacing.sm,
  },

  listContent: { padding: Spacing.lg, paddingTop: Spacing.base, paddingBottom: Spacing.xxxl },
  card: {
    backgroundColor: Colors.brand.stallionBlack,
    borderRadius: Radius.xl, padding: Spacing.base,
    borderWidth: 1, borderColor: Colors.brand.red,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.xs },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flex: 1 },
  title: { color: Colors.brand.yellow, fontSize: 14, flex: 1 },
  preview: { color: Colors.brand.creamWhite, lineHeight: 19 },
  reason: {
    color: Colors.brand.yellow, marginTop: Spacing.xs,
    fontStyle: 'italic', fontSize: 12,
  },
  meta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Spacing.sm },
  time: { color: Colors.brand.textMuted, fontFamily: Fonts.functional },
  mineTag: { color: Colors.brand.green, fontSize: 10, fontFamily: Fonts.heading, letterSpacing: 1 },
  unclaimedTag: { color: Colors.brand.red, fontSize: 10, fontFamily: Fonts.heading, letterSpacing: 1 },

  emptyText: { color: Colors.brand.textMuted, textAlign: 'center', paddingVertical: Spacing.xxl },
});
