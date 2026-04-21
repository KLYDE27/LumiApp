// =============================================================================
// STUDENT / ADMIN PROFILE
// Works for both roles. The admin tab bar imports this same file.
// =============================================================================

import React, { useState } from 'react';
import {
  StyleSheet, View, ScrollView, TouchableOpacity, Switch, Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  User, Bell, Lock, HelpCircle, LogOut, ChevronRight,
  Sparkles, Award, MessageSquare,
} from 'lucide-react-native';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { usePoints } from '@/contexts/PointsContext';

type SettingItem = {
  id: string;
  label: string;
  icon: React.ReactNode;
  type: 'navigate' | 'toggle' | 'action';
  danger?: boolean;
};

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const { balance } = usePoints();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);

  if (!user) return null;
  const isAdmin = user.role === 'admin';
  const avatarInitial = user.fullName.charAt(0);

  const handleLogout = async () => {
    setLogoutModalVisible(false);
    await signOut();
    // useProtectedRoute redirects to /(auth)/login
  };

  const SETTINGS: SettingItem[] = [
    { id: 'account',       label: 'Account Settings',  icon: <User color={Colors.brand.yellow} size={20} />,        type: 'navigate' },
    { id: 'notifications', label: 'Notifications',     icon: <Bell color={Colors.brand.yellow} size={20} />,        type: 'toggle' },
    { id: 'privacy',       label: 'Privacy & Security',icon: <Lock color={Colors.brand.yellow} size={20} />,        type: 'navigate' },
    { id: 'help',          label: 'Help & Support',    icon: <HelpCircle color={Colors.brand.yellow} size={20} />,  type: 'navigate' },
    { id: 'logout',        label: 'Log Out',           icon: <LogOut color={Colors.brand.red} size={20} />,         type: 'action', danger: true },
  ];

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: Spacing.xxxl }}>
        {/* ============ HERO ============ */}
        <LinearGradient colors={['#1A2E40', '#00264D']} style={styles.heroBanner}>
          <View style={styles.glowSphere} />
          <View style={[styles.avatar, { backgroundColor: Colors.brand.coral }]}>
            <ThemedText style={styles.avatarInitial}>{avatarInitial}</ThemedText>
          </View>
          <ThemedText type="sectionHeader" style={styles.userName}>{user.fullName}</ThemedText>
          <ThemedText type="caption" style={styles.userEmail}>{user.email}</ThemedText>

          <View style={[styles.roleBadge, isAdmin && styles.roleBadgeAdmin]}>
            <ThemedText style={styles.roleBadgeText}>
              {isAdmin ? '⚙️ Admin' : '🎓 Student'}
            </ThemedText>
          </View>

          {user.department && (
            <ThemedText type="caption" style={styles.department}>
              {user.department}{user.studentId ? ` · ${user.studentId}` : ''}
            </ThemedText>
          )}
        </LinearGradient>

        {/* ============ STUDENT STATS ============ */}
        {!isAdmin && (
          <View style={styles.statsRow}>
            <StatPill icon={<Sparkles color={Colors.brand.yellow} size={16} />} value={balance.toLocaleString()} label="Sparks" />
            <View style={styles.statDivider} />
            <StatPill icon={<Award color={Colors.brand.coral} size={16} />} value={String(user.totalContributions)} label="Contributions" />
            <View style={styles.statDivider} />
            <StatPill icon={<MessageSquare color={Colors.brand.yellow} size={16} />} value={String(user.totalChats)} label="Chats" />
          </View>
        )}

        {/* ============ SETTINGS ============ */}
        <View style={styles.section}>
          <ThemedText type="sectionHeader" style={styles.sectionTitle}>Settings</ThemedText>
          <View style={styles.settingsList}>
            {SETTINGS.map((item, i) => (
              <SettingRow
                key={item.id}
                item={item}
                isLast={i === SETTINGS.length - 1}
                notifValue={notificationsEnabled}
                onToggle={() => setNotificationsEnabled((v) => !v)}
                onAction={item.id === 'logout' ? () => setLogoutModalVisible(true) : () => {}}
              />
            ))}
          </View>
        </View>

        <ThemedText type="caption" style={styles.versionText}>
          Lumi AI v1.0.0 · PUP Manila
        </ThemedText>
      </ScrollView>

      {/* ============ LOGOUT CONFIRM ============ */}
      <Modal animationType="fade" transparent visible={logoutModalVisible}
             onRequestClose={() => setLogoutModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ThemedText type="sectionHeader" style={styles.modalTitle}>Log Out?</ThemedText>
            <ThemedText type="body" style={styles.modalBody}>
              You'll need to sign in again to access Lumi AI.
            </ThemedText>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setLogoutModalVisible(false)}>
                <ThemedText style={styles.cancelText}>Cancel</ThemedText>
              </TouchableOpacity>
              <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
                <ThemedText style={styles.logoutText}>Log Out</ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function StatPill({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <View style={styles.statPill}>
      {icon}
      <ThemedText type="defaultSemiBold" style={styles.statValue}>{value}</ThemedText>
      <ThemedText type="caption" style={styles.statLabel}>{label}</ThemedText>
    </View>
  );
}

function SettingRow({
  item, isLast, notifValue, onToggle, onAction,
}: {
  item: SettingItem; isLast: boolean;
  notifValue: boolean; onToggle: () => void; onAction: () => void;
}) {
  return (
    <>
      <TouchableOpacity
        style={styles.settingRow}
        onPress={item.type === 'action' ? onAction : undefined}
        activeOpacity={item.type !== 'toggle' ? 0.7 : 1}
      >
        <View style={styles.settingLeft}>
          <View style={styles.settingIcon}>{item.icon}</View>
          <ThemedText
            type="body"
            style={[styles.settingLabel, item.danger && { color: Colors.brand.red }]}
          >
            {item.label}
          </ThemedText>
        </View>
        {item.type === 'toggle' ? (
          <Switch
            value={notifValue} onValueChange={onToggle}
            trackColor={{ false: Colors.brand.cardBorder, true: Colors.brand.yellow }}
            thumbColor={Colors.brand.creamWhite}
          />
        ) : (
          <ChevronRight color={item.danger ? Colors.brand.red : Colors.brand.textMuted} size={20} />
        )}
      </TouchableOpacity>
      {!isLast && <View style={styles.rowDivider} />}
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.brand.oxfordBlue },
  heroBanner: {
    paddingHorizontal: Spacing.lg, paddingTop: Spacing.xl,
    paddingBottom: Spacing.xxl, alignItems: 'center', overflow: 'hidden',
  },
  glowSphere: {
    position: 'absolute', top: -30, right: -30,
    width: 160, height: 160, borderRadius: 80,
    backgroundColor: Colors.brand.coral, opacity: 0.15,
  },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: Spacing.md,
    borderWidth: 3, borderColor: Colors.brand.yellow,
  },
  avatarInitial: { fontFamily: Fonts.heading, fontSize: 32, color: Colors.brand.creamWhite },
  userName: { color: Colors.brand.creamWhite, marginBottom: Spacing.xs },
  userEmail: { color: Colors.brand.textMuted, marginBottom: Spacing.md },
  roleBadge: {
    backgroundColor: Colors.brand.yellow,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs,
    borderRadius: Radius.pill, marginBottom: Spacing.sm,
  },
  roleBadgeAdmin: { backgroundColor: Colors.brand.coral },
  roleBadgeText: { color: Colors.brand.stallionBlack, fontFamily: Fonts.heading, fontSize: 12 },
  department: { color: Colors.brand.textMuted, textAlign: 'center' },

  statsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.brand.stallionBlack,
    marginHorizontal: Spacing.lg, marginTop: Spacing.lg,
    borderRadius: Radius.xl, paddingVertical: Spacing.base,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },
  statPill: { flex: 1, alignItems: 'center', gap: Spacing.xs },
  statDivider: { width: 1, backgroundColor: Colors.brand.cardBorder, marginVertical: Spacing.sm },
  statValue: { color: Colors.brand.creamWhite, fontSize: 18 },
  statLabel: { color: Colors.brand.textMuted },

  section: { paddingHorizontal: Spacing.lg, marginTop: Spacing.xl },
  sectionTitle: { color: Colors.brand.creamWhite, marginBottom: Spacing.base },
  settingsList: {
    backgroundColor: Colors.brand.stallionBlack,
    borderRadius: Radius.xl, paddingHorizontal: Spacing.base,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },
  settingRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingVertical: Spacing.base,
  },
  settingLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  settingIcon: {
    width: 36, height: 36, borderRadius: Radius.sm,
    backgroundColor: Colors.brand.inputBackground,
    justifyContent: 'center', alignItems: 'center',
  },
  settingLabel: { color: Colors.brand.creamWhite },
  rowDivider: { height: 1, backgroundColor: Colors.brand.cardBorder },
  versionText: { color: Colors.brand.textMuted, textAlign: 'center', marginTop: Spacing.xl },

  modalOverlay: {
    flex: 1, backgroundColor: Colors.brand.overlayDark,
    justifyContent: 'center', padding: Spacing.xl,
  },
  modalCard: {
    backgroundColor: Colors.brand.stallionBlack,
    borderRadius: Radius.xxl, padding: Spacing.xl,
  },
  modalTitle: { color: Colors.brand.creamWhite, marginBottom: Spacing.sm },
  modalBody: { color: Colors.brand.textMuted, marginBottom: Spacing.xl },
  modalActions: { flexDirection: 'row', gap: Spacing.md },
  cancelBtn: {
    flex: 1, paddingVertical: Spacing.base,
    borderRadius: Radius.xl, alignItems: 'center',
    backgroundColor: Colors.brand.inputBackground,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },
  cancelText: { color: Colors.brand.creamWhite, fontFamily: Fonts.heading },
  logoutBtn: {
    flex: 1, paddingVertical: Spacing.base,
    borderRadius: Radius.xl, alignItems: 'center',
    backgroundColor: Colors.brand.red,
  },
  logoutText: { color: Colors.brand.creamWhite, fontFamily: Fonts.heading },
});
