// =============================================================================
// REWARD SERVICE (Live Supabase Integration)
// =============================================================================
import { supabase } from '@/lib/supabase';
import type { Quest, Reward } from '@/types';
import * as PointsService from './points.service';

export async function getRewards(filters?: { category?: string; search?: string }): Promise<Reward[]> {
  let query = supabase.from('rewards').select('*').eq('available', true);
  
  if (filters?.category && filters.category !== 'All') {
    query = query.eq('category', filters.category);
  }
  
  if (filters?.search) {
    query = query.ilike('title', `%${filters.search}%`);
  }

  const { data, error } = await query;
  if (error) throw error;
  
  return (data ?? []).map(rowToReward);
}

export async function getRewardById(id: string): Promise<Reward | null> {
  const { data, error } = await supabase.from('rewards').select('*').eq('id', id).single();
  if (error) return null;
  return rowToReward(data);
}

export async function getQuests(userId: string): Promise<Quest[]> {
  const { data, error } = await supabase
    .from('quests')
    .select('*, progress:user_quest_progress!left(completed, progress)')
    .eq('progress.user_id', userId);
    
  if (error) throw error;
  
  return (data ?? []).map((r: any) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    sparks: r.sparks,
    completed: r.progress?.[0]?.completed ?? false,
    progress: r.progress?.[0]?.progress,
    category: r.category,
  }));
}

export async function redeemReward(userId: string, reward: Reward): Promise<number> {
  return PointsService.redeemReward(userId, reward.id, reward.cost, reward.title);
}

function rowToReward(row: any): Reward {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    longDescription: row.long_description,
    category: row.category,
    cost: row.cost,
    isPromo: row.is_promo,
    available: row.available,
    stock: row.stock,
    iconUrl: row.icon_url,
    features: row.features ?? [],
    terms: row.terms ?? [],
  };
}