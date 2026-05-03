// =============================================================================
// REWARD DETAIL
// Route: /reward/[id]
// - Full description, features, terms
// - Footer shows sparks-to-redeem pill + "Exchange Points" button
// - Tapping Exchange Points opens a confirmation modal
// - On confirm, PointsContext.redeem() runs (atomic deduction via RPC).
//   The header pill updates automatically because it subscribes to the same
//   PointsContext balance.
// =============================================================================

import React, { useEffect, useState } from 'react';
import {
  StyleSheet, View, ScrollView, TouchableOpacity, Modal, Alert, ActivityIndicator, Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, X, ChevronRight, Sparkles } from 'lucide-react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts, FontSize } from '@/constants/theme';
import * as RewardService from '@/services/reward.service';
import { RewardIcon } from '@/lib/reward-icons';
import { usePoints } from '@/contexts/PointsContext';
import type { Reward } from '@/types';


import BlobGradient from '@/assets/icons/Blob-radial-gradient.png';
import ExchangePointsBnY from '@/assets/icons/Point-bny-icon.svg';
import ExchangePointsYnB from '@/assets/icons/Point-ynb-icon.svg';
import ExchangePointsBlnY from '@/assets/icons/Point-blny-icon.svg';

export default function RewardDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { balance, redeem } = usePoints();

  const [reward, setReward] = useState<Reward | null>(null);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!id) return;
    RewardService.getRewardById(id).then(setReward);
  }, [id]);

  const canAfford = reward ? balance >= reward.cost : false;
  const remainingAfter = reward ? balance - reward.cost : 0;

  const confirmRedeem = async () => {
    if (!reward) return;
    setIsRedeeming(true);
    try {
      await redeem(reward);
      setSuccess(true);
      // Auto-dismiss after 1.5s
      setTimeout(() => {
        setSuccess(false);
        setConfirmVisible(false);
        router.back();
      }, 1500);
    } catch (e: any) {
      Alert.alert('Redemption failed', e?.message ?? 'Please try again.');
    } finally {
      setIsRedeeming(false);
    }
  };

  if (!reward) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator color={Colors.brand.yellow} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* ============ TOP BAR ============ */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.topBtn} onPress={() => router.back()}>
          <ArrowLeft color={Colors.brand.stallionBlack} size={20} />
        </TouchableOpacity>
        <View style={styles.balancePill}>
          <ExchangePointsBnY width={18} height={18}/>
          <ThemedText style={styles.balancePillText}>{balance.toLocaleString()}</ThemedText>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* ============ ICON CARD ============ */}
        <View style={styles.glowSphere}>
        <Image 
              source={BlobGradient} 
              style={styles.glowImage} 
              resizeMode="cover" 
            />
        </View>

        <View style={styles.iconCardWrapper}>
          <LinearGradient
            colors={Colors.brand.exchangeGradient}
            style={styles.iconCard}
            locations={[0, 0.5]}
            start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
          >
            <RewardIcon
              category={reward.category}
              style = {styles.bigIconCard}
            />
            <ThemedText type="sectionHeader" style={styles.iconCardTitle}>
              {reward.title}
            </ThemedText>
          </LinearGradient>
        </View>

        {/* ============ FEATURES ============ */}
        <View style={styles.section}>
          <ThemedText type="defaultSemiBold" style={styles.featuresTitle}>
            {reward.category} · {reward.cost} Sparks
          </ThemedText>
          {reward.longDescription && (
            <ThemedText type="body" style={styles.longDesc}>
              {reward.longDescription}
            </ThemedText>
          )}

          {reward.features.length > 0 && (
            <View style={styles.bulletList}>
              {reward.features.map((f, i) => (
                <View key={i} style={styles.bulletRow}>
                  <View style={styles.bullet} />
                  <ThemedText type="body" style={styles.bulletText}>{f}</ThemedText>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* ============ TERMS ============ */}
        {reward.terms.length > 0 && (
          <View style={styles.section}>
            <ThemedText type="defaultSemiBold" style={styles.termsTitle}>
              Terms and Conditions
            </ThemedText>
            <View style={styles.bulletList}>
              {reward.terms.map((t, i) => (
                <View key={i} style={styles.bulletRow}>
                  <View style={styles.bullet} />
                  <ThemedText type="body" style={styles.bulletText}>{t}</ThemedText>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* ============ FOOTER ============ */}
      <View style={styles.footer}>
        <View style={styles.footerPill}>
          <ExchangePointsYnB />
          <ThemedText style={styles.footerPillText}>
            {reward.cost} SPARKS TO REDEEM
          </ThemedText>
          <ExchangePointsYnB />
        </View>

        <TouchableOpacity
          style={[styles.footerBtn, !canAfford && styles.footerBtnDisabled]}
          onPress={() => setConfirmVisible(true)}
          disabled={!canAfford}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={Colors.brand.gradient}
            style={StyleSheet.absoluteFill}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            borderRadius={Radius.pill}
          />
          <ThemedText style={styles.footerBtnText}>
            {canAfford ? 'EXCHANGE POINTS' : 'NOT ENOUGH SPARKS'}
          </ThemedText>
        </TouchableOpacity>
      </View>

      {/* ============ CONFIRMATION MODAL ============ */}
      <Modal animationType="fade" transparent visible={confirmVisible}
             onRequestClose={() => !isRedeeming && setConfirmVisible(false)}>
        <View style={styles.modalOverlay}>
          {success ? (
            <View style={styles.successCard}>
              <ThemedText style={styles.successEmoji}>🎉</ThemedText>
              <ThemedText type="sectionHeader" style={styles.successTitle}>
                Redeemed!
              </ThemedText>
              <ThemedText type="body" style={styles.successText}>
                Check your profile for the voucher.
              </ThemedText>
            </View>
          ) : (
            <View style={styles.confirmCard}>
              {/* Reward icon tile */}
              <LinearGradient
                colors={Colors.brand.exchangeGradient}
                locations={[0, 0.5]}
                style={styles.confirmIconTile}
              >
                <RewardIcon
                  category={reward.category}
                  width={90}
                  height={90}
                />
                <ThemedText type="defaultSemiBold" style={styles.confirmIconTitle}>
                  {reward.title}
                </ThemedText>
                <ThemedText type="caption" style={styles.confirmPrompt}>
                  Are you sure you want to convert points?
                </ThemedText>
              </LinearGradient>

              {/* Conversion row */}
              <View style={styles.conversionRow}>
                <View style={styles.conversionSide}>
                  <ExchangePointsBlnY/>
                  <ThemedText type="defaultSemiBold" style={styles.conversionCost}>
                    {reward.cost}
                  </ThemedText>
                </View>
                <ThemedText style={styles.arrow}>→</ThemedText>
                <View style={styles.conversionBox}>
                  <ThemedText type="defaultSemiBold" style={styles.conversionLabel}>
                    {reward.title}
                  </ThemedText>
                </View>
              </View>

              <ThemedText type="caption" style={styles.remaining}>
                Remaining Balance: {remainingAfter.toLocaleString()}
              </ThemedText>

              {/* Actions */}
              <View style={styles.confirmActions}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setConfirmVisible(false)}
                  disabled={isRedeeming}
                >
                  <ThemedText style={styles.cancelText}>Cancel</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.confirmBtn}
                  onPress={confirmRedeem}
                  disabled={isRedeeming}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={Colors.brand.gradient}
                    style={StyleSheet.absoluteFill}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                    borderRadius={Radius.pill}
                  />
                  <ThemedText style={styles.confirmBtnText}>
                    {isRedeeming ? 'Processing...' : 'CONFIRM CONVERSION'}
                  </ThemedText>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.brand.oxfordBlue },
  scroll: { paddingBottom: 190 },

  // Top bar
  topBar: {
    paddingTop: 56, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.brand.stallionBlack,
  },
  topBtn: {
    width: 40, height: 40, backgroundColor: Colors.brand.yellow,
    borderRadius: Radius.sm, justifyContent: 'center', alignItems: 'center',
  },
  balancePill: {
    backgroundColor: Colors.brand.yellow,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
    flexDirection: 'row', alignItems: 'center', gap: 4
  },
  balancePillText: { color: Colors.brand.stallionBlack, fontFamily: Fonts.bold, fontSize: 16},

  // Icon card
  iconCardWrapper: { padding: Spacing.xxl },
  iconCard: {
    borderRadius: Radius.xxl, padding: Spacing.xxl,
    alignItems: 'center', justifyContent: 'center',
    minHeight: 280, overflow: 'hidden',
    borderWidth: 1.2, borderColor: Colors.brand.yellow,
  },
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
  bigIconCard: {
    width: 150, height: 150
    // Replace with <Image source={require('@/assets/icons/xxx.png')} />
  },
  iconCardTitle: { color: Colors.brand.yellow, fontSize: Spacing.xl, marginTop: Spacing.lg },

  // Sections
  section: { paddingHorizontal: Spacing.xxl},
  featuresTitle: { color: Colors.brand.yellow, marginBottom: Spacing.sm },
  longDesc: { color: Colors.brand.creamWhite, marginBottom: Spacing.base },
  termsTitle: { color: Colors.brand.yellow, marginBottom: Spacing.sm, marginTop: Spacing.base },
  bulletList: { gap: Spacing.sm },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  bullet: {
    width: 4, height: 4, borderRadius: 2,
    backgroundColor: Colors.brand.creamWhite,
    marginTop: 10,
  },
  bulletText: { flex: 1, color: Colors.brand.creamWhite },

  // Footer
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: Colors.brand.stallionBlack,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md, paddingBottom: 30,
    borderTopWidth: 1, borderTopColor: Colors.brand.cardBorder,
    gap: Spacing.sm,
  },
  footerPill: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing.md, paddingVertical: Spacing.sm,
  },
  footerCoin: { width: 32, height: 32, color: Colors.brand.coral },
  footerPillText: {
    color: Colors.brand.yellow, fontFamily: Fonts.heading,
    fontSize: 16, letterSpacing: 1,
  },
  footerBtn: {
    paddingVertical: Spacing.base, borderRadius: Radius.pill,
    alignItems: 'center', overflow: 'hidden',
  },
  footerBtnDisabled: { opacity: 0.3 },
  footerBtnText: {
    color: Colors.brand.creamWhite, fontFamily: Fonts.heading,
    fontSize: 16, letterSpacing: 1,
  },

  // Confirmation modal
  modalOverlay: {
    flex: 1, backgroundColor: Colors.brand.overlayDark,
    justifyContent: 'center', padding: Spacing.lg,
  },
  confirmCard: {
    backgroundColor: Colors.brand.stallionBlack,
    borderRadius: Radius.xxl, padding: Spacing.lg,
    gap: Spacing.base,
  },
  confirmIconTile: {
    borderRadius: Radius.xl, padding: Spacing.xl,
    alignItems: 'center', overflow: 'hidden',
    borderWidth: 1.2, borderColor: Colors.brand.yellow,
  },
  confirmIconTitle: { color: Colors.brand.creamWhite, fontSize: 18, marginTop: Spacing.sm },
  confirmPrompt: { color: Colors.brand.creamWhite, opacity: 0.8, marginTop: Spacing.sm, textAlign: 'center' },

  conversionRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  conversionSide: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.brand.oxfordBlue,
    borderRadius: Radius.md, padding: Spacing.base, flex: 1,
  },
  conversionCoin: { width: 32, height: 32, borderRadius: 40, backgroundColor: Colors.brand.coral },
  conversionCost: { color: Colors.brand.creamWhite, fontSize: 24 },
  conversionBox: {
    flex: 1, backgroundColor: Colors.brand.oxfordBlue,
    borderRadius: Radius.md, padding: Spacing.base,
    alignItems: 'center',
  },
  conversionLabel: { color: Colors.brand.yellow, fontSize: 16, textAlign: 'center' },
  arrow: { color: Colors.brand.yellow, fontSize: 20 },

  remaining: { color: Colors.brand.yellow, textAlign: 'center', fontSize: 16 },

  confirmActions: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.sm },
  cancelBtn: {
    flex: 1, paddingVertical: Spacing.base,
    borderRadius: Radius.pill, alignItems: 'center',
    backgroundColor: Colors.brand.red,
    borderWidth: 1, borderColor: Colors.brand.red,
  },
  cancelText: { color: Colors.brand.creamWhite, fontFamily: Fonts.heading },
  confirmBtn: {
    flex: 1.6, paddingVertical: Spacing.base,
    borderRadius: Radius.pill, alignItems: 'center',
    overflow: 'hidden',
  },
  confirmBtnText: { color: Colors.brand.stallionBlack, fontFamily: Fonts.heading, fontSize: 13 },

  // Success
  successCard: {
    backgroundColor: Colors.brand.stallionBlack,
    borderRadius: Radius.xxl, padding: Spacing.xxl,
    alignItems: 'center', gap: Spacing.sm,
  },
  successEmoji: { fontSize: 48 },
  successTitle: { color: Colors.brand.yellow },
  successText: { color: Colors.brand.textMuted, textAlign: 'center' },
});