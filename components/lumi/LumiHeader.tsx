// =============================================================================
// LUMI HEADER — persistent across all tabs.
// Reads live values from AuthContext, PointsContext, NotificationsContext.
// Notifications are tap-through → deep-link via NotificationsContext.handleTap.
// =============================================================================

import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, X, Check } from 'lucide-react-native';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { usePoints } from '@/contexts/PointsContext';
import { useNotifications } from '@/contexts/NotificationsContext';
import type { AppNotification } from '@/types';

import WhiteLogo from '@/assets/icons/Lumi-header-white.svg';
import YellowPoints from '@/assets/icons/Point-bny-icon.svg';

export function LumiHeader() {
  const router = useRouter();
  const { user } = useAuth();
  const { balance } = usePoints();
  const { notifications, unreadCount, handleTap, markAllAsRead } = useNotifications();
  const [notifVisible, setNotifVisible] = useState(false);

  if (!user) return null;
  const firstName = user.fullName.split(' ')[0];
  const isAdmin = user.role === 'admin';

  const onNotificationPress = async (n: AppNotification) => {
    setNotifVisible(false);
    await handleTap(n);
  };

  return (
    <>
      <View style={styles.container}>
        <View style={styles.leftSection}>
            <WhiteLogo width={48} height={48} color={Colors.brand.creamWhite}/>
          <View>
            <ThemedText type="defaultSemiBold" style={styles.userName}>
              Hi, {firstName}!
            </ThemedText>
            <ThemedText type="caption" style={styles.welcomeText}>
              {isAdmin ? 'Admin' : 'Welcome back!'}
            </ThemedText>
          </View>
        </View>

        <View style={styles.rightSection}>
          {/* Sparks — students only; admins don't earn sparks */}
          {!isAdmin && (
            <TouchableOpacity
              style={styles.sparksPill}
              onPress={() => router.push('/(tabs)/exchange')}
              activeOpacity={0.8}
            >
              
              <YellowPoints width={16} height={16}/>
              <ThemedText style={styles.sparksText}>
                 {balance.toLocaleString()}
              </ThemedText>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.notificationBtn}
            onPress={() => setNotifVisible(true)}
            activeOpacity={0.8}
          >
            <Bell color={Colors.brand.stallionBlack} size={20} />
            {unreadCount > 0 && <View style={styles.unreadDot} />}
          </TouchableOpacity>
        </View>
      </View>

      {/* NOTIFICATIONS MODAL */}
      <Modal animationType="fade" transparent visible={notifVisible} onRequestClose={() => setNotifVisible(false)}>
        <View style={styles.overlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <ThemedText type="sectionHeader" style={styles.modalTitle}>Notifications</ThemedText>
              <View style={styles.modalHeaderActions}>
                {unreadCount > 0 && (
                  <TouchableOpacity onPress={markAllAsRead} hitSlop={10}>
                    <Check color={Colors.brand.green} size={20} />
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => setNotifVisible(false)} hitSlop={10}>
                  <X color={Colors.brand.red} size={24} />
                </TouchableOpacity>
              </View>
            </View>

            {notifications.length === 0 ? (
              <ThemedText type="body" style={styles.emptyText}>No notifications yet.</ThemedText>
            ) : (
              <FlatList
                data={notifications}
                keyExtractor={(item) => item.id}
                ItemSeparatorComponent={() => <View style={styles.divider} />}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[styles.notifItem, !item.read && styles.notifUnread]}
                    onPress={() => onNotificationPress(item)}
                    activeOpacity={0.7}
                  >
                    <ThemedText type="defaultSemiBold" style={styles.notifTitle}>
                      {item.title}
                    </ThemedText>
                    <ThemedText type="body" style={styles.notifMessage}>{item.message}</ThemedText>
                    <ThemedText type="caption" style={styles.notifTime}>
                      {formatRelative(item.createdAt)}
                    </ThemedText>
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.lg, paddingTop: 56, paddingBottom: Spacing.base,
    backgroundColor: Colors.brand.stallionBlack,
  },
  leftSection: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  welcomeText: { color: Colors.brand.coral },
  userName: { color: Colors.brand.creamWhite, fontSize: 24 , fontFamily: Fonts.display},
  rightSection: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  sparksPill: {
    backgroundColor: Colors.brand.yellow,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
  },
  sparksText: { color: Colors.brand.stallionBlack, fontFamily: Fonts.functional, fontSize: 16 },
  notificationBtn: {
    backgroundColor: Colors.brand.yellow,
    padding: Spacing.sm, borderRadius: Radius.pill, position: 'relative',
  },
  unreadDot: {
    position: 'absolute', top: 0, right: 0,
    width: 10, height: 10, borderRadius: 5,
    backgroundColor: Colors.brand.red,
    borderWidth: 2, borderColor: Colors.brand.stallionBlack,
  },
  overlay: {
    flex: 1, backgroundColor: Colors.brand.overlayDark,
    justifyContent: 'center', alignItems: 'center', padding: Spacing.lg,
  },
  modalCard: {
    width: '100%', backgroundColor: Colors.brand.stallionBlack,
    borderRadius: Radius.xxl, padding: Spacing.xl, maxHeight: '75%',
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  modalHeaderActions: { flexDirection: 'row', gap: Spacing.base, alignItems: 'center' },
  modalTitle: { color: Colors.brand.creamWhite },
  emptyText: { color: Colors.brand.textMuted, textAlign: 'center', paddingVertical: Spacing.xl },
  notifItem: { paddingVertical: Spacing.md, paddingHorizontal: Spacing.sm, borderRadius: Radius.md },
  notifUnread: {
    backgroundColor: Colors.brand.inputBackground,
    borderLeftWidth: 3, borderLeftColor: Colors.brand.yellow, paddingLeft: Spacing.md,
  },
  notifTitle: { color: Colors.brand.yellow, fontSize: 14, marginBottom: 2 },
  notifMessage: { color: Colors.brand.creamWhite, fontSize: 13 },
  notifTime: { color: Colors.brand.textMuted, marginTop: Spacing.xs },
  divider: { height: 1, backgroundColor: Colors.brand.cardBorder, marginVertical: Spacing.xs },
});
