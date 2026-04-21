// =============================================================================
// STUDENT HOME
// - Quick-access query card → types a question and opens a new chat with that
//   question pre-submitted. Placeholder is always the literal hint, never
//   persisted text, to keep the UI clean.
// - Horizontal exchange-rewards strip with a trailing "See more rewards" card.
// =============================================================================

import React, { useState, useEffect } from 'react';
import {
  StyleSheet, View, ScrollView, TextInput, TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Send, Share2, Sparkles, ArrowRight } from 'lucide-react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import * as RewardService from '@/services/reward.service';
import type { Reward } from '@/types';

const PLACEHOLDER = 'Ask about enrollment...';

export default function StudentHomeScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [rewards, setRewards] = useState<Reward[]>([]);

  // Load a small preview of rewards for the horizontal strip
  useEffect(() => {
    RewardService.getRewards().then((list) => setRewards(list.slice(0, 4)));
  }, []);

  /**
   * Send the home-card question to a new chat session.
   * The query is passed as a route param and consumed by chat-session to
   * auto-submit. We then CLEAR local state so the placeholder returns, which
   * prevents the "persisted clutter" described in the requirements.
   */
  const sendToChat = () => {
    const text = query.trim();
    router.push({
      pathname: '/chat-session',
      params: text ? { autoSubmit: text } : {},
    });
    setQuery(''); // reset so next visit shows placeholder again
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: Spacing.xxxl }}>
      {/* =================== LUMI CHAT CARD =================== */}
      <View style={styles.section}>
        <LinearGradient
          colors={['#1A2E40', '#00264D']}
          style={styles.chatCard}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.glowSphere} />
          <View style={styles.lumiIconContainer}>
            <Sparkles color={Colors.brand.oxfordBlue} size={26} />
          </View>

          <ThemedText type="sectionHeader" style={styles.chatCardTitle}>
            Start a New Chat{'\n'}with{' '}
            <ThemedText type="sectionHeader" style={styles.chatCardTitleAccent}>
              LUMI AI
            </ThemedText>
          </ThemedText>
          <ThemedText type="caption" style={styles.chatCardSubtitle}>
            School maps, policies, and FAQs
          </ThemedText>

          <View style={styles.chatInputRow}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={PLACEHOLDER}
              placeholderTextColor={Colors.brand.textMuted}
              style={styles.chatInput}
              returnKeyType="send"
              onSubmitEditing={sendToChat}
            />
            <TouchableOpacity style={styles.chatSendBtn} onPress={sendToChat}>
              <Send color={Colors.brand.oxfordBlue} size={18} />
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </View>

      {/* =================== QUICK ACCESS =================== */}
      <View style={[styles.section, styles.row]}>
        <QuickCard icon={<Share2 color={Colors.brand.coral} size={22} />} title="Share" sub="FAQs"
                   onPress={() => router.push('/(tabs)/share')} />
        <QuickCard icon={<Sparkles color={Colors.brand.yellow} size={22} />} title="Earn Spark" sub="Points"
                   onPress={() => router.push('/(tabs)/exchange')} />
      </View>

      {/* =================== EXCHANGE REWARDS (HORIZONTAL) =================== */}
      <View style={styles.section}>
        <ThemedText type="sectionHeader" style={styles.sectionTitle}>
          Exchange Rewards ✨
        </ThemedText>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.rewardScroll}
        >
          {rewards.map((reward) => (
            <HomeRewardCard key={reward.id} reward={reward} />
          ))}

          {/* "See More" as last card — always present */}
          <TouchableOpacity
            style={styles.seeMoreCard}
            onPress={() => router.push('/(tabs)/exchange')}
            activeOpacity={0.85}
          >
            <View style={styles.seeMoreCircle}>
              <ArrowRight color={Colors.brand.yellow} size={28} />
            </View>
            <ThemedText style={styles.seeMoreText}>See more{'\n'}rewards</ThemedText>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* =================== AD BANNER =================== */}
      <View style={[styles.section, { marginBottom: Spacing.lg }]}>
        <View style={styles.adCard}>
          <ThemedText type="caption" style={styles.adLabel}>SPONSORED</ThemedText>
          <ThemedText type="subtitle" style={styles.adTitle}>50% Off at StudyHub Café!</ThemedText>
          <ThemedText type="caption" style={styles.adSub}>
            Valid until April 30 · Show this to the cashier
          </ThemedText>
        </View>
      </View>
    </ScrollView>
  );
}

// ---------------- Sub-components ----------------
function QuickCard({ icon, title, sub, onPress }: { icon: React.ReactNode; title: string; sub: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.quickCard} onPress={onPress} activeOpacity={0.8}>
      <LinearGradient
        colors={['rgba(244,211,109,0.15)', 'rgba(244,145,109,0.08)']}
        style={StyleSheet.absoluteFill}
        borderRadius={Radius.xl}
      />
      <View style={styles.quickCardIcon}>{icon}</View>
      <ThemedText type="defaultSemiBold" style={styles.quickCardTitle}>{title}</ThemedText>
      <ThemedText type="caption" style={styles.quickCardSub}>{sub}</ThemedText>
    </TouchableOpacity>
  );
}

function HomeRewardCard({ reward }: { reward: Reward }) {
  const router = useRouter();
  return (
    <TouchableOpacity
      style={styles.rewardCard}
      activeOpacity={0.85}
      onPress={() => router.push(`/reward/${reward.id}`)}
    >
      <LinearGradient
        colors={Colors.brand.exchangeGradient}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }} end={{ x: 0.8, y: 1 }}
        borderRadius={Radius.xl}
      />
      {reward.isPromo && (
        <View style={styles.promoBadge}>
          <ThemedText style={styles.promoBadgeText}>promo</ThemedText>
        </View>
      )}
      <View style={styles.rewardIconPlaceholder} />
      <ThemedText type="defaultSemiBold" style={styles.rewardTitle}>{reward.title}</ThemedText>
      <ThemedText type="caption" style={styles.rewardDesc} numberOfLines={2}>{reward.description}</ThemedText>
      <View style={styles.rewardCostRow}>
        <Sparkles color={Colors.brand.coral} size={12} />
        <ThemedText style={styles.rewardCostText}>{reward.cost} sparks</ThemedText>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.brand.oxfordBlue },
  section: { paddingHorizontal: Spacing.lg, marginTop: Spacing.xl },
  row: { flexDirection: 'row', gap: Spacing.md },
  sectionTitle: { color: Colors.brand.creamWhite, marginBottom: Spacing.base },

  // Chat card
  chatCard: {
    borderRadius: Radius.xxl, padding: Spacing.xl,
    overflow: 'hidden', borderWidth: 1, borderColor: Colors.brand.cardBorderAccent,
    minHeight: 200, justifyContent: 'flex-end',
  },
  glowSphere: {
    position: 'absolute', top: -40, right: -40,
    width: 160, height: 160, borderRadius: 80,
    backgroundColor: Colors.brand.coral, opacity: 0.25,
  },
  lumiIconContainer: {
    width: 52, height: 52, borderRadius: Radius.lg,
    backgroundColor: Colors.brand.yellow,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: Spacing.md,
  },
  chatCardTitle: { color: Colors.brand.creamWhite, fontSize: 20, lineHeight: 28 },
  chatCardTitleAccent: { color: Colors.brand.yellow, fontSize: 20 },
  chatCardSubtitle: { color: Colors.brand.textMuted, marginTop: Spacing.xs, marginBottom: Spacing.base },
  chatInputRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: Radius.pill, alignItems: 'center',
    paddingLeft: Spacing.base, paddingRight: Spacing.xs,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
    paddingVertical: Spacing.xs,
  },
  chatInput: {
    flex: 1, color: Colors.brand.creamWhite,
    fontFamily: Fonts.body, fontSize: 14,
    paddingVertical: Spacing.sm,
  },
  chatSendBtn: {
    backgroundColor: Colors.brand.yellow,
    width: 36, height: 36, borderRadius: 18,
    justifyContent: 'center', alignItems: 'center',
  },

  // Quick cards
  quickCard: {
    flex: 1, backgroundColor: Colors.brand.stallionBlack,
    borderRadius: Radius.xl, padding: Spacing.base,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
    overflow: 'hidden', minHeight: 90, justifyContent: 'space-between',
  },
  quickCardIcon: {
    width: 36, height: 36, borderRadius: Radius.sm,
    backgroundColor: Colors.brand.inputBackground,
    justifyContent: 'center', alignItems: 'center',
  },
  quickCardTitle: { color: Colors.brand.creamWhite, marginTop: Spacing.sm },
  quickCardSub: { color: Colors.brand.textMuted },

  // Reward cards (horizontal)
  rewardScroll: { gap: Spacing.md, paddingRight: Spacing.lg },
  rewardCard: {
    width: 180, borderRadius: Radius.xl, padding: Spacing.base,
    overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(244,211,109,0.2)',
    minHeight: 220, justifyContent: 'flex-end',
  },
  promoBadge: {
    position: 'absolute', top: 0, right: 0,
    backgroundColor: Colors.brand.red,
    paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs,
    borderBottomLeftRadius: Radius.md, borderTopRightRadius: Radius.xl,
  },
  promoBadgeText: { color: Colors.brand.creamWhite, fontSize: 12, fontFamily: Fonts.heading },
  rewardIconPlaceholder: {
    width: 60, height: 60, borderRadius: Radius.md,
    backgroundColor: 'rgba(244,211,109,0.15)', marginBottom: Spacing.sm,
  },
  rewardTitle: { color: Colors.brand.yellow, fontSize: 14 },
  rewardDesc: { color: Colors.brand.textMuted, marginVertical: Spacing.xs, fontSize: 11 },
  rewardCostRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  rewardCostText: { color: Colors.brand.coral, fontFamily: Fonts.heading, fontSize: 12 },

  // See More card
  seeMoreCard: {
    width: 130, borderRadius: Radius.xl,
    backgroundColor: Colors.brand.stallionBlack,
    borderWidth: 1, borderStyle: 'dashed', borderColor: Colors.brand.yellow,
    justifyContent: 'center', alignItems: 'center', gap: Spacing.md,
    padding: Spacing.base,
  },
  seeMoreCircle: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: 'rgba(244,211,109,0.15)',
    justifyContent: 'center', alignItems: 'center',
  },
  seeMoreText: {
    color: Colors.brand.yellow, fontFamily: Fonts.heading,
    fontSize: 12, textAlign: 'center',
  },

  // Ad banner
  adCard: {
    backgroundColor: Colors.brand.creamWhite,
    borderRadius: Radius.xxl, padding: Spacing.xl,
    minHeight: 120, justifyContent: 'center',
  },
  adLabel: { color: Colors.brand.oxfordBlue, opacity: 0.5, letterSpacing: 1.5, marginBottom: Spacing.xs },
  adTitle: { color: Colors.brand.oxfordBlue, fontFamily: Fonts.heading },
  adSub: { color: Colors.brand.oxfordBlue, opacity: 0.6, marginTop: Spacing.xs },
});
