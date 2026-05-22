// =============================================================================
// DASHBOARD SERVICE (Live Supabase Integration)
// =============================================================================

import { supabase } from '@/lib/supabase';
import type { CommonQuestion, DashboardStats } from '@/types';

export async function getDashboardStats(): Promise<DashboardStats> {
  const { data, error } = await supabase.rpc('get_dashboard_stats');
  if (error) throw error;
  return data as DashboardStats;
}

export async function getCommonQuestions(limit = 20): Promise<CommonQuestion[]> {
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