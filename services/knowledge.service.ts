// =============================================================================
// KNOWLEDGE SERVICE
// Manages campus documents (admin uploads) and student contributions.
// =============================================================================

import { supabase, USE_MOCK_DATA } from '@/lib/supabase';
import { MOCK_DOCUMENTS, MOCK_CONTRIBUTIONS } from '@/lib/mock-data';
import * as PointsService from './points.service';
import type {
  KnowledgeDocument,
  Contribution,
  ContributionStatus,
  ContributionCategory,
  ContributionAttachment,
} from '@/types';

// -----------------------------------------------------------------------------
// DOCUMENTS
// -----------------------------------------------------------------------------
export async function getDocuments(search?: string): Promise<KnowledgeDocument[]> {
  if (USE_MOCK_DATA) {
    if (!search) return MOCK_DOCUMENTS;
    const q = search.toLowerCase();
    return MOCK_DOCUMENTS.filter((d) => d.title.toLowerCase().includes(q));
  }

  // TODO SUPABASE:
  let query = supabase.from('documents').select('*').order('uploaded_at', { ascending: false });
  if (search) query = query.ilike('title', `%${search}%`);

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map(rowToDoc);
}

/**
 * Upload a document to Supabase Storage and create a row in `documents`.
 * Admin-only — enforce via RLS policy.
 *
 * @param file - object from expo-document-picker, shape: { uri, name, mimeType, size }
 */
export async function uploadDocument(
  file: { uri: string; name: string; mimeType: string; size: number },
  category: string,
  uploadedBy: string
): Promise<KnowledgeDocument> {
  if (USE_MOCK_DATA) {
    const newDoc: KnowledgeDocument = {
      id: `doc-${Date.now()}`,
      title: file.name.replace(/\.[^/.]+$/, ''),
      category,
      fileUrl: file.uri,
      fileType: file.mimeType.split('/')[1] ?? 'unknown',
      fileSize: file.size,
      sizeLabel: formatBytes(file.size),
      uploadedAt: new Date().toISOString(),
      uploadedBy,
    };
    MOCK_DOCUMENTS.unshift(newDoc);
    return newDoc;
  }

  // TODO SUPABASE: upload to 'documents' bucket, then insert row
  const fileExt = file.name.split('.').pop();
  const filePath = `documents/${Date.now()}-${file.name}`;

  // React Native requires FormData or a Blob — simplified here
  const response = await fetch(file.uri);
  const blob = await response.blob();

  const { error: uploadError } = await supabase.storage
    .from('documents')
    .upload(filePath, blob, { contentType: file.mimeType });
  if (uploadError) throw uploadError;

  const { data: urlData } = supabase.storage.from('documents').getPublicUrl(filePath);

  const { data, error } = await supabase
    .from('documents')
    .insert({
      title: file.name.replace(/\.[^/.]+$/, ''),
      category,
      file_url: urlData.publicUrl,
      file_type: fileExt,
      file_size: file.size,
      size_label: formatBytes(file.size),
      uploaded_by: uploadedBy,
    })
    .select()
    .single();
  if (error) throw error;
  return rowToDoc(data);
}

// -----------------------------------------------------------------------------
// CONTRIBUTIONS — LIST
// -----------------------------------------------------------------------------
export async function getContributions(filters?: {
  userId?: string;
  status?: ContributionStatus;
  category?: string;
  search?: string;
}): Promise<Contribution[]> {
  if (USE_MOCK_DATA) {
    let list = [...MOCK_CONTRIBUTIONS];
    if (filters?.userId) list = list.filter((c) => c.userId === filters.userId);
    if (filters?.status) list = list.filter((c) => c.status === filters.status);
    if (filters?.category) list = list.filter((c) => c.category === filters.category);
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(
        (c) => c.content.toLowerCase().includes(q) || (c.subject ?? '').toLowerCase().includes(q)
      );
    }
    return list;
  }

  // TODO SUPABASE:
  let query = supabase
    .from('contributions')
    .select('*, user:profiles(full_name)')
    .order('submitted_at', { ascending: false });

  if (filters?.userId) query = query.eq('user_id', filters.userId);
  if (filters?.status) query = query.eq('status', filters.status);
  if (filters?.category) query = query.eq('category', filters.category);
  if (filters?.search) query = query.ilike('content', `%${filters.search}%`);

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map(rowToContribution);
}

// -----------------------------------------------------------------------------
// CONTRIBUTIONS — UPDATE (only allowed while status = 'pending')
// Students can edit content, subject, category, and attachments before
// an admin reviews the contribution.
// -----------------------------------------------------------------------------
export async function updateContribution(
  contributionId: string,
  updates: {
    content: string;
    category: ContributionCategory;
    subject?: string;
    attachments?: ContributionAttachment[];
  }
): Promise<Contribution> {
  if (USE_MOCK_DATA) {
    const c = MOCK_CONTRIBUTIONS.find((x) => x.id === contributionId);
    if (!c) throw new Error('Contribution not found');
    if (c.status !== 'pending') throw new Error('Only pending contributions can be edited');
    c.content = updates.content;
    c.category = updates.category;
    c.subject = updates.subject;
    c.attachments = updates.attachments ?? c.attachments;
    return { ...c };
  }

  // TODO SUPABASE: guard with RLS so students can only update their own pending rows
  const { data, error } = await supabase
    .from('contributions')
    .update({
      content: updates.content,
      category: updates.category,
      subject: updates.subject,
      attachments: updates.attachments,
    })
    .eq('id', contributionId)
    .eq('status', 'pending')          // server-side guard: won't update if already reviewed
    .select('*, user:profiles(full_name)')
    .single();
  if (error) throw error;
  return rowToContribution(data);
}

// -----------------------------------------------------------------------------
// CONTRIBUTIONS — CREATE
// -----------------------------------------------------------------------------
export async function createContribution(payload: {
  userId: string;
  content: string;
  category: ContributionCategory;
  subject?: string;
  attachments?: ContributionAttachment[];
}): Promise<Contribution> {
  if (USE_MOCK_DATA) {
    const newC: Contribution = {
      id: `c-${Date.now()}`,
      userId: payload.userId,
      content: payload.content,
      category: payload.category,
      subject: payload.subject,
      attachments: payload.attachments ?? [],
      status: 'pending',
      sparksAwarded: 0,
      submittedAt: new Date().toISOString(),
    };
    MOCK_CONTRIBUTIONS.unshift(newC);
    return newC;
  }

  // TODO SUPABASE:
  const { data, error } = await supabase
    .from('contributions')
    .insert({
      user_id: payload.userId,
      content: payload.content,
      category: payload.category,
      subject: payload.subject,
      attachments: payload.attachments ?? [],
    })
    .select()
    .single();
  if (error) throw error;
  return rowToContribution(data);
}

// -----------------------------------------------------------------------------
// CONTRIBUTIONS — APPROVE / REJECT
// When approved, automatically awards sparks via points service.
// -----------------------------------------------------------------------------
export async function reviewContribution(
  contributionId: string,
  decision: 'approve' | 'reject',
  reviewedBy: string,
  adminNote?: string
): Promise<void> {
  // Base reward + bonus for attachments
  const BASE_REWARD = 50;
  const ATTACHMENT_BONUS = 50;

  if (USE_MOCK_DATA) {
    const c = MOCK_CONTRIBUTIONS.find((x) => x.id === contributionId);
    if (!c) return;
    c.status = decision === 'approve' ? 'approved' : 'rejected';
    c.reviewedAt = new Date().toISOString();
    c.reviewedBy = reviewedBy;
    c.adminNote = adminNote;
    if (decision === 'approve') {
      c.sparksAwarded = BASE_REWARD + (c.attachments.length > 0 ? ATTACHMENT_BONUS : 0);
    }
    return;
  }

  // TODO SUPABASE:
  const { data: contribution, error: fetchError } = await supabase
    .from('contributions')
    .select('user_id, attachments')
    .eq('id', contributionId)
    .single();
  if (fetchError) throw fetchError;

  const reward =
    decision === 'approve'
      ? BASE_REWARD + ((contribution.attachments?.length ?? 0) > 0 ? ATTACHMENT_BONUS : 0)
      : 0;

  const { error } = await supabase
    .from('contributions')
    .update({
      status: decision === 'approve' ? 'approved' : 'rejected',
      reviewed_at: new Date().toISOString(),
      reviewed_by: reviewedBy,
      admin_note: adminNote,
      sparks_awarded: reward,
    })
    .eq('id', contributionId);
  if (error) throw error;

  // Award sparks to contributor
  if (decision === 'approve' && reward > 0) {
    await PointsService.awardContributionSparks(contribution.user_id, reward, contributionId);
  }
}

// -----------------------------------------------------------------------------
// FILE UPLOAD FOR CONTRIBUTION ATTACHMENTS
// -----------------------------------------------------------------------------
export async function uploadContributionAttachment(
  file: { uri: string; name: string; mimeType: string; size: number },
  userId: string
): Promise<ContributionAttachment> {
  if (USE_MOCK_DATA) {
    return {
      id: `att-${Date.now()}`,
      fileName: file.name,
      fileUrl: file.uri,
      fileType: file.mimeType,
      fileSize: file.size,
    };
  }

  // TODO SUPABASE:
  const filePath = `contributions/${userId}/${Date.now()}-${file.name}`;
  const response = await fetch(file.uri);
  const blob = await response.blob();

  const { error } = await supabase.storage
    .from('contribution-attachments')
    .upload(filePath, blob, { contentType: file.mimeType });
  if (error) throw error;

  const { data: urlData } = supabase.storage
    .from('contribution-attachments')
    .getPublicUrl(filePath);

  return {
    id: `att-${Date.now()}`,
    fileName: file.name,
    fileUrl: urlData.publicUrl,
    fileType: file.mimeType,
    fileSize: file.size,
  };
}

// -----------------------------------------------------------------------------
// ROW MAPPERS
// -----------------------------------------------------------------------------
function rowToDoc(row: any): KnowledgeDocument {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    fileUrl: row.file_url,
    fileType: row.file_type,
    fileSize: row.file_size,
    sizeLabel: row.size_label,
    uploadedAt: row.uploaded_at,
    uploadedBy: row.uploaded_by,
  };
}

function rowToContribution(row: any): Contribution {
  return {
    id: row.id,
    userId: row.user_id,
    userName: row.user?.full_name,
    content: row.content,
    category: row.category,
    subject: row.subject,
    attachments: row.attachments ?? [],
    status: row.status,
    sparksAwarded: row.sparks_awarded ?? 0,
    adminNote: row.admin_note,
    submittedAt: row.submitted_at,
    reviewedAt: row.reviewed_at,
    reviewedBy: row.reviewed_by,
  };
}

// -----------------------------------------------------------------------------
// UTIL
// -----------------------------------------------------------------------------
function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} b`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} kb`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} mb`;
}