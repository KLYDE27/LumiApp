// =============================================================================
// STUDENT SHARE — "Campus Clarity"
// - Document browser (admin-uploaded PDFs etc.)
// - Contribution modal with category picker + optional file attachments
//   (attachments bump the sparks reward on approval — handled server-side in
//   knowledge.service.reviewContribution)
// =============================================================================

import React, { useEffect, useState } from 'react';
import {
  StyleSheet, View, ScrollView, TextInput, TouchableOpacity,
  Modal, Platform, KeyboardAvoidingView, Alert, Image
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Search, FileText, X, ChevronRight, Paperclip, Check, ChevronDown, Pencil,
} from 'lucide-react-native';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import * as KnowledgeService from '@/services/knowledge.service';
import { useAuth } from '@/contexts/AuthContext';
import type {
  KnowledgeDocument, Contribution, ContributionCategory, ContributionAttachment,
} from '@/types';

import LumiGradientIcon from '@/assets/icons/Lumi-gradient-icon.svg';
import LumiWhiteIcon from '@/assets/icons/Lumi-header-white.svg';
import BlobGradient from '@/assets/icons/Blob-radial-gradient.png';

// Categories exposed to the student. Admins use these to filter in their
// knowledge management hub.
const CATEGORIES: ContributionCategory[] = [
  'Enrollment', 'Scholarship', 'Registrar', 'Internship',
  'Library', 'Payment', 'Facilities', 'Other',
];

const STATUS_STYLES: Record<Contribution['status'], { bg: string; text: string; label: string }> = {
  pending:  { bg: 'rgba(244,211,109,0.15)', text: Colors.brand.yellow, label: 'Pending Approval' },
  approved: { bg: 'rgba(16,185,129,0.15)',  text: Colors.brand.green,  label: 'Approved' },
  rejected: { bg: 'rgba(212,36,89,0.15)',   text: Colors.brand.red,    label: 'Rejected' },
};

export default function StudentShareScreen() {
  const { user } = useAuth();

  // Docs
  const [docs, setDocs] = useState<KnowledgeDocument[]>([]);
  const [docSearch, setDocSearch] = useState('');

  // Contributions
  const [myContribs, setMyContribs] = useState<Contribution[]>([]);

  // Contribution modal
  const [modalVisible, setModalVisible] = useState(false);
  const [content, setContent] = useState('');
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<ContributionCategory>('Other');
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const [attachments, setAttachments] = useState<ContributionAttachment[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Track which contribution is being edited (null = creating new)
  const [editingContrib, setEditingContrib] = useState<Contribution | null>(null);

  // Open modal for a NEW contribution
  const openCreate = () => {
    setEditingContrib(null);
    setContent(''); setSubject(''); setCategory('Other'); setAttachments([]);
    setModalVisible(true);
  };

  // Open modal to EDIT an existing pending contribution
  const openEdit = (item: Contribution) => {
    setEditingContrib(item);
    setContent(item.content);
    setSubject(item.subject ?? '');
    setCategory(item.category as ContributionCategory);
    setAttachments(item.attachments ?? []);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setEditingContrib(null);
    setContent(''); setSubject(''); setCategory('Other'); setAttachments([]);
    setCategoryPickerOpen(false);
  };

  useEffect(() => {
    KnowledgeService.getDocuments().then(setDocs);
    if (user) KnowledgeService.getContributions({ userId: user.id }).then(setMyContribs);
  }, [user?.id]);

  // Re-search docs as student types
  useEffect(() => {
    const t = setTimeout(() => KnowledgeService.getDocuments(docSearch).then(setDocs), 250);
    return () => clearTimeout(t);
  }, [docSearch]);

  /**
   * Attach a file to the contribution. Uses expo-document-picker when
   * available; falls back to a mock entry when run in an environment without
   * native access (like web preview).
   *
   * BACKEND HOOK: uploads via KnowledgeService.uploadContributionAttachment,
   * which writes to Supabase Storage bucket `contribution-attachments`.
   */
  const pickAttachment = async () => {
    if (!user) return;
    try {
      // NOTE: requires `expo install expo-document-picker`
      const DocumentPicker = await import('expo-document-picker').catch(() => null);
      if (!DocumentPicker) {
        Alert.alert('Not available', 'Install expo-document-picker to enable attachments.');
        return;
      }

      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*', 'application/msword',
               'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        multiple: false,
      });

      if (result.canceled) return;
      const asset = result.assets[0];
      const uploaded = await KnowledgeService.uploadContributionAttachment(
        { uri: asset.uri, name: asset.name, mimeType: asset.mimeType ?? 'application/octet-stream', size: asset.size ?? 0 },
        user.id
      );
      setAttachments((list) => [...list, uploaded]);
    } catch (e: any) {
      Alert.alert('Attachment failed', e?.message ?? 'Please try again.');
    }
  };

  const submitContribution = async () => {
    if (!user || !content.trim()) return;
    setIsSubmitting(true);
    try {
      if (editingContrib) {
        // ── EDIT PATH ──────────────────────────────────────────
        const updated = await KnowledgeService.updateContribution(editingContrib.id, {
          content: content.trim(),
          category,
          subject: subject.trim() || undefined,
          attachments,
        });
        setMyContribs((list) =>
          list.map((c) => (c.id === updated.id ? updated : c))
        );
      } else {
        // ── CREATE PATH ─────────────────────────────────────────
        const newC = await KnowledgeService.createContribution({
          userId: user.id,
          content: content.trim(),
          category,
          subject: subject.trim() || undefined,
          attachments,
        });
        setMyContribs((list) => [newC, ...list]);
      }
      closeModal();
    } catch (e: any) {
      Alert.alert(
        editingContrib ? 'Update failed' : 'Submission failed',
        e?.message ?? 'Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: Spacing.xxxl }}>
        {/* ============ HERO ============ */}
          <View style={styles.glowSphere}>
          <Image 
                source={BlobGradient} 
                style={styles.glowImage} 
                resizeMode="cover" 
              />
          </View>
        <View style={styles.heroBanner}>
          <View style={styles.heroLogoRow}>
            <LumiGradientIcon style={styles.heroLogo} />
            <ThemedText type="sectionHeader" style={styles.heroBrandName}>
              Campus{' '}
              <ThemedText type="sectionHeader" style={styles.heroBrandAccent}>Clarity</ThemedText>
            </ThemedText>
          </View>

          <View style={styles.docSearchBar}>
            <TextInput
              value={docSearch} onChangeText={setDocSearch}
              placeholder="Search Handbooks, Memos, And..."
              placeholderTextColor={Colors.brand.textMuted}
              style={styles.docSearchInput}
            />
            <Search color={Colors.brand.textMuted} size={18} />
          </View>
        </View>

        {/* ============ DOCUMENTS ============ */}
        <View style={styles.section}>
          <ThemedText type="sectionHeader" style={styles.sectionTitle}>
            <ThemedText type="sectionHeader" style={{ color: Colors.brand.yellow }}>Review </ThemedText>
            Documents
          </ThemedText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.docScrollContent}>
            {docs.map((doc) => <DocumentCard key={doc.id} doc={doc} />)}
            <TouchableOpacity style={styles.seeAllCard}>
              <ChevronRight color={Colors.brand.yellow} size={28} />
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* ============ CONTRIBUTE CTA ============ */}
        <View style={styles.section}>
          <ThemedText type="sectionHeader" style={styles.sectionTitle}>
            Make a{' '}
            <ThemedText type="sectionHeader" style={{ color: Colors.brand.yellow }}>Suggestion</ThemedText>{' '}
            <ThemedText type="caption" style={styles.earnLabel}>(Earn Sparks)</ThemedText>
          </ThemedText>
          <ThemedText type="body" style={styles.contributeSubtitle}>
            Notice a gap? Help{' '}
            <ThemedText type="defaultSemiBold" style={{ color: Colors.brand.yellow }}>Lumi</ThemedText>{' '}
            get smarter and earn{' '}
            <ThemedText type="defaultSemiBold" style={{ color: Colors.brand.creamWhite }}>50+ Sparks.</ThemedText>
          </ThemedText>

          <TouchableOpacity style={styles.contributeBtn} onPress={openCreate} activeOpacity={0.85}>
            <LinearGradient
              colors={Colors.brand.gradient} style={StyleSheet.absoluteFill}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              borderRadius={Radius.pill}
            />
            <LumiWhiteIcon style={styles.contributeBtnLogo} />
            <ThemedText style={styles.contributeBtnText}>Contribute To Lumi</ThemedText>
          </TouchableOpacity>
        </View>

        {/* ============ MY CONTRIBUTIONS ============ */}
        <View style={[styles.section, { marginBottom: Spacing.xxxl }]}>
          <ThemedText type="sectionHeader" style={styles.sectionTitle}>
            My{' '}
            <ThemedText type="sectionHeader" style={{ color: Colors.brand.yellow }}>Contributions</ThemedText>
          </ThemedText>
          <View style={{ gap: Spacing.md }}>
            {myContribs.length === 0 ? (
              <ThemedText type="body" style={styles.emptyText}>
                No contributions yet. Tap "Contribute To Lumi" above to earn sparks!
              </ThemedText>
            ) : (
              myContribs.map((item) => (
                <ContributionItem
                  key={item.id}
                  item={item}
                  onEdit={item.status === 'pending' ? () => openEdit(item) : undefined}
                />
              ))
            )}
          </View>
        </View>
      </ScrollView>

      {/* ============ CONTRIBUTE MODAL ============ */}
      <Modal animationType="slide" transparent visible={modalVisible}
             onRequestClose={closeModal}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <ScrollView
            contentContainerStyle={styles.modalScrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.modalCard}>
              <View style={styles.modalHandle} />

              <View style={styles.modalHeader}>
                <ThemedText type="sectionHeader" style={styles.modalTitle}>
                  {editingContrib ? 'Edit Suggestion' : 'Make a Suggestion'}
                </ThemedText>
                <TouchableOpacity onPress={closeModal}>
                  <X color={Colors.brand.red} size={24} />
                </TouchableOpacity>
              </View>

              <ThemedText type="caption" style={styles.modalSubtitle}>
                {editingContrib
                  ? 'Update your suggestion before it gets reviewed. Changes are only allowed while it\'s pending.'
                  : 'Share new info, corrections, or updates. Attaching a file can bump your reward to '}
                {!editingContrib && (
                  <ThemedText type="caption" style={{ color: Colors.brand.yellow }}>100 Sparks</ThemedText>
                )}
                {!editingContrib && '.'}
              </ThemedText>

              {/* Subject (free text) */}
              <ThemedText type="caption" style={styles.label}>SUBJECT</ThemedText>
              <TextInput
                value={subject} onChangeText={setSubject}
                placeholder="e.g. Late enrollment penalty"
                placeholderTextColor={Colors.brand.textMuted}
                style={styles.singleInput}
              />

              {/* Category dropdown */}
              <ThemedText type="caption" style={styles.label}>CATEGORY</ThemedText>
              <TouchableOpacity
                style={styles.dropdownBtn}
                onPress={() => setCategoryPickerOpen((v) => !v)}
                activeOpacity={0.8}
              >
                <ThemedText type="body" style={styles.dropdownText}>{category}</ThemedText>
                <ChevronDown color={Colors.brand.yellow} size={18} />
              </TouchableOpacity>
              {categoryPickerOpen && (
                <View style={styles.dropdownList}>
                  {CATEGORIES.map((c) => (
                    <TouchableOpacity
                      key={c}
                      style={styles.dropdownItem}
                      onPress={() => { setCategory(c); setCategoryPickerOpen(false); }}
                    >
                      <ThemedText
                        type="body"
                        style={{ color: c === category ? Colors.brand.yellow : Colors.brand.creamWhite }}
                      >
                        {c}
                      </ThemedText>
                      {c === category && <Check color={Colors.brand.yellow} size={16} />}
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* Body */}
              <ThemedText type="caption" style={styles.label}>DETAILS</ThemedText>
              <TextInput
                value={content} onChangeText={setContent}
                placeholder="E.g. The library is now open until 10 PM during finals week..."
                placeholderTextColor={Colors.brand.textMuted}
                style={styles.contributionInput}
                multiline maxLength={500} textAlignVertical="top"
              />
              <ThemedText type="caption" style={styles.charCount}>{content.length}/500</ThemedText>

              {/* Attachments */}
              <ThemedText type="caption" style={styles.label}>ATTACHMENTS (optional)</ThemedText>
              <View style={{ gap: Spacing.sm }}>
                {attachments.map((att) => (
                  <View key={att.id} style={styles.attachmentRow}>
                    <FileText color={Colors.brand.yellow} size={16} />
                    <ThemedText type="body" style={styles.attachmentName} numberOfLines={1}>
                      {att.fileName}
                    </ThemedText>
                    <TouchableOpacity
                      onPress={() => setAttachments((l) => l.filter((a) => a.id !== att.id))}
                    >
                      <X color={Colors.brand.red} size={16} />
                    </TouchableOpacity>
                  </View>
                ))}
                <TouchableOpacity style={styles.attachBtn} onPress={pickAttachment}>
                  <Paperclip color={Colors.brand.yellow} size={16} />
                  <ThemedText type="body" style={{ color: Colors.brand.yellow }}>
                    Attach file (PDF, Image, Docs)
                  </ThemedText>
                </TouchableOpacity>
              </View>

              {/* Submit */}
              <TouchableOpacity
                style={[styles.submitBtn, (isSubmitting || !content.trim()) && styles.submitBtnDisabled]}
                onPress={submitContribution}
                disabled={isSubmitting || !content.trim()}
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={Colors.brand.gradient}
                  style={StyleSheet.absoluteFill}
                  borderRadius={Radius.xl}
                />
                <ThemedText style={styles.submitBtnText}>
                  {isSubmitting
                    ? (editingContrib ? 'Saving...' : 'Submitting...')
                    : (editingContrib ? 'Save Changes' : 'Submit Suggestion')}
                </ThemedText>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

// ---------------- Sub-components ----------------
function DocumentCard({ doc }: { doc: KnowledgeDocument }) {
  return (
    <TouchableOpacity style={styles.docCard} activeOpacity={0.8}>
      <View style={styles.pdfIconBg}>
        <FileText color={Colors.brand.creamWhite} size={28} />
      </View>
      <ThemedText type="caption" style={styles.docTitle} numberOfLines={2}>{doc.title}</ThemedText>
      <ThemedText style={styles.docMeta}>
        {new Date(doc.uploadedAt).toLocaleDateString()} / {doc.sizeLabel}
      </ThemedText>
    </TouchableOpacity>
  );
}

function ContributionItem({
  item,
  onEdit,
}: {
  item: Contribution;
  onEdit?: () => void;
}) {
  const s = STATUS_STYLES[item.status];
  return (
    <View style={[styles.contribCard, { borderLeftColor: s.text }]}>
      <View style={styles.contribHeader}>
        {/* Status badge */}
        <View style={[styles.statusBadge, { backgroundColor: s.bg }]}>
          <ThemedText style={[styles.statusBadgeText, { color: s.text }]}>
            {s.label}{item.sparksAwarded > 0 ? ` · +${item.sparksAwarded} ✦` : ''}
          </ThemedText>
        </View>
        {/* Edit button — only visible on pending items */}
        {onEdit && (
          <TouchableOpacity
            style={styles.editBtn}
            onPress={onEdit}
            activeOpacity={0.75}
            hitSlop={8}
          >
            <Pencil color={Colors.brand.yellow} size={14} strokeWidth={2} />
            <ThemedText style={styles.editBtnText}>Edit</ThemedText>
          </TouchableOpacity>
        )}
      </View>
      {item.subject && (
        <ThemedText type="caption" style={styles.contribSubject}>
          {item.subject} · {item.category}
        </ThemedText>
      )}
      <ThemedText type="body" style={styles.contribContent} numberOfLines={2}>
        {item.content}
      </ThemedText>
      {item.attachments && item.attachments.length > 0 && (
        <View style={styles.contribAttachRow}>
          <Paperclip color={Colors.brand.textMuted} size={12} strokeWidth={2} />
          <ThemedText style={styles.contribAttachText}>
            {item.attachments.length} attachment{item.attachments.length > 1 ? 's' : ''}
          </ThemedText>
        </View>
      )}
      <ThemedText type="caption" style={styles.contribTime}>
        {formatRelative(item.submittedAt)}
      </ThemedText>
    </View>
  );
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

  // Hero
  heroBanner: {
    padding: Spacing.lg, paddingTop: Spacing.xl,
    paddingBottom: Spacing.xs, overflow: 'hidden',
  },
  glowSphere: {
    position: 'absolute', top: -250, right: -250,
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
  heroLogoRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, marginBottom: Spacing.base },
  heroLogo: { width: 32, height: 32 },
  heroBrandName: { fontSize: 32, color: Colors.brand.creamWhite },
  heroBrandAccent: { fontSize: 32, color: Colors.brand.yellow },
  docSearchBar: {
    flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: Radius.pill, paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm + 2,
    alignItems: 'center', borderWidth: 1, borderColor: Colors.brand.creamWhite,
  },
  docSearchInput: { flex: 1, color: Colors.brand.creamWhite, fontFamily: Fonts.body, fontSize: 14 },

  // Section
  section: { paddingHorizontal: Spacing.lg, marginTop: Spacing.xl },
  sectionTitle: { color: Colors.brand.creamWhite, marginBottom: Spacing.base },

  // Docs
  docScrollContent: { gap: Spacing.md, paddingRight: Spacing.lg },
  docCard: {
    width: 160, backgroundColor: '#00172E',
    borderRadius: Radius.xl, padding: Spacing.base,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },
  pdfIconBg: {
    width: 56, 
    height: 72, 
    backgroundColor: Colors.brand.red,
    borderRadius: Radius.md, 
    justifyContent: 'center', 
    alignItems: 'center',
    marginVertical: Spacing.lg,
    alignSelf: 'center',
  },
  docTitle: { textAlign: 'center', color: Colors.brand.creamWhite, fontSize: 12, lineHeight: 16, marginBottom: Spacing.xs },
  docMeta: {  textAlign: 'center', color: Colors.brand.textMuted, fontSize: 10, fontFamily: Fonts.functional },
  seeAllCard: {
    width: 60, backgroundColor: '#00172E',
    borderRadius: Radius.xl, justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderStyle: 'dashed', borderColor: Colors.brand.yellow,
  },

  // Contribute CTA
  contributeSubtitle: { color: Colors.brand.textMuted, marginBottom: Spacing.base },
  earnLabel: { color: Colors.brand.yellow, fontSize: 12 },
  contributeBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing.xs, paddingVertical: Spacing.base, 
    borderRadius: Radius.pill, overflow: 'hidden',
  },
  contributeBtnLogo: { width: 48, height: 48, paddingVertical: -12, marginVertical: -12, zIndex: 1 },
  contributeBtnText: { color: Colors.brand.creamWhite, fontFamily: Fonts.heading, fontSize: 16 },

  // Contribution cards
  contribCard: {
    borderRadius: Radius.xl, padding: Spacing.base,
    backgroundColor: '#00172E',
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
    borderLeftWidth: 3,                  // accent left stripe — color set per-status inline
    gap: Spacing.xs,
  },
  contribHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: Spacing.xs,
  },
  statusBadge: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm, paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  statusBadgeText: {
    fontFamily: Fonts.heading, fontSize: 12,
  },
  editBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm, paddingVertical: 4,
    borderWidth: 1, borderColor: 'rgba(244,211,109,0.4)',
    backgroundColor: 'rgba(244,211,109,0.08)',
  },
  editBtnText: {
    fontFamily: Fonts.heading, fontSize: 11,
    color: Colors.brand.yellow,
  },
  contribSubject: {
    color: Colors.brand.textMuted, fontSize: 11,
  },
  contribContent: { color: Colors.brand.creamWhite, fontSize: 14 },
  contribAttachRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.xs,
    marginTop: 2,
  },
  contribAttachText: {
    fontFamily: Fonts.functional, fontSize: 11, color: Colors.brand.textMuted,
  },
  contribTime: { color: Colors.brand.textMuted, marginTop: Spacing.xs },
  emptyText: { color: Colors.brand.textMuted, textAlign: 'center', paddingVertical: Spacing.lg },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: Colors.brand.overlayDark, justifyContent: 'flex-end' },
  modalScrollContent: { flexGrow: 1, justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: Colors.brand.stallionBlack,
    borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl,
    padding: Spacing.xl, paddingBottom: Platform.OS === 'ios' ? 40 : Spacing.xl,
  },
  modalHandle: {
    width: 40, height: 4, backgroundColor: Colors.brand.cardBorder,
    borderRadius: 2, alignSelf: 'center', marginBottom: Spacing.base,
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: Spacing.sm,
  },
  modalTitle: { color: Colors.brand.creamWhite },
  modalSubtitle: { color: Colors.brand.textMuted, marginBottom: Spacing.lg, lineHeight: 18 },
  label: {
    color: Colors.brand.textMuted, letterSpacing: 1.5,
    marginTop: Spacing.base, marginBottom: Spacing.xs,
  },

  // Subject input
  singleInput: {
    backgroundColor: Colors.brand.inputBackground,
    borderRadius: Radius.pill, paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm + 2,
    color: Colors.brand.creamWhite, fontFamily: Fonts.body, fontSize: 14,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },

  // Dropdown
  dropdownBtn: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.brand.inputBackground,
    borderRadius: Radius.pill, paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm + 2,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },
  dropdownText: { color: Colors.brand.creamWhite },
  dropdownList: {
    marginTop: Spacing.xs, backgroundColor: Colors.brand.oxfordBlue,
    borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.brand.cardBorder,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm + 2,
    borderBottomWidth: 1, borderBottomColor: Colors.brand.cardBorder,
  },

  // Textarea
  contributionInput: {
    backgroundColor: Colors.brand.inputBackground,
    borderRadius: Radius.xl, padding: Spacing.base,
    color: Colors.brand.creamWhite, fontFamily: Fonts.body, fontSize: 14,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
    minHeight: 120,
  },
  charCount: { color: Colors.brand.textMuted, textAlign: 'right', marginTop: Spacing.xs },

  // Attachments
  attachmentRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.brand.inputBackground,
    borderRadius: Radius.md, paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm,
    borderWidth: 1, borderColor: Colors.brand.cardBorder,
  },
  attachmentName: { flex: 1, color: Colors.brand.creamWhite },
  attachBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing.sm, borderRadius: Radius.md,
    paddingVertical: Spacing.sm + 2,
    borderWidth: 1, borderStyle: 'dashed', borderColor: Colors.brand.yellow,
  },

  // Submit
  submitBtn: {
    paddingVertical: Spacing.base, borderRadius: Radius.xl,
    alignItems: 'center', overflow: 'hidden',
    marginTop: Spacing.lg,
  },
  submitBtnDisabled: { opacity: 0.4 },
  submitBtnText: { color: Colors.brand.stallionBlack, fontFamily: Fonts.heading, fontSize: 16 },
});