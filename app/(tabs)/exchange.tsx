// =============================================================================
// STUDENT EXCHANGE
// - Live sparks balance pill (from PointsContext) — opens Quests modal
// - Search bar filters rewards across all categories
// - Each category has its own horizontal scroll row
// - Tapping a reward routes to /reward/[id] for full detail + redeem flow
// =============================================================================

import React, { useEffect, useMemo, useState } from 'react';
import {
  StyleSheet, View, ScrollView, TouchableOpacity, Modal, Platform, TextInput, FlatList,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { X, CheckCircle, Sparkles, Search } from 'lucide-react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import * as RewardService from '@/services/reward.service';
import { useAuth } from '@/contexts/AuthContext';
import { usePoints } from '@/contexts/PointsContext';
import type { Reward, Quest, RewardCategory } from '@/types';

const CATEGORY_ORDER: (RewardCategory | 'All')[] = [
  'All', 'Promo', 'Meal', 'Stationery', 'Internet', 'Printing', 'Other',
];

export default function ExchangeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { balance } = usePoints();

  const [rewards, setRewards] = useState<Reward[]>([]);
  const [quests, setQuests] = useState<Quest[]>([]);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<RewardCategory | 'All'>('All');
  const [questsVisible, setQuestsVisible] = useState(false);

  useEffect(() => {
    RewardService.getRewards().then(setRewards);
    if (user) RewardService.getQuests(user.id).then(setQuests);
  }, [user?.id]);

  // Apply search + category filter
  const filtered = useMemo(() => {
    let list = rewards;
    if (activeCategory !== 'All') list = list.filter((r) => r.category === activeCategory);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((r) =>
        r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q)
      );
    }
    return list;
  }, [rewards, activeCategory, search]);

  // Group by category for sectioned horizontal rows
  const grouped = useMemo(() => {
    const map = new Map<string, Reward[]>();
    filtered.forEach((r) => {
      if (!map.has(r.category)) map.set(r.category, []);
      map.get(r.category)!.push(r);
    });
    return Array.from(map.entries()).sort(([a], [b]) => {
      const ai = CATEGORY_ORDER.indexOf(a as any);
      const bi = CATEGORY_ORDER.indexOf(b as any);
      return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
    });
  }, [filtered]);

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: Spacing.xxxl }}>
        {/* ============ HERO ============ */}
        <LinearGradient colors={['#1A2E40', '#00264D']} style={styles.heroBanner}>
          <View style={styles.glowSphere} />
          <View style={styles.heroLogo} />
          <ThemedText type="sectionHeader" style={styles.heroTitle}>
            The{' '}
            <ThemedText type="sectionHeader" style={styles.heroAccent}>Sparks{'\n'}</ThemedText>
            Exchange
          </ThemedText>
          <ThemedText type="body" style={styles.heroSubtitle}>
            Turn your contributions into{'\n'}campus rewards.
          </ThemedText>
        </LinearGradient>

        {/* ============ BALANCE PILL ============ */}
        <View style={styles.balanceSection}>
          <TouchableOpacity
            style={styles.balancePill}
            onPress={() => setQuestsVisible(true)}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={Colors.brand.gradient}
              style={StyleSheet.absoluteFill}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              borderRadius={Radius.pill}
            />
            <View style={styles.sparkCoin} />
            <View>
              <ThemedText style={styles.balanceAmount}>{balance.toLocaleString()}</ThemedText>
              <ThemedText style={styles.balanceLabel}>Points Available · Tap for quests</ThemedText>
            </View>
          </TouchableOpacity>
        </View>

        {/* ============ SEARCH ============ */}
        <View style={[styles.section, styles.searchRow]}>
          <Search color={Colors.brand.textMuted} size={18} />
          <TextInput
            value={search} onChangeText={setSearch}
            placeholder="Search rewards..."
            placeholderTextColor={Colors.brand.textMuted}
            style={styles.searchInput}
          />
        </View>

        {/* ============ CATEGORY FILTER CHIPS ============ */}
        <ScrollView
          horizontal showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catContent}
          style={styles.catScroll}
        >
          {CATEGORY_ORDER.map((cat) => {
            const active = activeCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.catChip, active && styles.catChipActive]}
                onPress={() => setActiveCategory(cat)}
              >
                <ThemedText style={[styles.catChipText, active && styles.catChipTextActive]}>
                  {cat}
                </ThemedText>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* ============ CATEGORY SECTIONS ============ */}
        {grouped.length === 0 ? (
          <View style={styles.emptyState}>
            <ThemedText type="body" style={styles.emptyText}>
              No rewards match your filter.
            </ThemedText>
          </View>
        ) : (
          grouped.map(([cat, list]) => (
            <View key={cat} style={styles.section}>
              <ThemedText type="sectionHeader" style={styles.catSectionTitle}>{cat}</ThemedText>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.rewardRow}
              >
                {list.map((reward) => (
                  <RewardCard
                    key={reward.id}
                    reward={reward}
                    canAfford={balance >= reward.cost}
                    onPress={() => router.push(`/reward/${reward.id}`)}
                  />
                ))}
              </ScrollView>
            </View>
          ))
        )}
      </ScrollView>

      {/* ============ QUESTS MODAL ============ */}
      <Modal animationType="slide" transparent visible={questsVisible}
             onRequestClose={() => setQuestsVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <ThemedText type="sectionHeader" style={styles.modalTitle}>Earn Sparks ✨</ThemedText>
              <TouchableOpacity onPress={() => setQuestsVisible(false)}>
                <X color={Colors.brand.red} size={24} />
              </TouchableOpacity>
            </View>
            <ThemedText type="caption" style={styles.modalSubtitle}>
              Complete quests to earn points and unlock rewards.
            </ThemedText>
            <FlatList
              data={quests}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              ItemSeparatorComponent={() => <View style={styles.divider} />}
              renderItem={({ item }) => <QuestItem quest={item} />}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ---------------- Reward card (compact, horizontal) ----------------
function RewardCard({
  reward, canAfford, onPress,
}: { reward: Reward; canAfford: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.rewardCard} activeOpacity={0.85} onPress={onPress}>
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
      <ThemedText type="caption" style={styles.rewardDesc} numberOfLines={2}>
        {reward.description}
      </ThemedText>
      <View style={styles.rewardCostRow}>
        <Sparkles color={Colors.brand.coral} size={12} />
        <ThemedText style={styles.rewardCost}>{reward.cost} sparks</ThemedText>
      </View>
      <View style={[styles.redeemBtn, !canAfford && styles.redeemBtnDisabled]}>
        <ThemedText style={styles.redeemText}>
          {canAfford ? 'REDEEM' : 'LOCKED'}
        </ThemedText>
      </View>
    </TouchableOpacity>
  );
}

// ---------------- Quest list item ----------------
function QuestItem({ quest }: { quest: Quest }) {
  return (
    <View style={[styles.questItem, quest.completed && styles.questCompleted]}>
      <View style={styles.questLeft}>
        <View style={styles.questIcon}>
          {quest.completed ? (
            <CheckCircle color={Colors.brand.green} size={20} />
          ) : (
            <Sparkles color={Colors.brand.yellow} size={20} />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <ThemedText type="defaultSemiBold" style={styles.questTitle}>{quest.title}</ThemedText>
          <ThemedText type="caption" style={styles.questDesc}>{quest.description}</ThemedText>
        </View>
      </View>
      <View style={styles.questReward}>
        <ThemedText style={styles.questSparks}>+{quest.sparks}</ThemedText>
        <ThemedText style={styles.questSparksLabel}>sparks</ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.brand.oxfordBlue },

  // Hero
  heroBanner: {
    paddingHorizontal: Spacing.lg, paddingTop: Spacing.xl,
    paddingBottom: Spacing.xxl + Spacing.xl,
    alignItems: 'center', overflow: 'hidden',
  },
  glowSphere: {
    position: 'absolute', top: -30, right: -30,
    width: 180, height: 180, borderRadius: 90,
    backgroundColor: Colors.brand.coral, opacity: 0.2,
  },
  heroLogo: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: Colors.brand.yellow, marginBottom: Spacing.base,
  },
  heroTitle: { color: Colors.brand.creamWhite, textAlign: 'center', fontSize: 26 },
  heroAccent: { color: Colors.brand.yellow, fontSize: 26 },
  heroSubtitle: { color: Colors.brand.textMuted, textAlign: 'center', marginTop: Spacing.sm },

  // Balance
  balanceSection: { marginTop: -Spacing.xl, marginHorizontal: Spacing.xl },
  balancePill: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    paddingVertical: Spacing.md, paddingHorizontal: Spacing.xl,
    borderRadius: Radius.pill, overflow: 'hidden',
    shadowColor: Colors.brand.yellow, shadowOpacity: 0.3,
    shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 8,
  },
  sparkCoin: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderWidth: 2, borderColor: Colors.brand.stallionBlack,
  },
  balanceAmount: { color: Colors.brand.stallionBlack, fontFamily: Fonts.heading, fontSize: 22 },
  balanceLabel: { color: Colors.brand.stallionBlack, fontFamily: Fonts.caption, fontSize: 11, opacity: 0.7 },

  // Search
  section: { paddingHorizontal: Spacing.lg, marginTop: Spacing.xl },
  searchRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.brand.stallionBlack,
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm,
    borderRadius: Radius.pill, marginHorizontal: Spacing.lg,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },
  searchInput: { flex: 1, color: Colors.brand.creamWhite, fontFamily: Fonts.body, fontSize: 14 },

  // Category chips
  catScroll: { marginTop: Spacing.base, flexGrow: 0 },
  catContent: { gap: Spacing.sm, paddingHorizontal: Spacing.lg },
  catChip: {
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm,
    borderRadius: Radius.pill, backgroundColor: Colors.brand.stallionBlack,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },
  catChipActive: { backgroundColor: Colors.brand.yellow, borderColor: Colors.brand.yellow },
  catChipText: { color: Colors.brand.creamWhite, fontFamily: Fonts.body, fontSize: 13 },
  catChipTextActive: { color: Colors.brand.stallionBlack, fontFamily: Fonts.heading },

  // Category section
  catSectionTitle: { color: Colors.brand.creamWhite, marginBottom: Spacing.md, fontSize: 18 },
  rewardRow: { gap: Spacing.md, paddingRight: Spacing.lg },

  // Reward card
  rewardCard: {
    width: 170, borderRadius: Radius.xl, padding: Spacing.base,
    overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(244,211,109,0.25)',
    minHeight: 240, justifyContent: 'flex-end', position: 'relative',
  },
  promoBadge: {
    position: 'absolute', top: 0, right: 0,
    backgroundColor: Colors.brand.red,
    paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs,
    borderBottomLeftRadius: Radius.md, borderTopRightRadius: Radius.xl,
    zIndex: 10,
  },
  promoBadgeText: { color: Colors.brand.creamWhite, fontSize: 12, fontFamily: Fonts.heading },
  rewardIconPlaceholder: {
    width: 64, height: 64, borderRadius: Radius.md,
    backgroundColor: 'rgba(244,211,109,0.2)', marginBottom: Spacing.sm,
  },
  rewardTitle: { color: Colors.brand.yellow, fontSize: 14, marginBottom: Spacing.xs },
  rewardDesc: { color: Colors.brand.textMuted, fontSize: 11, marginBottom: Spacing.sm },
  rewardCostRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, marginBottom: Spacing.sm },
  rewardCost: { color: Colors.brand.coral, fontFamily: Fonts.heading, fontSize: 12 },
  redeemBtn: {
    backgroundColor: Colors.brand.yellow,
    paddingVertical: Spacing.sm, borderRadius: Radius.sm,
    alignItems: 'center',
  },
  redeemBtnDisabled: { backgroundColor: 'rgba(255,255,255,0.1)' },
  redeemText: { color: Colors.brand.stallionBlack, fontFamily: Fonts.heading, fontSize: 11 },

  emptyState: { padding: Spacing.xxl, alignItems: 'center' },
  emptyText: { color: Colors.brand.textMuted },

  // Quests modal
  modalOverlay: { flex: 1, backgroundColor: Colors.brand.overlayDark, justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: Colors.brand.stallionBlack,
    borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl,
    padding: Spacing.xl, paddingBottom: Platform.OS === 'ios' ? 40 : Spacing.xl,
    maxHeight: '80%',
  },
  modalHandle: {
    width: 40, height: 4, backgroundColor: Colors.brand.cardBorder,
    borderRadius: 2, alignSelf: 'center', marginBottom: Spacing.base,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.xs },
  modalTitle: { color: Colors.brand.creamWhite },
  modalSubtitle: { color: Colors.brand.textMuted, marginBottom: Spacing.base },
  divider: { height: 1, backgroundColor: Colors.brand.cardBorder, marginVertical: Spacing.xs },
  questItem: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingVertical: Spacing.md, gap: Spacing.md,
  },
  questCompleted: { opacity: 0.5 },
  questLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, flex: 1 },
  questIcon: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: Colors.brand.inputBackground,
    justifyContent: 'center', alignItems: 'center',
  },
  questTitle: { color: Colors.brand.creamWhite, fontSize: 14 },
  questDesc: { color: Colors.brand.textMuted, marginTop: 2 },
  questReward: { alignItems: 'flex-end' },
  questSparks: { color: Colors.brand.yellow, fontFamily: Fonts.heading, fontSize: 16 },
  questSparksLabel: { color: Colors.brand.textMuted, fontSize: 10, fontFamily: Fonts.functional },
});
