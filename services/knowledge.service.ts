// =============================================================================
// KNOWLEDGE SERVICE (Live Supabase Integration)
// =============================================================================

import { supabase } from '@/lib/supabase';
import type {
  Contribution,
  ContributionAttachment,
  ContributionCategory,
  ContributionStatus,
  KnowledgeDocument,
} from '@/types';
import * as PointsService from './points.service';

// -----------------------------------------------------------------------------
// DOCUMENTS
// -----------------------------------------------------------------------------
export async function getDocuments(search?: string): Promise<KnowledgeDocument[]> {
  let query = supabase.from('documents').select('*').order('uploaded_at', { ascending: false });
  if (search) query = query.ilike('title', `%${search}%`);

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map(rowToDoc);
}

export async function uploadDocument(
  file: { uri: string; name: string; mimeType: string; size: number },
  category: string,
  uploadedBy: string
): Promise<KnowledgeDocument> {
  const fileExt = file.name.split('.').pop();
  const filePath = `documents/${Date.now()}-${file.name}`;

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
// CONTRIBUTIONS — UPDATE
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
  const { data, error } = await supabase
    .from('contributions')
    .update({
      content: updates.content,
      category: updates.category,
      subject: updates.subject,
      attachments: updates.attachments,
    })
    .eq('id', contributionId)
    .eq('status', 'pending')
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
// -----------------------------------------------------------------------------
export async function reviewContribution(
  contributionId: string,
  decision: 'approve' | 'reject',
  reviewedBy: string,
  adminNote?: string
): Promise<void> {
  const BASE_REWARD = 50;
  const ATTACHMENT_BONUS = 50;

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

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} b`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} kb`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} mb`;
}