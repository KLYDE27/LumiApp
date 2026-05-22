// =============================================================================
// STUDENT HOME
// - Quick-access query card → types a question and opens a new chat with that
//   question pre-submitted. Placeholder is always the literal hint, never
//   persisted text, to keep the UI clean.
// - Horizontal exchange-rewards strip with a trailing "See more rewards" card.
// =============================================================================

import React, { useState, useEffect } from 'react';
import {
  StyleSheet, View, ScrollView, TextInput, TouchableOpacity, Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight } from 'lucide-react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts, FontSize } from '@/constants/theme';
import * as RewardService from '@/services/reward.service';
import { RewardIcon } from '@/lib/reward-icons';
import type { Reward } from '@/types';

import BlobGradient from '@/assets/icons/Blob-radial-gradient.png';
import HomeChatLogo from '@/assets/icons/Home-Ai-Chat-Logo.png';
import HomeShareLogo from '@/assets/icons/Home-Share-Logo.png';
import HomeExchangeLogo from '@/assets/icons/Home-Exchange-Logo.png';
import ExchangePointsLogo from '@/assets/icons/Point-ynb-icon.svg';

import ChatSendButton from '@/assets/icons/Send-chat-button.svg';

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
        <View style={styles.glowSphere}>
        <Image 
              source={BlobGradient} 
              style={styles.glowImage} 
              resizeMode="cover" 
            />
        </View>
      {/* =================== LUMI CHAT CARD =================== */}
      <View style={styles.section}>
        <LinearGradient
          colors={[Colors.brand.oxfordBlue, Colors.brand.stallionBlack]}
        locations={[0, 1]}
          style={styles.chatCard}
        >
          <Image 
                source={HomeChatLogo} 
                style={styles.lumiChatIcon} 
                resizeMode="cover" 
              />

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
              <ChatSendButton />
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </View>

      {/* =================== QUICK ACCESS =================== */}
      <View style={[styles.section, styles.row]}>
        <QuickCard 
          icon={  
            <Image 
              source={HomeShareLogo} 
              style={styles.quickCardPng} // Use a PNG-specific style here
              resizeMode="contain" 
            />
          } 
          title="Share" 
          sub="FAQs"
          onPress={() => router.push('/(tabs)/share')} 
        />
        <QuickCard 
          icon={  
            <Image 
              source={HomeExchangeLogo} 
              style={styles.quickCardPng} // Use a PNG-specific style here
              resizeMode="contain" 
            />
          } 
          title="Earn Spark" 
          sub="Points"
          onPress={() => router.push('/(tabs)/exchange')} 
        />
      </View>

      {/* =================== EXCHANGE REWARDS (HORIZONTAL) =================== */}
      <View style={styles.section}>
        <ThemedText type="sectionHeader" style={styles.sectionTitle}>
          Exchange{' '}
          <ThemedText type="sectionHeader" style={styles.sectionTitleEmphasis}>
          Rewards
        </ThemedText>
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
        colors={[Colors.brand.oxfordBlue, Colors.brand.stallionBlack]}
        locations={[0, 1]}
        style={StyleSheet.absoluteFill}
      />
      
      {/* The Icon Container */}
      <View style={styles.quickCardIconContainer}>
        {icon}
      </View>

      {/* The Text Column (This fixes the stacking) */}
      <View style={styles.textColumn}>
        <ThemedText type="defaultSemiBold" style={styles.quickCardTitle}>{title}</ThemedText>
        <ThemedText type="defaultSemiBold" style={styles.quickCardSub}>{sub}</ThemedText>
      </View>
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
        locations={[0, 0.5]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
      />
      {reward.isPromo && (
        <View style={styles.promoBadge}>
          <ThemedText style={styles.promoBadgeText}>promo</ThemedText>
        </View>
      )}
      <RewardIcon
        category={reward.category}
        width={100}
        height={100} style={styles.rewardIcon}
      />
      <ThemedText type="defaultSemiBold" style={styles.rewardTitle}>{reward.title}</ThemedText>
      <ThemedText type="caption" style={styles.rewardDesc} numberOfLines={2}>{reward.description}</ThemedText>
      <View style={styles.rewardCostRow}>
        <ExchangePointsLogo width={24} height={24} />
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
  sectionTitleEmphasis: { color: Colors.brand.yellow, marginBottom: Spacing.base },

  glowSphere: {
    position: 'absolute', top: -180, right: -180,
    width: 500, height: 500, borderRadius: 80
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

  // Chat card
  chatCard: {
    borderRadius: Radius.xxl, 
    padding: Spacing.xl,
    overflow: 'hidden', 
    borderWidth: 1.5,
    borderColor: Colors.brand.yellow,
    // yellow glow shadow
    shadowColor: Colors.brand.yellow,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
    minHeight: 200, 
    // CHANGE THIS:
    justifyContent: 'center', // Centers vertically
    alignItems: 'center',      // Centers horizontally
    // backgroundColor: Colors.brand.stallionBlack, // Ensure it matches your theme
  },
  lumiIconContainer: {
    width: 64, // Increased slightly for better visual balance when centered
    height: 64, 
    borderRadius: Radius.lg,
    backgroundColor: Colors.brand.yellow,
    justifyContent: 'center', 
    alignItems: 'center',
    marginBottom: Spacing.sm, // Reduced margin to bring text closer
  },
lumiChatIcon: {
    width: 99,  // Adjust to fit your container
    height: 88,
    // Use 'contain' to ensure the logo isn't cut off
    resizeMode: 'contain', 
    // If the PNG has too much whitespace, use transform to "zoom in"
    transform: [{ scale: 1.2 }], 
  },
  chatCardTitle: { 
    color: Colors.brand.creamWhite, 
    fontSize: 24, 
    fontFamily: Fonts.display, //
    lineHeight: 30,
    textAlign: 'center',
    marginBottom: Spacing.xs, 
  },
  chatCardTitleAccent: { 
    color: Colors.brand.yellow, 
    fontSize: 24, 
    fontFamily: Fonts.display 
  },
  chatCardSubtitle: { 
    // REMOVE fixed width
    color: Colors.brand.textMuted, 
    fontSize: 12, 
    fontFamily: Fonts.body, 
    lineHeight: 16, 
    textAlign: 'center',
    marginBottom: Spacing.lg, // Creates space before the input row
  },
  chatInputRow: {
    flexDirection: 'row',
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: Radius.pill, alignItems: 'center',
    paddingLeft: Spacing.base, paddingRight: Spacing.xs,
    borderWidth: 1, borderColor: Colors.brand.yellow,
    paddingVertical: Spacing.xs,
    gap: Spacing.md,
  },
  chatInput: {
    flex: 1, color: Colors.brand.creamWhite,
    fontFamily: Fonts.body, fontSize: 14,
    paddingVertical: Spacing.sm,
  },
  chatSendBtn: {
    backgroundColor: Colors.brand.yellow,
    width: 42, height: 42, borderRadius: 18,
    justifyContent: 'center', alignItems: 'center',
  },

  // Quick cards
  quickCard: {
    flex: 1,
    flexDirection: 'row', // [Icon] [TextColumn]
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.brand.stallionBlack,
    borderRadius: Radius.xl,
    overflow: 'hidden', // Cuts off the icon's extra padding
    minHeight: 80,
        borderWidth: 1.5,
    borderColor: Colors.brand.yellow,
    // yellow glow shadow
    shadowColor: Colors.brand.yellow,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  quickCardIconContainer: {
    // This is just a wrapper for the image
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickCardPng: {
    width: 80, // Bigger size to allow for negative margin
    height: 80,
    marginLeft: -6, // Forces the PNG to the far left edge
  },
  textColumn: {
    flex: 1,
    flexDirection: 'column', // Stacks Title on top of Sub
    justifyContent: 'center',
    paddingRight: Spacing.sm,
  },
  quickCardTitle: { 
    color: Colors.brand.creamWhite,
    fontSize: FontSize.body, // Slightly smaller for horizontal fit
  },
  quickCardSub: { 
    color: Colors.brand.yellow,
    fontSize: FontSize.body, // Slightly smaller for horizontal fit
    marginTop: -2, // Pulls the subtext closer to the title
  },
  // Reward cards (horizontal)
  rewardScroll: { gap: Spacing.md, paddingRight: Spacing.lg },
  rewardCard: {
    width: 180, borderRadius: Radius.xl, padding: Spacing.base,
    overflow: 'hidden', borderWidth: 1, borderColor: Colors.brand.cardBorder,
    minHeight: 220, justifyContent: 'center', alignItems: 'flex-start'
  },
  promoBadge: {
    position: 'absolute', top: 0, right: 0,
    backgroundColor: Colors.brand.red,
    paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs,
    borderBottomLeftRadius: Radius.md, borderTopRightRadius: Radius.xl,
    zIndex: 10
  },
  promoBadgeText: { color: Colors.brand.creamWhite, fontSize: 12, fontFamily: Fonts.heading },
  rewardIcon: {
    width: 100, height: 100,
    marginBottom: Spacing.md,
    alignSelf: 'center',
    justifyContent: 'center',
    color: Colors.brand.creamWhite, // Tint color for SVGs
    zIndex: 99, // Ensure icons appear above the gradient background
  },
  rewardTitle: { color: Colors.brand.yellow, fontSize: 16 },
  rewardDesc: { color: Colors.brand.creamWhite, marginTop: Spacing.xs, marginBottom: Spacing.sm, fontSize: 12 },
  rewardCostRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  rewardCostText: { color: Colors.brand.yellow, fontFamily: Fonts.heading, fontSize: 16 },

  // See More card
  seeMoreCard: {
    width: 130, borderRadius: Radius.xl,
    backgroundColor: Colors.brand.stallionBlack,
    borderWidth: 1.5,
    borderColor: Colors.brand.yellow,
    // yellow glow shadow
    shadowColor: Colors.brand.yellow,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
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