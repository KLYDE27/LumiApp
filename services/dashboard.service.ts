// =============================================================================
// DASHBOARD SERVICE — admin analytics
// =============================================================================

import { supabase, USE_MOCK_DATA } from '@/lib/supabase';
import { MOCK_DASHBOARD, MOCK_COMMON_QUESTIONS } from '@/lib/mock-data';
import type { DashboardStats, CommonQuestion } from '@/types';

export async function getDashboardStats(): Promise<DashboardStats> {
  if (USE_MOCK_DATA) return MOCK_DASHBOARD;

  // TODO SUPABASE: Create a `dashboard_stats` view or RPC that aggregates these
  const { data, error } = await supabase.rpc('get_dashboard_stats');
  if (error) throw error;
  return data as DashboardStats;
}

export async function getCommonQuestions(limit = 20): Promise<CommonQuestion[]> {
  if (USE_MOCK_DATA) return MOCK_COMMON_QUESTIONS;

  // TODO SUPABASE: query a `question_frequency` table or aggregate on the fly
  const { data, error } = await supabase
    .from('common_questions')
    .select('*')
    .order('asked_count', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map((r: any) => ({
    id: r.id,
    question: r.question,
    askedCount: r.asked_count,
    category: r.category,
    lastAskedAt: r.last_asked_at,
  }));
}
