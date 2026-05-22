// =============================================================================
// STUDENT CHATS — session history
// Filters: Chats (all) · Pinned · Starred · Category · Admin Handoffs
// Categories are auto-derived from the chat sessions, not student-created,
// so students don't need to manage a taxonomy.
// =============================================================================

import React, { useMemo, useState, useCallback } from 'react';
import {
  StyleSheet, View, TextInput, TouchableOpacity, ScrollView, FlatList, Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Search, Sparkles, Pin, Star, MessageCircle, UserCheck } from 'lucide-react-native';
import { useRouter, useFocusEffect } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import * as ChatService from '@/services/chat.service';
import { useAuth } from '@/contexts/AuthContext';
import type { ChatSession } from '@/types';

import ChatIcon from '@/assets/icons/Home-Ai-Chat-Logo.png';
import BlobGradient from '@/assets/icons/Blob-radial-gradient.png';

// Custom start-chat button SVG — contains its own shape, colors, and text
import StartChatButton from '@/assets/icons/start-chat-button.png';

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
        colors={[ Colors.brand.oxfordBlue, '#00172E']}
        start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
        style={styles.heroBanner}
      >

      <View style={styles.glowSphere}>
        <Image 
              source={BlobGradient} 
              style={styles.glowImage} 
              resizeMode="cover" 
            />
        </View>

          <ThemedText type="sectionHeader" style={styles.heroTitle}>
            Start a new chat
          </ThemedText>
        <View style={styles.heroContent}>
          <ThemedText type="sectionHeader" style={styles.heroTitle}>
              With 
              <Image 
              source={ChatIcon} 
              style={styles.chatIcon}
              resizeMode="contain" 
            /> 
              LUMI{' '}
            <ThemedText type="sectionHeader" style={styles.heroAccent}>AI</ThemedText>
          </ThemedText>
          <TouchableOpacity
            onPress={() => router.push('/chat-session')}
            activeOpacity={0.85}
          >
            <Image 
              source={StartChatButton} 
              resizeMode="cover" 
            />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* ============ HISTORY PANEL ============
          Structure: flex column
          - historyHeader     → fixed height
          - tagScroll         → fixed height (flexShrink: 0)
          - subTagScroll      → fixed height when visible (flexShrink: 0)
          - FlatList          → flex: 1 → fills ALL remaining space
          This prevents FlatList from overflowing through the tag rows.
      ============================================ */}
      <View style={styles.historySection}>

        {/* Header row — fixed */}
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

        {/* Primary filter pills — fixed height, never scrolls vertically */}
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

        {/* Secondary category chips — fixed height when visible, gone when not */}
        {activeFilter === 'category' && categories.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.subTagContent}
            style={styles.subTagScroll}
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

        {/* Chat grid — flex: 1 so it takes ONLY the remaining space below tags */}
        <FlatList
          data={pairs}
          keyExtractor={(_, i) => String(i)}
          contentContainerStyle={styles.gridContent}
          showsVerticalScrollIndicator={false}
          style={styles.gridList}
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

  glowSphere: {
    position: 'absolute', top: -230, right: 120,
    width: 500, height: 500, borderRadius: 80,
  },
  glowSphereContainer: {
    position: 'absolute', 
    top: -40, 
    right: -40,
    width: 200, // Make this larger for a better ambient effect
    height: 200,
    overflow: 'visible', // Ensure the glow doesn't get clipped harshly
  },
  glowImage: {
    width: '100%',
    height: '100%'
  },

  // Hero — taller to give the title + button more breathing room
  heroBanner: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xs + Spacing.xl,   // generous top for status bar + title
    paddingBottom: Spacing.xxxl + Spacing.xxxl, // extra bottom so panel overlap looks intentional
    overflow: 'hidden',
  },
  // Blob layer — position SVGs here with absolute positioning
  // Usage: <SvgBlob style={[styles.blob, { top: -40, right: -60 }]} />
  blob: { position: 'absolute' },
  heroContent: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'flex-end', gap: Spacing.md,
  },
  chatIcon: { width: 90, height: 90, marginHorizontal: -15, marginVertical: -30 }, // Explicit size for PNG icon
  heroTitle: { color: Colors.brand.creamWhite, fontSize: 40, lineHeight: 48, fontFamily: Fonts.display },
  heroAccent: { color: Colors.brand.yellow, fontSize: 40, lineHeight: 48, fontFamily: Fonts.display },

  // History panel — flex column so children stack predictably
  // The negative marginTop pulls it over the hero visually only
  historySection: {
    flex: 1,                              // fills all space below the hero
    backgroundColor: Colors.brand.oxfordBlue,
    marginTop: -(Spacing.xxxl + Spacing.xl),
    borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl,
    paddingTop: Spacing.xl, paddingHorizontal: Spacing.lg,
    overflow: 'hidden',                   // clips content to rounded corners
  },
  historyHeader: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: Spacing.md,
    flexShrink: 0,                        // never shrinks — always fully visible
  },
  historyTitle: { color: Colors.brand.creamWhite },
  searchBar: {
    flexDirection: 'row', backgroundColor: '#00172E',
    borderRadius: Radius.pill, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    alignItems: 'center', gap: Spacing.sm, flex: 1, marginLeft: Spacing.base,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },
  searchInput: { flex: 1, color: Colors.brand.creamWhite, fontFamily: Fonts.functional, fontSize: 13 },

  // Primary filter pills — fixed height, never participates in flex stretching
  tagScroll: {
    flexGrow: 0,                          // critical: prevents scroll from growing
    flexShrink: 0,                        // never shrinks away
    marginBottom: Spacing.xs,
    height: 44,                           // explicit height = 36px pill + 8px margin room
  },
  tagContent: { gap: Spacing.sm, paddingRight: Spacing.lg, alignItems: 'center' },
  filterTag: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.xs,
    paddingHorizontal: Spacing.base,
    height: 36,
    borderRadius: Radius.pill, backgroundColor: '#00172E',
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },
  filterTagActive: { backgroundColor: Colors.brand.yellow, borderColor: Colors.brand.yellow },
  filterTagText: {
    color: Colors.brand.creamWhite, fontSize: 13,
    lineHeight: 16,
    fontFamily: Fonts.body,
  },
  filterTagTextActive: {
    color: '#00172E', fontSize: 13,
    lineHeight: 16,
    fontFamily: Fonts.heading,
  },

  // Sub-category pills — same pattern, fixed height so appearance never shifts layout
  subTagScroll: {
    flexGrow: 0,                          // prevents growing into the grid space
    flexShrink: 0,                        // keeps its space when visible
    height: 40,                           // 28px pill + 12px breathing room
    marginBottom: Spacing.sm,
  },
  subTagContent: { gap: Spacing.xs, paddingRight: Spacing.lg, alignItems: 'center' },
  subTag: {
    paddingHorizontal: Spacing.md,
    height: 28,
    justifyContent: 'center',
    borderRadius: Radius.pill, borderWidth: 1,
    borderColor: Colors.brand.coral, backgroundColor: 'transparent',
  },
  subTagActive: { backgroundColor: Colors.brand.coral },
  subTagText: {
    color: Colors.brand.coral, fontSize: 12,
    lineHeight: 14,
    fontFamily: Fonts.body,
  },
  subTagTextActive: {
    color: '#00172E', fontSize: 12,
    lineHeight: 14,
    fontFamily: Fonts.heading,
  },

  // Grid — flex: 1 means "take all remaining vertical space after tags"
  // This is the key fix: FlatList is now bounded and scrolls within its space
  gridList: { flex: 1 },
  gridContent: { gap: Spacing.md, marginTop: Spacing.base, paddingBottom: Spacing.xl },
  gridRow: { flexDirection: 'row', gap: Spacing.md },
  chatCard: {
    flex: 1, backgroundColor: '#00172E',
    borderRadius: Radius.xl, padding: Spacing.base,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,  // yellow at 25% via theme
    minHeight: 160, position: 'relative', overflow: 'hidden',
  },
  chatCardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: Spacing.xs },
  chatCardIcons: { flexDirection: 'row', gap: Spacing.xs },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.brand.yellow },
  chatTitle: { color: Colors.brand.yellow, fontSize: 14, marginBottom: Spacing.sm },
  chatPreview: { color: Colors.brand.creamWhite, flex: 1, lineHeight: 18 },
  chatMeta: {
    marginTop: Spacing.sm, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center',
  },
  handoffTag: {
    color: Colors.brand.coral, fontSize: 10,
    fontFamily: Fonts.heading, letterSpacing: 1,
  },
  chatTime: { color: Colors.brand.creamWhite, fontSize: 11, fontFamily: Fonts.functional },
  emptySlot: { flex: 1 },

  emptyState: { padding: Spacing.xxl, alignItems: 'center' },
  emptyText: { color: Colors.brand.creamWhite },
});