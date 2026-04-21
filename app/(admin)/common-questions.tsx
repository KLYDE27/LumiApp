// =============================================================================
// ADMIN COMMON QUESTIONS — ranked analytics
// Shows the most frequently asked questions, ranked by askedCount.
// Lets admin see what students are struggling with → decide which FAQs to
// author or which documents to upload.
// =============================================================================

import React, { useEffect, useState } from 'react';
import { StyleSheet, View, TouchableOpacity, FlatList } from 'react-native';
import { ArrowLeft, TrendingUp } from 'lucide-react-native';
import { useRouter, Stack } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import * as DashboardService from '@/services/dashboard.service';
import type { CommonQuestion } from '@/types';

export default function CommonQuestionsScreen() {
  const router = useRouter();
  const [questions, setQuestions] = useState<CommonQuestion[]>([]);

  useEffect(() => {
    DashboardService.getCommonQuestions(50).then(setQuestions);
  }, []);

  const totalAsks = questions.reduce((sum, q) => sum + q.askedCount, 0);

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <ArrowLeft color={Colors.brand.stallionBlack} size={20} />
        </TouchableOpacity>
        <ThemedText type="sectionHeader" style={styles.headerTitle}>
          <ThemedText type="sectionHeader" style={{ color: Colors.brand.yellow }}>Common </ThemedText>
          Questions
        </ThemedText>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <TrendingUp color={Colors.brand.yellow} size={20} />
          <View>
            <ThemedText type="defaultSemiBold" style={styles.summaryValue}>
              {totalAsks.toLocaleString()}
            </ThemedText>
            <ThemedText type="caption" style={styles.summaryLabel}>Total questions this period</ThemedText>
          </View>
        </View>
      </View>

      <FlatList
        data={questions}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ height: Spacing.sm }} />}
        ListEmptyComponent={
          <ThemedText type="body" style={styles.emptyText}>
            No questions tracked yet.
          </ThemedText>
        }
        renderItem={({ item, index }) => (
          <View style={styles.row}>
            <View style={styles.rankBadge}>
              <ThemedText style={styles.rankText}>#{index + 1}</ThemedText>
            </View>
            <View style={{ flex: 1 }}>
              <ThemedText type="defaultSemiBold" style={styles.question} numberOfLines={2}>
                {item.question}
              </ThemedText>
              <View style={styles.rowMeta}>
                <ThemedText type="caption" style={styles.category}>{item.category}</ThemedText>
                <ThemedText type="caption" style={styles.timeText}>
                  Last asked: {formatRelative(item.lastAskedAt)}
                </ThemedText>
              </View>
            </View>
            <View style={styles.countBadge}>
              <ThemedText style={styles.countValue}>{item.askedCount}</ThemedText>
              <ThemedText style={styles.countLabel}>asks</ThemedText>
            </View>
          </View>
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

  summaryRow: { padding: Spacing.lg, paddingBottom: Spacing.sm },
  summaryCard: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.brand.stallionBlack,
    padding: Spacing.base, borderRadius: Radius.xl,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },
  summaryValue: { color: Colors.brand.creamWhite, fontSize: 22 },
  summaryLabel: { color: Colors.brand.textMuted },

  listContent: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.brand.stallionBlack,
    borderRadius: Radius.xl, padding: Spacing.base,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },
  rankBadge: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: Colors.brand.yellow,
    justifyContent: 'center', alignItems: 'center',
  },
  rankText: { color: Colors.brand.stallionBlack, fontFamily: Fonts.heading, fontSize: 12 },
  question: { color: Colors.brand.creamWhite, fontSize: 14, marginBottom: Spacing.xs },
  rowMeta: { flexDirection: 'row', gap: Spacing.md, flexWrap: 'wrap' },
  category: {
    color: Colors.brand.coral, fontFamily: Fonts.heading, fontSize: 10, letterSpacing: 1,
  },
  timeText: { color: Colors.brand.textMuted },
  countBadge: { alignItems: 'center' },
  countValue: { color: Colors.brand.yellow, fontFamily: Fonts.heading, fontSize: 18 },
  countLabel: { color: Colors.brand.textMuted, fontSize: 10, fontFamily: Fonts.functional },

  emptyText: { color: Colors.brand.textMuted, textAlign: 'center', paddingVertical: Spacing.xxl },
});
