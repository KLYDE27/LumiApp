// =============================================================================
// ADMIN PENDING APPROVALS
// Filtered to contributions with status='pending'.
// Admin taps a card → routes to /(admin)/share (main review hub).
// (In a future iteration we could pre-open the review modal via a query param.)
// =============================================================================

import React, { useEffect, useState } from 'react';
import { StyleSheet, View, TouchableOpacity, FlatList } from 'react-native';
import { ArrowLeft, ChevronsRight } from 'lucide-react-native';
import { useRouter, Stack } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import * as KnowledgeService from '@/services/knowledge.service';
import type { Contribution } from '@/types';

export default function PendingApprovalsScreen() {
  const router = useRouter();
  const [items, setItems] = useState<Contribution[]>([]);

  useEffect(() => {
    KnowledgeService.getContributions({ status: 'pending' }).then(setItems);
  }, []);

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <ArrowLeft color={Colors.brand.stallionBlack} size={20} />
        </TouchableOpacity>
        <ThemedText type="sectionHeader" style={styles.headerTitle}>
          <ThemedText type="sectionHeader" style={{ color: Colors.brand.yellow }}>Pending </ThemedText>
          Approval
        </ThemedText>
        <View style={{ width: 40 }} />
      </View>

      <ThemedText type="caption" style={styles.subtitle}>
        {items.length} contribution{items.length === 1 ? '' : 's'} awaiting your review.
        Tap any to review in the Knowledge Management hub.
      </ThemedText>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ height: Spacing.md }} />}
        ListEmptyComponent={
          <ThemedText type="body" style={styles.emptyText}>
            All caught up! Nothing pending review.
          </ThemedText>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            activeOpacity={0.85}
            onPress={() => router.push('/(admin)/share')}
          >
            <View style={styles.cardHeader}>
              <ThemedText type="defaultSemiBold" style={styles.status}>
                Pending Approval
              </ThemedText>
              <ChevronsRight color={Colors.brand.yellow} size={22} />
            </View>
            <ThemedText type="body" style={styles.content} numberOfLines={3}>
              {item.content}
            </ThemedText>
            <View style={styles.meta}>
              <ThemedText type="caption" style={styles.metaText}>
                {item.userName ?? 'Anonymous'} · {item.category}
                {item.subject ? ` · ${item.subject}` : ''}
              </ThemedText>
              <ThemedText type="caption" style={styles.metaText}>
                {formatRelative(item.submittedAt)}
              </ThemedText>
            </View>
            {item.attachments.length > 0 && (
              <ThemedText type="caption" style={styles.attachBadge}>
                📎 {item.attachments.length} attachment{item.attachments.length > 1 ? 's' : ''} · +50 Sparks bonus
              </ThemedText>
            )}
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days < 1) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.brand.oxfordBlue },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 56, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.md,
    backgroundColor: Colors.brand.stallionBlack,
  },
  backBtn: {
    width: 40, height: 40, backgroundColor: Colors.brand.yellow,
    borderRadius: Radius.sm, justifyContent: 'center', alignItems: 'center',
  },
  headerTitle: { color: Colors.brand.creamWhite },
  subtitle: {
    color: Colors.brand.textMuted, paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg, paddingBottom: Spacing.sm,
  },
  listContent: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  card: {
    backgroundColor: Colors.brand.stallionBlack,
    borderRadius: Radius.xl, padding: Spacing.base,
    borderWidth: 1, borderColor: Colors.brand.yellow,
  },
  cardHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: Spacing.xs,
  },
  status: { color: Colors.brand.yellow, fontSize: 14 },
  content: { color: Colors.brand.creamWhite, lineHeight: 20 },
  meta: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginTop: Spacing.sm, flexWrap: 'wrap', gap: Spacing.xs,
  },
  metaText: { color: Colors.brand.textMuted, fontFamily: Fonts.functional },
  attachBadge: {
    color: Colors.brand.coral, marginTop: Spacing.xs,
    fontFamily: Fonts.functional, fontSize: 11,
  },
  emptyText: { color: Colors.brand.textMuted, textAlign: 'center', paddingVertical: Spacing.xxl },
});
