import React, { useEffect, useState } from 'react';
import { 
  StyleSheet, View, TouchableOpacity, FlatList, Modal, 
  TextInput, Alert, Platform, KeyboardAvoidingView, ScrollView,
  ActivityIndicator 
} from 'react-native';
import { ArrowLeft, ChevronsRight, X, Check, XCircle, Paperclip, FileText } from 'lucide-react-native';
import { useRouter, Stack } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import * as KnowledgeService from '@/services/knowledge.service';
import { useAuth } from '@/contexts/AuthContext'; // Needed for reviewedBy ID
import type { Contribution } from '@/types';

export default function PendingApprovalsScreen() {
  const router = useRouter();
  const { user } = useAuth(); // Get admin user context[cite: 11]

  const [items, setItems] = useState<Contribution[]>([]);
  const [selected, setSelected] = useState<Contribution | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [reviewing, setReviewing] = useState(false);

  const loadPending = async () => {
    const data = await KnowledgeService.getContributions({ status: 'pending' });
    setItems(data);
  };

  useEffect(() => {
    loadPending();
  }, []);

  // Handle Approve/Reject logic and Spark rewards[cite: 9, 11]
  const submitReview = async (decision: 'approve' | 'reject') => {
    if (!selected || !user) return;
    setReviewing(true);
    try {
      await KnowledgeService.reviewContribution(
        selected.id,
        decision,
        user.id,
        adminNote.trim() || undefined
      );
      await loadPending(); // Refresh list after review
      setSelected(null);
      setAdminNote('');
      Alert.alert(
        decision === 'approve' ? 'Approved' : 'Rejected',
        decision === 'approve' ? 'Student has been awarded Sparks.' : 'Suggestion has been declined.'
      );
    } catch (e: any) {
      Alert.alert('Review failed', e?.message ?? 'Please try again.');
    } finally {
      setReviewing(false);
    }
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header */}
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
      </ThemedText>

      {/* List of Pending Items */}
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
            onPress={() => setSelected(item)} // Open Modal[cite: 11]
          >
            <View style={styles.cardHeader}>
              <ThemedText type="defaultSemiBold" style={styles.status}>
                Pending Review
              </ThemedText>
              <ChevronsRight color={Colors.brand.yellow} size={22} />
            </View>
            <ThemedText type="body" style={styles.content} numberOfLines={2}>
              {item.content}
            </ThemedText>
            <View style={styles.meta}>
              <ThemedText type="caption" style={styles.metaText}>
                {item.userName ?? 'Anonymous'} · {item.category}
              </ThemedText>
              <ThemedText type="caption" style={styles.metaText}>
                {formatRelative(item.submittedAt)}
              </ThemedText>
            </View>
          </TouchableOpacity>
        )}
      />

      {/* ============ REVIEW MODAL (Adapted from share.tsx) ============ */}
      <Modal
        animationType="slide"
        transparent
        visible={!!selected}
        onRequestClose={() => !reviewing && setSelected(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <ScrollView contentContainerStyle={styles.modalScrollContent} keyboardShouldPersistTaps="handled">
            <View style={styles.modalCard}>
              <View style={styles.modalHandle} />

              <View style={styles.modalHeader}>
                <ThemedText type="sectionHeader" style={styles.modalTitle}>Review Suggestion</ThemedText>
                <TouchableOpacity onPress={() => setSelected(null)} disabled={reviewing}>
                  <X color={Colors.brand.red} size={24} />
                </TouchableOpacity>
              </View>

              {selected && (
                <>
                  <ThemedText type="caption" style={styles.modalLabel}>SUBMITTED BY</ThemedText>
                  <ThemedText type="body" style={styles.modalValue}>
                    {selected.userName ?? 'Unknown'} · {formatDate(selected.submittedAt)}
                  </ThemedText>

                  <ThemedText type="caption" style={styles.modalLabel}>CONTENT</ThemedText>
                  <View style={styles.contentBlock}>
                    <ThemedText type="body" style={{ color: Colors.brand.creamWhite, lineHeight: 22 }}>
                      {selected.content}
                    </ThemedText>
                  </View>

                  {selected.attachments.length > 0 && (
                    <View style={{ marginTop: Spacing.sm }}>
                      <ThemedText type="caption" style={styles.modalLabel}>ATTACHMENTS (+50 Bonus)</ThemedText>
                      {selected.attachments.map((att) => (
                        <View key={att.id} style={styles.attachmentRow}>
                          <Paperclip color={Colors.brand.yellow} size={14} />
                          <ThemedText type="body" style={styles.attachmentName} numberOfLines={1}>
                            {att.fileName}
                          </ThemedText>
                        </View>
                      ))}
                    </View>
                  )}

                  <ThemedText type="caption" style={styles.modalLabel}>ADMIN NOTE (Optional)</ThemedText>
                  <TextInput
                    value={adminNote}
                    onChangeText={setAdminNote}
                    placeholder="Feedback for the student..."
                    placeholderTextColor={Colors.brand.textMuted}
                    style={styles.noteInput}
                    multiline maxLength={200}
                  />

                  <View style={styles.reviewActions}>
                    <TouchableOpacity
                      style={[styles.rejectBtn, reviewing && { opacity: 0.5 }]}
                      onPress={() => submitReview('reject')}
                      disabled={reviewing}
                    >
                      <XCircle color={Colors.brand.creamWhite} size={18} />
                      <ThemedText style={styles.rejectText}>Reject</ThemedText>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[styles.approveBtn, reviewing && { opacity: 0.5 }]}
                      onPress={() => submitReview('approve')}
                      disabled={reviewing}
                    >
                      <LinearGradient
                        colors={Colors.brand.gradient}
                        style={StyleSheet.absoluteFill}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                        borderRadius={Radius.pill}
                      />
                      {reviewing ? (
                        <ActivityIndicator color={Colors.brand.stallionBlack} />
                      ) : (
                        <>
                          <Check color={Colors.brand.stallionBlack} size={18} />
                          <ThemedText style={styles.approveText}>
                            Approve (+{50 + (selected.attachments.length > 0 ? 50 : 0)} Sparks)
                          </ThemedText>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

// Helper Functions[cite: 10, 11]
function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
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
    paddingTop: 56, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.base,
    backgroundColor: Colors.brand.stallionBlack,
  },
  backBtn: {
    width: 40, height: 40, backgroundColor: Colors.brand.yellow,
    borderRadius: Radius.sm, justifyContent: 'center', alignItems: 'center',
  },
  headerTitle: { color: Colors.brand.creamWhite },
  subtitle: {
    color: Colors.brand.textMuted, paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.base, paddingBottom: Spacing.sm,
  },
  listContent: { paddingHorizontal: Spacing.base, paddingTop: Spacing.sm, paddingBottom: 40 },
  card: {
    backgroundColor: '#00172E', borderRadius: Radius.xl, 
    padding: Spacing.base, borderWidth: 1, borderColor: Colors.brand.yellow,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.xs },
  status: { color: Colors.brand.yellow, fontSize: 16 },
  content: { color: Colors.brand.creamWhite, fontSize: 14, lineHeight: 16 },
  meta: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.sm },
  metaText: { color: Colors.brand.textMuted, fontFamily: Fonts.functional },
  emptyText: { color: Colors.brand.textMuted, textAlign: 'center', paddingVertical: Spacing.xxl },

  // Modal Styles[cite: 11]
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalScrollContent: { flexGrow: 1, justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: Colors.brand.stallionBlack,
    borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl,
    padding: Spacing.xl, paddingBottom: Platform.OS === 'ios' ? 40 : Spacing.xl,
  },
  modalHandle: { width: 40, height: 4, backgroundColor: '#333', borderRadius: 2, alignSelf: 'center', marginBottom: Spacing.md },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.base },
  modalTitle: { color: Colors.brand.creamWhite },
  modalLabel: { color: Colors.brand.textMuted, fontSize: 10, letterSpacing: 1, marginTop: Spacing.md, marginBottom: 4 },
  modalValue: { color: Colors.brand.creamWhite, fontSize: 14 },
  contentBlock: { backgroundColor: '#00172E', borderRadius: Radius.lg, padding: Spacing.base, borderWidth: 1, borderColor: '#1A2C3E' },
  attachmentRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginTop: 4 },
  attachmentName: { color: Colors.brand.yellow, fontSize: 13 },
  noteInput: {
    backgroundColor: '#00172E', borderRadius: Radius.lg, padding: Spacing.base,
    color: Colors.brand.creamWhite, borderWidth: 1, borderColor: '#1A2C3E',
    minHeight: 80, textAlignVertical: 'top', marginTop: 4
  },
  reviewActions: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.xl },
  rejectBtn: { flex: 1, flexDirection: 'row', gap: 8, paddingVertical: 14, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.brand.red },
  rejectText: { color: Colors.brand.creamWhite, fontFamily: Fonts.heading, fontSize: 13 },
  approveBtn: { flex: 1.5, flexDirection: 'row', gap: 8, paddingVertical: 14, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  approveText: { color: Colors.brand.stallionBlack, fontFamily: Fonts.heading, fontSize: 13 },
});