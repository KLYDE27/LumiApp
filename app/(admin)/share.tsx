// =============================================================================
// ADMIN SHARE — Knowledge Management Hub
//   Hero "Knowledge Management"
//   → Pending Approval (yellow pill) + Verified Today (green pill)
//   → UPLOAD BUTTON (below pills, per requirements)
//   → Suggestion List with search bar + category filter
//   → Each row is tappable → opens review modal (Approve / Reject)
// Admins are the only role who can upload to the knowledge base.
// =============================================================================

import React, { useEffect, useMemo, useState } from 'react';
import {
  StyleSheet, View, ScrollView, TouchableOpacity, Modal, TextInput,
  Alert, Platform, KeyboardAvoidingView, ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ChevronsRight, Upload, Search, X, Check, XCircle, FileText, Paperclip, ChevronDown,
} from 'lucide-react-native';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import * as KnowledgeService from '@/services/knowledge.service';
import { useAuth } from '@/contexts/AuthContext';
import type { Contribution, ContributionCategory, KnowledgeDocument } from '@/types';

import LumiGradientLogo from '@/assets/icons/Lumi-gradient-icon.svg'

const CATEGORY_FILTER: (ContributionCategory | 'All')[] = [
  'All', 'Enrollment', 'Scholarship', 'Registrar', 'Internship',
  'Library', 'Payment', 'Facilities', 'Other',
];

export default function AdminShareScreen() {
  const { user } = useAuth();

  const [contribs, setContribs] = useState<Contribution[]>([]);
  const [docs, setDocs] = useState<KnowledgeDocument[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ContributionCategory | 'All'>('All');
  const [showFilter, setShowFilter] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Review modal state
  const [selected, setSelected] = useState<Contribution | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [reviewing, setReviewing] = useState(false);

  // -----------------------------------------------------------------------
  // Load all contributions + docs on mount
  // -----------------------------------------------------------------------
  const loadData = async () => {
    const [c, d] = await Promise.all([
      KnowledgeService.getContributions(),
      KnowledgeService.getDocuments(),
    ]);
    setContribs(c);
    setDocs(d);
  };

  useEffect(() => { loadData(); }, []);

  // -----------------------------------------------------------------------
  // Derived counts (for the stat pills)
  // -----------------------------------------------------------------------
  const pendingCount = useMemo(() => contribs.filter((c) => c.status === 'pending').length, [contribs]);
  const verifiedTodayCount = useMemo(() => {
    const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
    return contribs.filter((c) => {
      if (c.status !== 'approved' || !c.reviewedAt) return false;
      return new Date(c.reviewedAt) >= todayStart;
    }).length;
  }, [contribs]);

  // -----------------------------------------------------------------------
  // Apply filters to the suggestion list
  // -----------------------------------------------------------------------
  const visible = useMemo(() => {
    let list = contribs;
    if (categoryFilter !== 'All') list = list.filter((c) => c.category === categoryFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (c) =>
          c.content.toLowerCase().includes(q) ||
          (c.subject ?? '').toLowerCase().includes(q) ||
          (c.userName ?? '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [contribs, categoryFilter, search]);

  // -----------------------------------------------------------------------
  // Upload a document to the knowledge base (admin only).
  // Uses expo-document-picker; falls back gracefully if unavailable.
  // -----------------------------------------------------------------------
  const uploadDocument = async () => {
    if (!user) return;
    try {
      const DocumentPicker = await import('expo-document-picker').catch(() => null);
      if (!DocumentPicker) {
        Alert.alert('Not available', 'Install expo-document-picker to enable uploads.');
        return;
      }

      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'application/msword',
               'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        multiple: false,
      });
      if (result.canceled) return;

      const asset = result.assets[0];
      setIsUploading(true);
      const doc = await KnowledgeService.uploadDocument(
        { uri: asset.uri, name: asset.name, mimeType: asset.mimeType ?? 'application/pdf', size: asset.size ?? 0 },
        'Memo',
        user.id
      );
      setDocs((list) => [doc, ...list]);
      Alert.alert('Uploaded', `${asset.name} added to the knowledge base.`);
    } catch (e: any) {
      Alert.alert('Upload failed', e?.message ?? 'Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  // -----------------------------------------------------------------------
  // Approve / reject a contribution
  // KnowledgeService.reviewContribution handles the sparks award automatically
  // when decision === 'approve'.
  // -----------------------------------------------------------------------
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
      await loadData();
      setSelected(null);
      setAdminNote('');
    } catch (e: any) {
      Alert.alert('Review failed', e?.message ?? 'Please try again.');
    } finally {
      setReviewing(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: Spacing.xxxl }}>
        {/* ============ HERO ============ */}
        <View style={styles.heroBanner}>
          <View style={styles.heroLogoRow}>
            <LumiGradientLogo style={styles.heroLogo} />
            <ThemedText type="sectionHeader" style={styles.heroTitle}>
              Knowledge{'\n'}
              <ThemedText type="sectionHeader" style={styles.heroTitle}>Management</ThemedText>
            </ThemedText>
          </View>

          {/* Stat pills */}
          <View style={styles.pillRow}>
            <View style={[styles.statPill, { backgroundColor: Colors.brand.yellow }]}>
              <ThemedText style={styles.statPillLabel}>Pending{'\n'}Approval</ThemedText>
              <ThemedText style={styles.statPillValue}>{pendingCount}</ThemedText>
            </View>
            <View style={[styles.statPill, { backgroundColor: Colors.brand.green }]}>
              <ThemedText style={[styles.statPillLabel, { color: Colors.brand.creamWhite }]}>
                Verified{'\n'}Today
              </ThemedText>
              <ThemedText style={[styles.statPillValue, { color: Colors.brand.creamWhite }]}>
                {verifiedTodayCount}
              </ThemedText>
            </View>
          </View>

          {/* ===== UPLOAD BUTTON (below pills per requirements) ===== */}
          <TouchableOpacity
            style={styles.uploadBtn}
            onPress={uploadDocument}
            disabled={isUploading}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={Colors.brand.gradient}
              style={StyleSheet.absoluteFill}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              borderRadius={Radius.pill}
            />
            {isUploading ? (
              <ActivityIndicator color={Colors.brand.stallionBlack} />
            ) : (
              <>
                <Upload color={Colors.brand.stallionBlack} size={24} style={ {zIndex: 10}} />
                <ThemedText style={styles.uploadBtnText}>Upload Document to Knowledge Base</ThemedText>
              </>
            )}
          </TouchableOpacity>

          <ThemedText type="caption" style={styles.uploadHint}>
            {docs.length} document{docs.length === 1 ? '' : 's'} in knowledge base · PDF, DOC, DOCX
          </ThemedText>
        </View>

        {/* ============ SUGGESTION LIST ============ */}
        <View style={styles.section}>
          <ThemedText type="sectionHeader" style={styles.sectionTitle}>
            <ThemedText type="sectionHeader" style={{ color: Colors.brand.yellow }}>Suggestion </ThemedText>
            List
          </ThemedText>

          {/* Search + filter toggle */}
          <View style={styles.searchRow}>
            <View style={styles.searchBar}>
              <Search color={Colors.brand.textMuted} size={18} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search suggestions..."
                placeholderTextColor={Colors.brand.textMuted}
                style={styles.searchInput}
              />
            </View>
            <TouchableOpacity
              style={[styles.filterBtn, showFilter && styles.filterBtnActive]}
              onPress={() => setShowFilter((v) => !v)}
            >
              <ThemedText style={[styles.filterBtnText, showFilter && { color: Colors.brand.stallionBlack }]}>
                {categoryFilter === 'All' ? 'Filter' : categoryFilter}
              </ThemedText>
              <ChevronDown
                size={14}
                color={showFilter ? Colors.brand.stallionBlack : Colors.brand.creamWhite}
              />
            </TouchableOpacity>
          </View>

          {showFilter && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterChips}
            >
              {CATEGORY_FILTER.map((cat) => {
                const active = categoryFilter === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                    onPress={() => { setCategoryFilter(cat); setShowFilter(false); }}
                  >
                    <ThemedText style={[styles.filterChipText, active && { color: Colors.brand.stallionBlack }]}>
                      {cat}
                    </ThemedText>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          {/* List */}
          <View style={{ gap: Spacing.md, marginTop: Spacing.base }}>
            {visible.length === 0 ? (
              <ThemedText type="body" style={styles.emptyText}>
                No suggestions match this filter.
              </ThemedText>
            ) : (
              visible.map((c) => (
                <SuggestionCard key={c.id} contrib={c} onPress={() => setSelected(c)} />
              ))
            )}
          </View>
        </View>
      </ScrollView>

      {/* ============ REVIEW MODAL ============ */}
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
                <ThemedText type="sectionHeader" style={styles.modalTitle}>
                  Review Suggestion
                </ThemedText>
                <TouchableOpacity onPress={() => setSelected(null)} disabled={reviewing}>
                  <X color={Colors.brand.red} size={24} />
                </TouchableOpacity>
              </View>

              {selected && (
                <>
                  <StatusBadge status={selected.status} />

                  <ThemedText type="caption" style={styles.modalLabel}>SUBMITTED BY</ThemedText>
                  <ThemedText type="body" style={styles.modalValue}>
                    {selected.userName ?? 'Unknown user'} · {formatDate(selected.submittedAt)}
                  </ThemedText>

                  <ThemedText type="caption" style={styles.modalLabel}>CATEGORY · SUBJECT</ThemedText>
                  <ThemedText type="body" style={styles.modalValue}>
                    {selected.category}
                    {selected.subject ? ` · ${selected.subject}` : ''}
                  </ThemedText>

                  <ThemedText type="caption" style={styles.modalLabel}>CONTENT</ThemedText>
                  <View style={styles.contentBlock}>
                    <ThemedText type="body" style={{ color: Colors.brand.creamWhite, lineHeight: 22 }}>
                      {selected.content}
                    </ThemedText>
                  </View>

                  {selected.attachments.length > 0 && (
                    <>
                      <ThemedText type="caption" style={styles.modalLabel}>
                        ATTACHMENTS (+50 Sparks bonus on approve)
                      </ThemedText>
                      <View style={{ gap: Spacing.sm }}>
                        {selected.attachments.map((att) => (
                          <View key={att.id} style={styles.attachmentRow}>
                            <Paperclip color={Colors.brand.yellow} size={14} />
                            <FileText color={Colors.brand.yellow} size={16} />
                            <ThemedText type="body" style={styles.attachmentName} numberOfLines={1}>
                              {att.fileName}
                            </ThemedText>
                          </View>
                        ))}
                      </View>
                    </>
                  )}

                  {selected.status === 'pending' && (
                    <>
                      <ThemedText type="caption" style={styles.modalLabel}>
                        ADMIN NOTE (optional, shown to student if rejected)
                      </ThemedText>
                      <TextInput
                        value={adminNote}
                        onChangeText={setAdminNote}
                        placeholder="e.g. Already covered in Handbook §4.2"
                        placeholderTextColor={Colors.brand.textMuted}
                        style={styles.noteInput}
                        multiline maxLength={200} textAlignVertical="top"
                      />
                    </>
                  )}

                  {selected.adminNote && (
                    <>
                      <ThemedText type="caption" style={styles.modalLabel}>ADMIN NOTE</ThemedText>
                      <View style={styles.contentBlock}>
                        <ThemedText type="body" style={{ color: Colors.brand.creamWhite }}>
                          {selected.adminNote}
                        </ThemedText>
                      </View>
                    </>
                  )}

                  {selected.status === 'pending' ? (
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
                        activeOpacity={0.85}
                      >
                        <LinearGradient
                          colors={Colors.brand.gradient}
                          style={StyleSheet.absoluteFill}
                          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                          borderRadius={Radius.pill}
                        />
                        <Check color={Colors.brand.stallionBlack} size={18} />
                        <ThemedText style={styles.approveText}>
                          Approve (+{50 + (selected.attachments.length > 0 ? 50 : 0)} Sparks)
                        </ThemedText>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={styles.reviewedNote}>
                      <ThemedText type="caption" style={{ color: Colors.brand.textMuted }}>
                        Reviewed {selected.reviewedAt ? formatDate(selected.reviewedAt) : ''}
                      </ThemedText>
                    </View>
                  )}
                </>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

// ---------------- Sub-components ----------------
function SuggestionCard({ contrib, onPress }: { contrib: Contribution; onPress: () => void }) {
  const statusColor =
    contrib.status === 'pending' ? Colors.brand.yellow :
    contrib.status === 'approved' ? Colors.brand.green :
    Colors.brand.red;
  const statusLabel =
    contrib.status === 'pending' ? 'Pending Approval' :
    contrib.status === 'approved' ? 'Approved' :
    'Rejected';

  return (
    <TouchableOpacity style={[styles.suggestionCard, { borderColor: statusColor }]} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.suggestionTop}>
        <ThemedText type="defaultSemiBold" style={[styles.suggestionStatus, { color: statusColor }]}>
          {statusLabel}
        </ThemedText>
        <ChevronsRight color={statusColor} size={22} />
      </View>
      <ThemedText type="body" style={styles.suggestionContent} numberOfLines={2}>
        {contrib.content}
      </ThemedText>
      <View style={styles.suggestionMeta}>
        <ThemedText type="caption" style={{ color: Colors.brand.textMuted }}>
          {contrib.category}
          {contrib.subject ? ` · ${contrib.subject}` : ''}
        </ThemedText>
        <ThemedText type="caption" style={{ color: Colors.brand.textMuted }}>
          {formatRelative(contrib.submittedAt)}
        </ThemedText>
      </View>
    </TouchableOpacity>
  );
}

function StatusBadge({ status }: { status: Contribution['status'] }) {
  const color = status === 'pending' ? Colors.brand.yellow :
                status === 'approved' ? Colors.brand.green :
                Colors.brand.red;
  const label = status === 'pending' ? 'Pending Review' :
                status === 'approved' ? 'Approved' :
                'Rejected';
  return (
    <View style={[styles.badge, { backgroundColor: `${color}22`, borderColor: color }]}>
      <ThemedText type="defaultSemiBold" style={{ color, fontSize: 12, letterSpacing: 1 }}>
        {label.toUpperCase()}
      </ThemedText>
    </View>
  );
}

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

// ---------------- Styles ----------------
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.brand.oxfordBlue },

  // Hero
  heroBanner: {
    paddingHorizontal: Spacing.lg, paddingTop: Spacing.xl,
    paddingBottom: Spacing.xs, overflow: 'hidden',
  },
  glowSphere: {
    position: 'absolute', top: -30, right: -30,
    width: 160, height: 160, borderRadius: 80,
    backgroundColor: Colors.brand.coral, opacity: 0.2,
  },
  heroLogoRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.md, marginBottom: Spacing.xl },
  heroLogo: { width: 52, height: 52 },
  heroTitle: { color: Colors.brand.creamWhite, fontSize: 32, lineHeight: 34, fontFamily: Fonts.display },

  pillRow: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.base },
  statPill: {
    flex: 1, flexDirection: 'row', paddingVertical: Spacing.md, paddingHorizontal: Spacing.base,
    borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'space-between', gap: Spacing.base
  },
  statPillValue: {
    color: Colors.brand.stallionBlack, fontFamily: Fonts.heading,
    fontSize: 32
  },
  statPillLabel: {
    color: Colors.brand.stallionBlack, fontFamily: Fonts.heading,
    fontSize: 16, justifyContent: 'flex-start', lineHeight: 18
  },

  // Upload button (below pills, per spec)
  uploadBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing.md, paddingVertical: Spacing.base, borderRadius: Radius.pill,
    overflow: 'hidden', marginTop: Spacing.sm,
  },
  uploadBtnText: {
    color: Colors.brand.stallionBlack, fontFamily: Fonts.bold,
    fontSize: 14,
  },
  uploadHint: { color: Colors.brand.textMuted, textAlign: 'center', marginTop: Spacing.sm },

  // Suggestion list section
  section: { paddingHorizontal: Spacing.lg, marginTop: Spacing.base },
  sectionTitle: { color: Colors.brand.creamWhite, marginBottom: Spacing.md },

  searchRow: { flexDirection: 'row', gap: Spacing.sm },
  searchBar: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: '#00172E',
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm,
    borderRadius: Radius.pill, borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },
  searchInput: { flex: 1, color: Colors.brand.creamWhite, fontFamily: Fonts.body, fontSize: 14 },
  filterBtn: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.xs,
    backgroundColor: '#00172E',
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm,
    borderRadius: Radius.pill, borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },
  filterBtnActive: { backgroundColor: Colors.brand.yellow, borderColor: Colors.brand.yellow },
  filterBtnText: { color: Colors.brand.creamWhite, fontFamily: Fonts.body, fontSize: 14 },
  filterChips: { gap: Spacing.sm, paddingVertical: Spacing.sm },
  filterChip: {
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.pill, backgroundColor: '#00172E',
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },
  filterChipActive: { backgroundColor: Colors.brand.yellow, borderColor: Colors.brand.yellow },
  filterChipText: { color: Colors.brand.creamWhite, fontFamily: Fonts.body, fontSize: 12 },

  suggestionCard: {
    backgroundColor: '#00172E',
    borderRadius: Radius.xl, padding: Spacing.base,
    borderWidth: 1.5, gap: Spacing.xs,
  },
  suggestionTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  suggestionStatus: { fontSize: 14 },
  suggestionContent: { color: Colors.brand.creamWhite, lineHeight: 19 },
  suggestionMeta: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginTop: Spacing.xs,
  },

  emptyText: { color: Colors.brand.textMuted, textAlign: 'center', paddingVertical: Spacing.xl },

  // Review modal
  modalOverlay: { flex: 1, backgroundColor: Colors.brand.overlayDark, justifyContent: 'flex-end' },
  modalScrollContent: { flexGrow: 1, justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: Colors.brand.stallionBlack,
    borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl,
    padding: Spacing.xl, paddingBottom: Platform.OS === 'ios' ? 40 : Spacing.xl,
    gap: Spacing.sm,
  },
  modalHandle: {
    width: 40, height: 4, backgroundColor: Colors.brand.cardBorder,
    borderRadius: 2, alignSelf: 'center', marginBottom: Spacing.sm,
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: { color: Colors.brand.creamWhite },
  modalLabel: {
    color: Colors.brand.textMuted, letterSpacing: 1.2,
    marginTop: Spacing.base,
  },
  modalValue: { color: Colors.brand.creamWhite },
  badge: {
    alignSelf: 'flex-start', paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs,
    borderRadius: Radius.pill, borderWidth: 1, marginTop: Spacing.xs,
  },
  contentBlock: {
    backgroundColor: Colors.brand.inputBackground,
    borderRadius: Radius.lg, padding: Spacing.base,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },
  attachmentRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.brand.inputBackground,
    borderRadius: Radius.md, paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },
  attachmentName: { flex: 1, color: Colors.brand.creamWhite, fontSize: 13 },

  noteInput: {
    backgroundColor: Colors.brand.inputBackground,
    borderRadius: Radius.lg, padding: Spacing.base,
    color: Colors.brand.creamWhite, fontFamily: Fonts.body, fontSize: 14,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
    minHeight: 70,
  },

  reviewActions: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.lg },
  rejectBtn: {
    flex: 1, flexDirection: 'row', gap: Spacing.sm,
    paddingVertical: Spacing.base, borderRadius: Radius.pill,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.brand.red,
  },
  rejectText: { color: Colors.brand.creamWhite, fontFamily: Fonts.heading, fontSize: 13 },
  approveBtn: {
    flex: 1.4, flexDirection: 'row', gap: Spacing.sm,
    paddingVertical: Spacing.base, borderRadius: Radius.pill,
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  approveText: { color: Colors.brand.stallionBlack, fontFamily: Fonts.heading, fontSize: 13 },

  reviewedNote: { alignItems: 'center', paddingVertical: Spacing.base },
});
