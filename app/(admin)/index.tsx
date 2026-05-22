// =============================================================================
// ADMIN HOME (Dashboard)
// - Stats are driven by DashboardService.getDashboardStats() — dynamic from backend
// - Resolution rate donut is a real SVG arc, not a placeholder
// - Resolution rate = queries answered without handoff / total queries
// - Handoff preview reloads on every focus via useFocusEffect
// =============================================================================

import React, { useState, useCallback } from 'react';
import {
  StyleSheet, View, ScrollView, TouchableOpacity, Image
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight, TrendingUp, FileText, Users, HelpCircle, MessageSquare, Clock, Lock } from 'lucide-react-native';
import { useRouter, useFocusEffect } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import * as DashboardService from '@/services/dashboard.service';
import * as ChatService from '@/services/chat.service';
import { useAuth } from '@/contexts/AuthContext';
import type { DashboardStats, ChatSession } from '@/types';

import LumiWhite from '@/assets/icons/Lumi-header-white.svg';
import DocumentIcon from '@/assets/icons/Document.svg';
import BlobGradient from '@/assets/icons/Blob-radial-gradient.png';
import RightYellow from '@/assets/icons/Yellow-double-chevron-right.svg';

// -----------------------------------------------------------------------------
// SVG Donut — green arc on a dark stallionBlack card
// LumiWhite sits centered inside the ring
// -----------------------------------------------------------------------------
function DonutChart({ rate }: { rate: number }) {
  const size = 88;
  const cx = size / 2;
  const cy = size / 2;
  const r = 36;
  const stroke = 7;
  const circumference = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, rate));
  const filled = (pct / 100) * circumference;
  const gap = circumference - filled;

  return (
    <View style={styles.donutWrapper}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={cx} cy={cy} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" />
        <Circle
          cx={cx} cy={cy} r={r}
          stroke={Colors.brand.green}
          strokeWidth={stroke} fill="none"
          strokeDasharray={`${filled} ${gap}`}
          strokeLinecap="round"
          rotation={-90} origin={`${cx},${cy}`}
        />
      </Svg>
      <LumiWhite width={48} height={48} />
    </View>
  );
}

export default function AdminHomeScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [handoffs, setHandoffs] = useState<ChatSession[]>([]);

  useFocusEffect(
    useCallback(() => {
      DashboardService.getDashboardStats().then(setStats);
      // Only top 2 for the preview feed
      ChatService.getHandoffSessions(user?.id).then((list) => setHandoffs(list.slice(0, 2)));
    }, [user?.id])
  );

  const firstName = user?.fullName.split(' ')[0] ?? 'Admin';

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: Spacing.xxxl }}
    >
      {/* Ambient blob */}
      <View style={styles.glowSphere}>
        <Image source={BlobGradient} style={styles.glowImage} resizeMode="cover" />
      </View>

      {/* ── HERO ─────────────────────────────────────────────────── */}
      <View style={styles.heroBanner}>
        <ThemedText type="display" style={styles.dashboardTitle}>
          <ThemedText type="display" style={styles.titleAccent}>{firstName}'s </ThemedText>
          Dashboard
        </ThemedText>
      </View>

      <View style={styles.section}>

        {/* ── ROW 1 · STATIC METRICS (unclickable) ─────────────── */}
        <View style={styles.statRow}>
          {/* Card A — Resolution Rate */}
          <StatCardResolution
            rate={stats?.resolutionRate ?? 0}
            resolvedToday={stats?.resolvedToday ?? 0}
          />
          {/* Card B — Most Requested Document */}
          <StatCardDocument title={stats?.topRequestedDocument ?? '—'} />
        </View>

        {/* ── ROWS 2 & 3 · ACTION GRID (2 × 2, clickable) ─────── */}
        <View style={styles.actionGrid}>
          <StatCardAction
            value={stats?.pendingApprovals ?? 0}
            title="Pending Approvals"
            icon={<Users color={Colors.brand.yellow} size={32} strokeWidth={2} />}
            onPress={() => router.push('/(admin)/pending-approvals')}
          />
          <StatCardAction
            value={stats?.faqSuggestions ?? 0}
            title="FAQ Suggestions"
            icon={<MessageSquare color={Colors.brand.yellow} size={32} strokeWidth={2} />}
            onPress={() => router.push('/(admin)/share')}
          />
          <StatCardAction
            value={stats?.commonQuestions ?? 0}
            title="Common Questions"
            icon={<HelpCircle color={Colors.brand.yellow} size={32} strokeWidth={2} />}
            onPress={() => router.push('/(admin)/common-questions')}
          />
          {/* Placeholder — Coming Soon */}
          <StatCardComingSoon />
        </View>

        {/* ── PRIORITY FEED · URGENT HANDOFFS ─────────────────── */}
        <View style={styles.feedSection}>
          {/* Header: title + coral count badge + See All */}
          <View style={styles.feedHeader}>
            <View style={styles.feedTitleRow}>
              <ThemedText type="sectionHeader" style={styles.sectionTitleRed}>
                            Urgent{' '}
                            <ThemedText type="sectionHeader" style={styles.sectionTitle}>Handoffs</ThemedText>
                          </ThemedText>
              <View style={styles.redBadge}>
                <ThemedText style={styles.redBadgeText}>
                  {stats?.urgentHandoffs ?? 0}
                </ThemedText>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => router.push('/(admin)/handoffs')}
              hitSlop={12}
            >
              <ThemedText style={styles.seeAllLink}>See All</ThemedText>
            </TouchableOpacity>
          </View>
          <ThemedText style={styles.feedCaption}>
            Questions escalated directly by students
          </ThemedText>

          {/* Separator-based list — no inner card containers */}
          <View style={styles.handoffFeed}>
            {handoffs.length === 0 ? (
              <ThemedText type="body" style={styles.emptyText}>
                No urgent handoffs right now.
              </ThemedText>
            ) : (
              handoffs.map((item, idx) => (
                <React.Fragment key={item.id}>
                  {idx > 0 && <View style={styles.feedSeparator} />}
                  <HandoffRow
                    session={item}
                    onPress={() =>
                      router.push({
                        pathname: '/admin-chat-session',
                        params: { chatId: item.id },
                      })
                    }
                  />
                </React.Fragment>
              ))
            )}
          </View>
        </View>

      </View>
    </ScrollView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ROW 1 · STATIC METRIC CARDS (unclickable, flat/informational)
// ─────────────────────────────────────────────────────────────────────────────

// Card A — Resolution Rate hero
function StatCardResolution({ rate, resolvedToday }: { rate: number; resolvedToday: number }) {
  return (
    <View style={styles.statCardWide}>
      <View style={styles.resolutionTopRow}>
        <DonutChart rate={rate} />
        <View style={styles.resolutionRateCol}>
          <ThemedText style={styles.resolutionRateNumber}>{rate}%</ThemedText>
          <ThemedText style={styles.resolutionRateLabel}>Resolved By Lumi</ThemedText>
        </View>
      </View>
      <View style={styles.cardDivider} />
      <View style={styles.resolutionBottomRow}>
        <TrendingUp color={Colors.brand.green} size={24} strokeWidth={2} />
        <ThemedText style={styles.resolutionSubtitle}>
          {resolvedToday} resolved today
        </ThemedText>
      </View>
    </View>
  );
}

// Card B — Most Requested Document (flat, no press feedback)
function StatCardDocument({ title }: { title: string }) {
  return (
    <View style={styles.statCardNarrow}>
        <DocumentIcon width={64} height={64} style={styles.docIcon} />
          <View >
          <ThemedText style={styles.docTitle} numberOfLines={2}>{title}</ThemedText>
          </View>
        <ThemedText style={styles.docSubLabel}>Most Requested Document</ThemedText>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ROWS 2 & 3 · ACTION GRID CARDS (clickable, subtle gradient cue)
// ─────────────────────────────────────────────────────────────────────────────

function StatCardAction({
  value, title, icon, onPress,
}: {
  value: number | string;
  title: string;
  icon: React.ReactNode;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.actionCard} onPress={onPress} activeOpacity={0.8}>
      {/* Subtle yellow tint gradient — signals interactivity without solid fill */}
      <View style={styles.actionCardTop}>
      <View style={styles.resolutionTopRow}>
        {icon}
        <View style={styles.resolutionRateCol}>
      <ThemedText style={styles.actionValue}>{value}</ThemedText>
        </View>
      </View>
        <RightYellow color={Colors.brand.yellow} width={24} height={24} style={ { marginBottom: Spacing.base } } />
      </View>
      <View style={styles.resolutionTopRow}>
        <View style={styles.resolutionRateCol}>
            <ThemedText style={styles.actionLabel}>{title}</ThemedText>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// Coming Soon placeholder — same grid slot, locked appearance
function StatCardComingSoon() {
  return (
    <View style={[styles.actionCard, styles.actionCardLocked]}>
      <View style={styles.resolutionTopRow}>

        <View style={styles.actionCardTop}>
          <Lock color={Colors.brand.textMuted} size={24} strokeWidth={2} />
        </View>
        <View style={styles.resolutionRateCol}>
          <ThemedText style={styles.actionLabel}>Document{'\n'}Tracker</ThemedText>
        </View>
      </View>
      <View style={styles.comingSoonBadge}>
        <ThemedText style={styles.comingSoonText}>Coming Soon</ThemedText>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PRIORITY FEED · HANDOFF ROW (border-only, no nested card)
// ─────────────────────────────────────────────────────────────────────────────

function HandoffRow({ session, onPress }: { session: ChatSession; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.handoffRow} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.handoffDot} />
      <View style={styles.handoffRowContent}>
        <ThemedText style={styles.handoffQuestion} numberOfLines={2}>
          {session.title}
        </ThemedText>
        <ThemedText style={styles.handoffPreview} numberOfLines={1}>
          {session.preview}
        </ThemedText>
      </View>
      <View style={styles.handoffRowRight}>
        <ThemedText style={styles.handoffTime}>{formatRelative(session.lastMessageAt)}</ThemedText>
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
  // For handoffs older than 1 day, show days with urgency marker
  return days === 1 ? '1d ago' : `${days}d ago`;
}

const CARD_BG = '#00172E';
const BORDER_YELLOW = 'rgba(244,211,109,0.25)';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.brand.oxfordBlue, paddingTop: Spacing.base },

  // Ambient glow blob
  glowSphere: { position: 'absolute', top: -180, right: -180, width: 500, height: 500, borderRadius: 80 },
  glowImage: { width: '100%', height: '100%' },

  // Hero
  heroBanner: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.xs, paddingBottom: Spacing.xs },
  dashboardTitle: { color: Colors.brand.creamWhite, fontSize: 28 },
  titleAccent: { color: Colors.brand.yellow, fontSize: 28, fontFamily: Fonts.display },

  // Single section wrapper — all cards + feed live inside here
  section: { paddingHorizontal: Spacing.lg, marginTop: Spacing.lg, gap: Spacing.md },

  // ── ROW 1: side-by-side static cards ────────────────────────────
  statRow: { flexDirection: 'row', gap: Spacing.md },

  // Card A: Resolution Rate (wider)
  statCardWide: {
    flex: 1.45,
    borderRadius: Radius.xl, padding: Spacing.base,
    backgroundColor: CARD_BG,
    borderWidth: 1.5,
    borderColor: Colors.brand.yellow,
    // yellow glow shadow
    shadowColor: Colors.brand.yellow,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
    gap: Spacing.sm,
  },
  donutWrapper: {
    width: 88, height: 88,
    justifyContent: 'center', alignItems: 'center',
  },
  resolutionTopRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.base },
  resolutionRateCol: { flex: 1 },
  resolutionRateNumber: {
    fontFamily: Fonts.heading, fontSize: 32,
    color: Colors.brand.yellow, lineHeight: 36,
  },
  resolutionRateLabel: {
    fontFamily: Fonts.body, fontSize: 12,
    color: Colors.brand.creamWhite, lineHeight: 14, marginTop: 2,
  },
  cardDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.06)' },
  resolutionBottomRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  resolutionSubtitle: { fontFamily: Fonts.functional, fontSize: 12, color: Colors.brand.creamWhite },

  // Card B: Most Requested Document (narrower, flat/informational)
  statCardNarrow: {
    flex: 1,
    borderRadius: Radius.xl, padding: Spacing.base,
    backgroundColor: CARD_BG,
    borderWidth: 1, borderColor: BORDER_YELLOW,
    gap: Spacing.xs, justifyContent: 'center',
    alignItems: 'center', textAlign: 'center',
  },
  docIcon: { marginBottom: 0 },
  docTitle: {
    fontFamily: Fonts.heading, fontSize: 16,
    color: Colors.brand.yellow, lineHeight: 18,
  },
  docSubLabel: {
    fontFamily: Fonts.body, fontSize: 12,
    color: Colors.brand.creamWhite, lineHeight: 14,
    alignItems: 'center', textAlign: 'center',
  },

  // ── ACTION GRID: 2×2 clickable cards ────────────────────────────
  actionGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    gap: Spacing.md,
  },
  actionCard: {
    // Each cell is exactly half the row minus the gap
    width: '48.4%',
    borderRadius: Radius.xl, padding: Spacing.base,
    backgroundColor: CARD_BG,
    borderWidth: 1.5, borderColor: BORDER_YELLOW,
    minHeight: 100,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  actionCardLocked: {
    borderColor: 'rgba(255,255,255,0.08)',
    opacity: 0.6,
  },
  actionCardTop: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  actionValue: {
    fontFamily: Fonts.heading, fontSize: 32,
    color: Colors.brand.creamWhite, lineHeight: 32,
    marginBottom: 2,
  },
  actionLabel: {
    fontFamily: Fonts.body, fontSize: 12,
    color: Colors.brand.creamWhite, lineHeight: 16,
  },
  comingSoonBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm, paddingVertical: 2,
    marginTop: Spacing.xs,
  },
  comingSoonText: {
    fontFamily: Fonts.functional, fontSize: 10,
    color: Colors.brand.textMuted, letterSpacing: 0.5,
  },

  // ── PRIORITY FEED ────────────────────────────────────────────────
  feedSection: { gap: Spacing.sm },
  feedHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  feedTitleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingTop: Spacing.base },

  sectionTitleRed: { color: Colors.brand.red },
  sectionTitle: { color: Colors.brand.creamWhite },
  redBadge: {
    backgroundColor: Colors.brand.red,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm, paddingVertical: 2,
    minWidth: 26, alignItems: 'center',
  },
  redBadgeText: {
    fontFamily: Fonts.heading, fontSize: 12,
    color: Colors.brand.creamWhite,
  },
  seeAllLink: {
    fontFamily: Fonts.bold, fontSize: 14,
    backgroundColor: Colors.brand.red,
    borderRadius: 20,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xxs,
    color: Colors.brand.creamWhite,
    marginTop: Spacing.base
  },
  feedCaption: {
    fontFamily: Fonts.body, fontSize: 12,
    color: Colors.brand.creamWhite, marginBottom: Spacing.xs, marginTop: -Spacing.sm,
  },

  // Feed container — single border-only panel, no nested cards
  handoffFeed: {
    backgroundColor: "#00172E",
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.brand.red,         // faint coral border on the feed container
    overflow: 'hidden',
  },
  handoffRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  handoffDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: Colors.brand.red,
    flexShrink: 0,
  },
  handoffRowContent: { flex: 1, gap: 2 },
  handoffRowRight: {
    alignItems: 'flex-end', justifyContent: 'flex-end' 
  },
  handoffQuestion: {
    color: Colors.brand.yellow,
    fontFamily: Fonts.bold, fontSize: 14,
    lineHeight: 16
  },
  handoffPreview: {
    color: Colors.brand.creamWhite,
    fontFamily: Fonts.body, fontSize: 12,
  },
  handoffTime: {
    color: Colors.brand.yellow,
    fontFamily: Fonts.functional, fontSize: 12,
  },
  feedSeparator: {
    height: 1, backgroundColor: 'rgba(255,255,255,0.05)',
    marginHorizontal: Spacing.base,
  },

  emptyRow: { padding: Spacing.lg, alignItems: 'center' },
  emptyText: { fontFamily: Fonts.body, color: Colors.brand.textMuted, fontSize: 13 },
});