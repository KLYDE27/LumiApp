// =============================================================================
// ADMIN CHATS — list of all handoff sessions
// - Filter: All / Mine / Unclaimed
// - Tapping a row opens /admin-chat-session for takeover
// =============================================================================

import React, { useEffect, useMemo, useState } from 'react';
import {
  StyleSheet, View, ScrollView, TouchableOpacity, TextInput, FlatList,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Search, ChevronRight, UserCheck } from 'lucide-react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import * as ChatService from '@/services/chat.service';
import { useAuth } from '@/contexts/AuthContext';
import type { ChatSession } from '@/types';

type AdminFilter = 'all' | 'mine' | 'unclaimed';

const FILTERS: { id: AdminFilter; label: string }[] = [
  { id: 'all', label: 'All Handoffs' },
  { id: 'mine', label: 'Mine' },
  { id: 'unclaimed', label: 'Unclaimed' },
];

export default function AdminChatsScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [filter, setFilter] = useState<AdminFilter>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    ChatService.getHandoffSessions(user?.id).then(setSessions);
  }, [user?.id]);

  const visible = useMemo(() => {
    let list = sessions;
    if (filter === 'mine') list = list.filter((s) => s.handoffAdminId === user?.id);
    if (filter === 'unclaimed') list = list.filter((s) => !s.handoffAdminId);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (s) => s.title.toLowerCase().includes(q) || s.preview.toLowerCase().includes(q)
      );
    }
    return list;
  }, [sessions, filter, search, user?.id]);

  return (
    <View style={styles.container}>

      {/* ============ HERO ============ */}
      <View style={styles.heroBanner}>
        <ThemedText type="sectionHeader" style={styles.heroTitle}>
          Handoff{' '}
          <ThemedText type="sectionHeader" style={styles.heroAccent}>Queue</ThemedText>
        </ThemedText>
        <ThemedText type="body" style={styles.heroSubtitle}>
          Student questions that need a human answer
        </ThemedText>
      </View>

      {/* ============ SEARCH + FILTERS ============ */}
      <View style={styles.controls}>
        <View style={styles.searchBar}>
          <Search color={Colors.brand.textMuted} size={18} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search chats..."
            placeholderTextColor={Colors.brand.textMuted}
            style={styles.searchInput}
          />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
          style={{ flexGrow: 0 }}
        >
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <TouchableOpacity
                key={f.id}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setFilter(f.id)}
              >
                <ThemedText style={[styles.filterChipText, active && { color: Colors.brand.stallionBlack }]}>
                  {f.label}
                </ThemedText>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* ============ LIST ============ */}
      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ height: Spacing.md }} />}
        ListEmptyComponent={
          <ThemedText type="body" style={styles.emptyText}>
            No handoffs match this filter.
          </ThemedText>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.handoffCard}
            activeOpacity={0.85}
            onPress={() =>
              router.push({
                pathname: '/admin-chat-session',
                params: { chatId: item.id },
              })
            }
          >
            <View style={styles.handoffTop}>
              <View style={styles.handoffTitleRow}>
                <UserCheck color={Colors.brand.coral} size={14} />
                <ThemedText type="defaultSemiBold" style={styles.handoffTitle} numberOfLines={1}>
                  {item.title}
                </ThemedText>
              </View>
              <ChevronRight color={Colors.brand.yellow} size={20} />
            </View>
            <ThemedText type="body" style={styles.handoffPreview} numberOfLines={2}>
              {item.preview}
            </ThemedText>
            <View style={styles.handoffMeta}>
              {item.handoffAdminId === user?.id && (
                <View style={[styles.mineBadge]}>
                  <ThemedText style={styles.mineText}>Claimed by you</ThemedText>
                </View>
              )}
              {!item.handoffAdminId && (
                <View style={[styles.unclaimedBadge]}>
                  <ThemedText style={styles.unclaimedText}>Unclaimed</ThemedText>
                </View>
              )}
              <ThemedText type="caption" style={styles.handoffTime}>
                {formatRelative(item.lastMessageAt)}
              </ThemedText>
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
  heroBanner: {
    paddingHorizontal: Spacing.lg, paddingTop: Spacing.xl,
    paddingBottom: Spacing.xs, overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center'
  },
  glowSphere: {
    position: 'absolute', top: -30, right: -30,
    width: 160, height: 160, borderRadius: 80,
    backgroundColor: Colors.brand.coral, opacity: 0.2,
  },
  heroTitle: { color: Colors.brand.creamWhite, fontSize: 32, lineHeight: 34 },
  heroAccent: { color: Colors.brand.yellow, fontSize: 32 },
  heroSubtitle: { fontSize: 16, color: Colors.brand.creamWhite, marginTop: Spacing.sm},

  controls: { padding: Spacing.lg, paddingTop: Spacing.xs, gap: Spacing.sm },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: '#00172E',
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.base,
    borderRadius: Radius.pill, borderWidth: 1, borderColor: Colors.brand.cardBorder,
    marginVertical: Spacing.xs
  },
  searchInput: { flex: 1, color: Colors.brand.creamWhite, fontFamily: Fonts.body, fontSize: 14 },
  filterRow: { gap: Spacing.sm, marginBottom: Spacing.xxs },
  filterChip: {
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    backgroundColor: '#00172E',
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },
  filterChipActive: { backgroundColor: Colors.brand.yellow, borderColor: Colors.brand.yellow},
  filterChipText: { color: Colors.brand.creamWhite, fontFamily: Fonts.heading, fontSize: 13, lineHeight: 16},

  listContent: { padding: Spacing.lg, paddingBottom: Spacing.xxxl, marginTop: -Spacing.lg },
  handoffCard: {
    backgroundColor: '#00172E',
    borderRadius: Radius.xl, padding: Spacing.base,
    borderWidth: 1, borderColor: Colors.brand.red,
  },
  handoffTop: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: Spacing.xs,
  },
  handoffTitleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, flex: 1 },
  handoffTitle: { color: Colors.brand.yellow, fontSize: 14, flex: 1 },
  handoffPreview: { color: Colors.brand.creamWhite, lineHeight: 18 },
  handoffMeta: {
    flexDirection: 'row', alignItems: 'center',
    gap: Spacing.sm, marginTop: Spacing.sm, flexWrap: 'wrap',
  },
  mineBadge: {
    backgroundColor: 'rgba(16,185,129,0.15)',
    paddingHorizontal: Spacing.sm, paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  mineText: { color: Colors.brand.green, fontSize: 10, fontFamily: Fonts.heading },
  unclaimedBadge: {
    backgroundColor: 'rgba(212,36,89,0.15)',
    paddingHorizontal: Spacing.sm, paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  unclaimedText: { color: Colors.brand.red, fontSize: 10, fontFamily: Fonts.heading },
  handoffTime: { color: Colors.brand.textMuted, marginLeft: 'auto' },

  emptyText: { color: Colors.brand.textMuted, textAlign: 'center', paddingVertical: Spacing.xxl },
});
