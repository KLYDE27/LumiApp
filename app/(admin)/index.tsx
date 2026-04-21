// =============================================================================
// ADMIN HOME (Dashboard)
// - Stats are driven by DashboardService.getDashboardStats() — dynamic from backend
// - Resolution rate donut is a real SVG arc, not a placeholder
// - Resolution rate = queries answered without handoff / total queries
// - Handoff preview reloads on every focus via useFocusEffect
// =============================================================================

import React, { useState, useCallback } from 'react';
import {
  StyleSheet, View, ScrollView, TouchableOpacity,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight } from 'lucide-react-native';
import { useRouter, useFocusEffect } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import * as DashboardService from '@/services/dashboard.service';
import * as ChatService from '@/services/chat.service';
import { useAuth } from '@/contexts/AuthContext';
import type { DashboardStats, ChatSession } from '@/types';

// -----------------------------------------------------------------------------
// SVG Donut — renders a real arc based on a 0–100 percentage value
// -----------------------------------------------------------------------------
function DonutChart({ rate }: { rate: number }) {
  const size = 64;
  const cx = size / 2;
  const cy = size / 2;
  const r = 26;
  const stroke = 6;
  const circumference = 2 * Math.PI * r;
  // Cap between 0 and 100, dash offset traces the arc
  const pct = Math.max(0, Math.min(100, rate));
  const filled = (pct / 100) * circumference;
  const gap = circumference - filled;

  // Arc starts at the top (−90°)
  return (
    <Svg width={size} height={size}>
      {/* Track */}
      <Circle
        cx={cx} cy={cy} r={r}
        stroke="rgba(0,0,0,0.12)"
        strokeWidth={stroke}
        fill="none"
      />
      {/* Progress arc */}
      <Circle
        cx={cx} cy={cy} r={r}
        stroke={Colors.brand.green}
        strokeWidth={stroke}
        fill="none"
        strokeDasharray={`${filled} ${gap}`}
        strokeLinecap="round"
        rotation={-90}
        origin={`${cx},${cy}`}
      />
    </Svg>
  );
}

export default function AdminHomeScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [handoffs, setHandoffs] = useState<ChatSession[]>([]);

  // Reload every time this tab is focused (picks up new handoffs live)
  useFocusEffect(
    useCallback(() => {
      DashboardService.getDashboardStats().then(setStats);
      ChatService.getHandoffSessions(user?.id).then((list) => setHandoffs(list.slice(0, 5)));
    }, [user?.id])
  );

  const firstName = user?.fullName.split(' ')[0] ?? 'Admin';

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: Spacing.xxxl }}
    >
      {/* ============ HERO ============ */}
      <LinearGradient
        colors={['#F4916D', '#F4D36D', '#1A2E40']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={styles.heroBanner}
      >
        <View style={styles.glowSphere} />
        <ThemedText type="display" style={styles.dashboardTitle}>
          {firstName}'s Dashboard.
        </ThemedText>
      </LinearGradient>

      {/* ============ STAT GRID ============ */}
      <View style={styles.section}>
        <View style={styles.statGrid}>

          {/* Row 1: Resolution rate + Urgent handoffs */}
          <View style={styles.statRow}>
            <StatCardResolution
              rate={stats?.resolutionRate ?? 0}
              resolvedToday={stats?.resolvedToday ?? 0}
            />
            <StatCardAction
              value={stats?.urgentHandoffs ?? 0}
              title={'Urgent\nHandoffs'}
              tone="alert"
              onPress={() => router.push('/(admin)/handoffs')}
            />
          </View>

          {/* Row 2: Top document + Pending approvals */}
          <View style={styles.statRow}>
            <StatCardSimple
              title={`${stats?.topRequestedDocument ?? '—'} most\nrequested\ndocument`}
            />
            <StatCardAction
              value={stats?.pendingApprovals ?? 0}
              title={'Pending\nApproval'}
              tone="primary"
              onPress={() => router.push('/(admin)/pending-approvals')}
            />
          </View>

          {/* Row 3: Common questions + FAQ suggestions */}
          <View style={styles.statRow}>
            <StatCardAction
              value={stats?.commonQuestions ?? 0}
              title={'Common\nQuestions'}
              tone="primary"
              onPress={() => router.push('/(admin)/common-questions')}
            />
            <StatCardAction
              value={stats?.faqSuggestions ?? 0}
              title={'FAQ\nSuggestions'}
              tone="primary"
              onPress={() => router.push('/(admin)/share')}
            />
          </View>
        </View>
      </View>

      {/* ============ URGENT HANDOFFS PREVIEW ============ */}
      <View style={[styles.section, { marginBottom: Spacing.xxxl }]}>
        <View style={styles.sectionHeaderRow}>
          <View>
            <ThemedText type="sectionHeader" style={styles.sectionTitleRed}>
              Urgent{' '}
              <ThemedText type="sectionHeader" style={styles.sectionTitle}>Handoffs</ThemedText>
            </ThemedText>
            <ThemedText type="caption" style={styles.sectionCaption}>
              Questions the AI couldn't fully resolve{'\n'}and have been escalated by students
            </ThemedText>
          </View>
          <TouchableOpacity onPress={() => router.push('/(admin)/handoffs')}>
            <ThemedText type="caption" style={{ color: Colors.brand.yellow }}>See all</ThemedText>
          </TouchableOpacity>
        </View>

        <View style={styles.handoffList}>
          {handoffs.length === 0 ? (
            <ThemedText type="body" style={styles.emptyText}>
              No urgent handoffs right now.
            </ThemedText>
          ) : (
            handoffs.map((item) => (
              <HandoffCard
                key={item.id}
                session={item}
                onPress={() =>
                  router.push({
                    pathname: '/admin-chat-session',
                    params: { chatId: item.id },
                  })
                }
              />
            ))
          )}
        </View>
      </View>
    </ScrollView>
  );
}

// ---------------- Stat Cards ----------------

function StatCardResolution({
  rate,
  resolvedToday,
}: {
  rate: number;
  resolvedToday: number;
}) {
  return (
    <View style={[styles.statCardWide, { backgroundColor: Colors.brand.yellow }]}>
      {/* Real SVG donut in the top-left corner */}
      <View style={styles.donutContainer}>
        <DonutChart rate={rate} />
      </View>
      <ThemedText style={styles.statValueLarge}>{rate}%</ThemedText>
      <ThemedText style={styles.statLabelDark}>Resolution Rate</ThemedText>
      <ThemedText style={styles.statSubtitleDark}>
        LUMI resolved inquiries today: {resolvedToday}
      </ThemedText>
    </View>
  );
}

function StatCardAction({
  value,
  title,
  tone,
  onPress,
}: {
  value: number | string;
  title: string;
  tone: 'primary' | 'alert';
  onPress: () => void;
}) {
  const bg = tone === 'alert' ? Colors.brand.red : Colors.brand.yellow;
  return (
    <TouchableOpacity
      style={[styles.statCardAction, { backgroundColor: bg }]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={styles.statCardActionHeader}>
        <ThemedText
          style={[
            styles.statValueMedium,
            tone === 'alert' && { color: Colors.brand.creamWhite },
          ]}
        >
          {value}
        </ThemedText>
        <ChevronRight
          color={tone === 'alert' ? Colors.brand.creamWhite : Colors.brand.stallionBlack}
          size={18}
        />
        <ChevronRight
          color={tone === 'alert' ? Colors.brand.creamWhite : Colors.brand.stallionBlack}
          size={18}
          style={{ marginLeft: -12, opacity: 0.4 }}
        />
      </View>
      <ThemedText
        style={[
          styles.statLabelDark,
          tone === 'alert' && { color: Colors.brand.creamWhite },
        ]}
      >
        {title}
      </ThemedText>
    </TouchableOpacity>
  );
}

function StatCardSimple({ title }: { title: string }) {
  return (
    <View style={[styles.statCardSimple, { backgroundColor: Colors.brand.yellow }]}>
      <ThemedText style={styles.statLabelDark}>{title}</ThemedText>
      <View style={styles.bookIconPlaceholder} />
    </View>
  );
}

// ---------------- Handoff card ----------------
function HandoffCard({
  session,
  onPress,
}: {
  session: ChatSession;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.handoffCard, styles.handoffCardUrgent]}
      activeOpacity={0.85}
      onPress={onPress}
    >
      <ThemedText
        type="defaultSemiBold"
        style={styles.handoffQuestion}
        numberOfLines={1}
      >
        {session.title}
      </ThemedText>
      <ThemedText
        type="body"
        style={styles.handoffPreview}
        numberOfLines={2}
      >
        {session.preview}
      </ThemedText>
      <View style={styles.handoffMeta}>
        <ThemedText type="caption" style={styles.handoffTime}>
          {formatRelative(session.lastMessageAt)}
        </ThemedText>
        <View style={styles.swipeHint}>
          <ThemedText type="caption" style={styles.swipeHintText}>
            Tap to view
          </ThemedText>
          <ChevronRight color={Colors.brand.yellow} size={16} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} mins ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.brand.oxfordBlue },

  heroBanner: {
    paddingHorizontal: Spacing.lg, paddingTop: Spacing.xl,
    paddingBottom: Spacing.xxl + Spacing.lg, overflow: 'hidden',
  },
  glowSphere: {
    position: 'absolute', top: -40, right: -40,
    width: 200, height: 200, borderRadius: 100,
    backgroundColor: Colors.brand.yellow, opacity: 0.15,
  },
  dashboardTitle: { color: Colors.brand.creamWhite, fontSize: 28 },

  section: { paddingHorizontal: Spacing.lg, marginTop: Spacing.xl },
  sectionHeaderRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'flex-start', marginBottom: Spacing.base,
  },
  sectionTitleRed: { color: Colors.brand.red, marginBottom: Spacing.xs },
  sectionTitle: { color: Colors.brand.creamWhite },
  sectionCaption: { color: Colors.brand.textMuted },

  statGrid: { gap: Spacing.md },
  statRow: { flexDirection: 'row', gap: Spacing.md },

  statCardWide: {
    flex: 1.4, borderRadius: Radius.xl, padding: Spacing.base,
    minHeight: 130, justifyContent: 'flex-end', overflow: 'hidden',
  },
  // Donut sits absolute top-left inside the card
  donutContainer: {
    position: 'absolute', top: Spacing.sm, left: Spacing.sm,
  },
  statValueLarge: {
    fontFamily: Fonts.heading, fontSize: 22,
    color: Colors.brand.stallionBlack,
  },
  statLabelDark: {
    fontFamily: Fonts.heading, fontSize: 12,
    color: Colors.brand.stallionBlack, lineHeight: 16,
  },
  statSubtitleDark: {
    fontFamily: Fonts.functional, fontSize: 10,
    color: Colors.brand.stallionBlack, opacity: 0.7, marginTop: 2,
  },

  statCardAction: {
    flex: 1, borderRadius: Radius.xl, padding: Spacing.base,
    minHeight: 130, justifyContent: 'space-between',
  },
  statCardActionHeader: { flexDirection: 'row', alignItems: 'center' },
  statValueMedium: {
    fontFamily: Fonts.heading, fontSize: 32,
    color: Colors.brand.stallionBlack, flex: 1,
  },

  statCardSimple: {
    flex: 1.4, borderRadius: Radius.xl, padding: Spacing.base,
    minHeight: 130, justifyContent: 'space-between',
  },
  bookIconPlaceholder: {
    width: 48, height: 48, borderRadius: Radius.sm,
    backgroundColor: 'rgba(0,0,0,0.15)', alignSelf: 'flex-end',
  },

  handoffList: { gap: Spacing.md },
  handoffCard: {
    backgroundColor: Colors.brand.stallionBlack,
    borderRadius: Radius.xl, padding: Spacing.base,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
    gap: Spacing.xs,
  },
  handoffCardUrgent: { borderColor: Colors.brand.red, borderWidth: 1.5 },
  handoffQuestion: { color: Colors.brand.yellow, fontSize: 14 },
  handoffPreview: { color: Colors.brand.textMuted, fontSize: 13, lineHeight: 19 },
  handoffMeta: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginTop: Spacing.sm,
  },
  handoffTime: { color: Colors.brand.textMuted, fontFamily: Fonts.functional },
  swipeHint: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  swipeHintText: { color: Colors.brand.yellow, fontFamily: Fonts.functional },

  emptyText: {
    color: Colors.brand.textMuted, textAlign: 'center',
    paddingVertical: Spacing.lg,
  },
});