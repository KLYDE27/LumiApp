// =============================================================================
// STUDENT CHATS — session history
// Filters: Chats (all) · Pinned · Starred · Category · Admin Handoffs
// Categories are auto-derived from the chat sessions, not student-created,
// so students don't need to manage a taxonomy.
// =============================================================================

import React, { useMemo, useState, useCallback } from 'react';
import {
  StyleSheet, View, TextInput, TouchableOpacity, ScrollView, FlatList,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Search, Sparkles, Pin, Star, MessageCircle, UserCheck } from 'lucide-react-native';
import { useRouter, useFocusEffect } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import * as ChatService from '@/services/chat.service';
import { useAuth } from '@/contexts/AuthContext';
import type { ChatSession } from '@/types';

import StartChatButton from '@/assets/icons/Start-chat-button.svg';


// -----------------------------------------------------------------------------
// Filter definitions. `categoryId` is a special sentinel; when the user picks
// "Category" we surface a secondary chip row from the actual categories on
// loaded sessions.
// -----------------------------------------------------------------------------
type FilterId = 'all' | 'pinned' | 'starred' | 'category' | 'handoff';

const FILTERS: { id: FilterId; label: string; icon: React.ReactNode }[] = [
  { id: 'all',      label: 'Chats',         icon: <MessageCircle size={14} color={Colors.brand.creamWhite} /> },
  { id: 'pinned',   label: 'Pinned',        icon: <Pin size={14} color={Colors.brand.creamWhite} /> },
  { id: 'starred',  label: 'Starred',       icon: <Star size={14} color={Colors.brand.creamWhite} /> },
  { id: 'category', label: 'Category',      icon: <Sparkles size={14} color={Colors.brand.creamWhite} /> },
  { id: 'handoff',  label: 'Admin Handoffs',icon: <UserCheck size={14} color={Colors.brand.creamWhite} /> },
];

export default function ChatsScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeFilter, setActiveFilter] = useState<FilterId>('all');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Reload sessions EVERY time this tab is focused (catches newly created chats)
  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      ChatService.getSessionsForUser(user.id).then(setSessions);
    }, [user?.id])
  );

  // Unique categories in user's sessions — populated by the backend when real
  const categories = useMemo(() => {
    const set = new Set<string>();
    sessions.forEach((s) => s.category && set.add(s.category));
    return Array.from(set);
  }, [sessions]);

  // Apply filter + search
  const visibleSessions = useMemo(() => {
    let list = sessions;

    switch (activeFilter) {
      case 'pinned':   list = list.filter((s) => s.isPinned); break;
      case 'starred':  list = list.filter((s) => s.isStarred); break;
      case 'handoff':  list = list.filter((s) => s.isHandoff); break;
      case 'category':
        if (selectedCategory) list = list.filter((s) => s.category === selectedCategory);
        break;
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (s) => s.title.toLowerCase().includes(q) || s.preview.toLowerCase().includes(q)
      );
    }
    return list;
  }, [sessions, activeFilter, selectedCategory, search]);

  // Group into 2-column grid
  const pairs = useMemo(() => {
    const out: ChatSession[][] = [];
    for (let i = 0; i < visibleSessions.length; i += 2) {
      out.push(visibleSessions.slice(i, i + 2));
    }
    return out;
  }, [visibleSessions]);

  return (
    <View style={styles.container}>
      {/* ============ HERO ============ */}
      <LinearGradient
        colors={['#F4916D', '#F4D36D', '#1A2E40']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={styles.heroBanner}
      >
        <View style={styles.heroContent}>
          <ThemedText type="sectionHeader" style={styles.heroTitle}>
            Start a new chat{'\n'}With{' '}
            <ThemedText type="sectionHeader" style={styles.heroAccent}>LUMI AI</ThemedText>
          </ThemedText>
          <TouchableOpacity
            onPress={() => router.push('/chat-session')}
            activeOpacity={0.85}
          >
            <StartChatButton width={140} height={48} />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* ============ HISTORY PANEL ============ */}
      <View style={styles.historySection}>
        <View style={styles.historyHeader}>
          <ThemedText type="sectionHeader" style={styles.historyTitle}>History</ThemedText>
          <View style={styles.searchBar}>
            <TextInput
              value={search} onChangeText={setSearch}
              placeholder="Search ..." placeholderTextColor={Colors.brand.textMuted}
              style={styles.searchInput}
            />
            <Search color={Colors.brand.textMuted} size={18} />
          </View>
        </View>

        {/* Primary filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tagContent}
          style={styles.tagScroll}
        >
          {FILTERS.map((f) => {
            const active = activeFilter === f.id;
            return (
              <TouchableOpacity
                key={f.id}
                style={[styles.filterTag, active && styles.filterTagActive]}
                onPress={() => {
                  setActiveFilter(f.id);
                  if (f.id !== 'category') setSelectedCategory(null);
                }}
              >
                {React.cloneElement(f.icon as any, {
                  color: active ? Colors.brand.stallionBlack : Colors.brand.creamWhite,
                })}
                <ThemedText style={[styles.filterTagText, active && styles.filterTagTextActive]}>
                  {f.label}
                </ThemedText>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Secondary category chips when Category filter is active */}
        {activeFilter === 'category' && categories.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.subTagContent}
          >
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.subTag, active && styles.subTagActive]}
                  onPress={() => setSelectedCategory(active ? null : cat)}
                >
                  <ThemedText style={[styles.subTagText, active && styles.subTagTextActive]}>
                    {cat}
                  </ThemedText>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Chat grid */}
        <FlatList
          data={pairs}
          keyExtractor={(_, i) => String(i)}
          contentContainerStyle={styles.gridContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <ThemedText type="body" style={styles.emptyText}>
                No chats match this filter.
              </ThemedText>
            </View>
          }
          renderItem={({ item: pair }) => (
            <View style={styles.gridRow}>
              {pair.map((chat) => (
                <ChatCard
                  key={chat.id}
                  chat={chat}
                  onPress={() =>
                    router.push({
                      pathname: '/chat-session',
                      params: { chatId: chat.id },
                    })
                  }
                />
              ))}
              {pair.length === 1 && <View style={styles.emptySlot} />}
            </View>
          )}
        />
      </View>
    </View>
  );
}

// ---------------- Chat card ----------------
function ChatCard({ chat, onPress }: { chat: ChatSession; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.chatCard} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.chatCardHeader}>
        <View style={styles.chatCardIcons}>
          {chat.isPinned && <Pin color={Colors.brand.yellow} size={12} />}
          {chat.isStarred && <Star color={Colors.brand.yellow} size={12} />}
          {chat.isHandoff && <UserCheck color={Colors.brand.coral} size={12} />}
        </View>
        {chat.unreadCount > 0 && <View style={styles.unreadDot} />}
      </View>

      <ThemedText type="defaultSemiBold" style={styles.chatTitle} numberOfLines={2}>
        {chat.title}
      </ThemedText>
      <ThemedText type="caption" style={styles.chatPreview} numberOfLines={3}>
        {chat.preview}
      </ThemedText>
      <View style={styles.chatMeta}>
        {chat.isHandoff && (
          <ThemedText style={styles.handoffTag}>ADMIN</ThemedText>
        )}
        <ThemedText style={styles.chatTime}>{formatRelative(chat.lastMessageAt)}</ThemedText>
      </View>
    </TouchableOpacity>
  );
}

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return `${Math.floor(days / 7)}w ago`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.brand.oxfordBlue },

  // Hero
  heroBanner: {
    paddingHorizontal: Spacing.lg, paddingTop: Spacing.xl,
    paddingBottom: Spacing.xxl + Spacing.md,
  },
  heroContent: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'flex-end', gap: Spacing.md,
  },
  heroTitle: { color: Colors.brand.creamWhite, fontSize: 22, lineHeight: 30 },
  heroAccent: { color: Colors.brand.yellow, fontSize: 22, fontFamily: Fonts.heading },
  startChatBtn: {
    flexDirection: 'row', backgroundColor: Colors.brand.yellow,
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.pill, alignItems: 'center', gap: Spacing.sm,
  },
  startChatText: { color: Colors.brand.stallionBlack, fontFamily: Fonts.heading, fontSize: 13 },
  startChatIcon: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: Colors.brand.coral,
    justifyContent: 'center', alignItems: 'center',
  },

  // History panel
  historySection: {
    flex: 1, backgroundColor: Colors.brand.oxfordBlue,
    marginTop: -Spacing.lg,
    borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl,
    paddingTop: Spacing.xl, paddingHorizontal: Spacing.lg,
  },
  historyHeader: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: Spacing.md,
  },
  historyTitle: { color: Colors.brand.creamWhite },
  searchBar: {
    flexDirection: 'row', backgroundColor: Colors.brand.stallionBlack,
    borderRadius: Radius.pill, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    alignItems: 'center', gap: Spacing.sm, flex: 1, marginLeft: Spacing.base,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },
  searchInput: { flex: 1, color: Colors.brand.creamWhite, fontFamily: Fonts.functional, fontSize: 13 },

  // Filter tags
  tagScroll: { marginBottom: Spacing.base, flexGrow: 0 },
  tagContent: { gap: Spacing.sm, paddingRight: Spacing.lg },
  filterTag: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.xs,
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm,
    borderRadius: Radius.pill, backgroundColor: Colors.brand.stallionBlack,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },
  filterTagActive: { backgroundColor: Colors.brand.yellow, borderColor: Colors.brand.yellow },
  filterTagText: { color: Colors.brand.creamWhite, fontFamily: Fonts.body, fontSize: 13 },
  filterTagTextActive: { color: Colors.brand.stallionBlack, fontFamily: Fonts.heading },

  // Sub (category) tags
  subTagContent: { gap: Spacing.xs, paddingRight: Spacing.lg, paddingBottom: Spacing.sm },
  subTag: {
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs,
    borderRadius: Radius.pill, borderWidth: 1,
    borderColor: Colors.brand.coral, backgroundColor: 'transparent',
  },
  subTagActive: { backgroundColor: Colors.brand.coral },
  subTagText: { color: Colors.brand.coral, fontFamily: Fonts.body, fontSize: 12 },
  subTagTextActive: { color: Colors.brand.stallionBlack, fontFamily: Fonts.heading },

  // Grid
  gridContent: { gap: Spacing.md, paddingBottom: Spacing.xxxl },
  gridRow: { flexDirection: 'row', gap: Spacing.md },
  chatCard: {
    flex: 1, backgroundColor: Colors.brand.stallionBlack,
    borderRadius: Radius.xl, padding: Spacing.base,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
    minHeight: 160, position: 'relative', overflow: 'hidden',
  },
  chatCardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: Spacing.xs },
  chatCardIcons: { flexDirection: 'row', gap: Spacing.xs },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.brand.yellow },
  chatTitle: { color: Colors.brand.yellow, fontSize: 14, marginBottom: Spacing.sm },
  chatPreview: { color: Colors.brand.textMuted, flex: 1, lineHeight: 18 },
  chatMeta: {
    marginTop: Spacing.sm, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center',
  },
  handoffTag: {
    color: Colors.brand.coral, fontSize: 10,
    fontFamily: Fonts.heading, letterSpacing: 1,
  },
  chatTime: { color: Colors.brand.textMuted, fontSize: 11, fontFamily: Fonts.functional },
  emptySlot: { flex: 1 },

  emptyState: { padding: Spacing.xxl, alignItems: 'center' },
  emptyText: { color: Colors.brand.textMuted },
});