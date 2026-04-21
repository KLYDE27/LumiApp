// =============================================================================
// REWARD SERVICE
// =============================================================================
import { supabase, USE_MOCK_DATA } from '@/lib/supabase';
import { MOCK_REWARDS, MOCK_QUESTS } from '@/lib/mock-data';
import * as PointsService from './points.service';
import type { Reward, Quest } from '@/types';

export async function getRewards(filters?: { category?: string; search?: string }): Promise<Reward[]> {
  if (USE_MOCK_DATA) {
    let list = MOCK_REWARDS;
    if (filters?.category && filters.category !== 'All') {
      list = list.filter((r) => r.category === filters.category);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(
        (r) => r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q)
      );
    }
    return list;
  }

  // TODO SUPABASE:
  let query = supabase.from('rewards').select('*').eq('available', true);
  if (filters?.category && filters.category !== 'All') query = query.eq('category', filters.category);
  if (filters?.search) query = query.ilike('title', `%${filters.search}%`);

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map(rowToReward);
}

export async function getRewardById(id: string): Promise<Reward | null> {
  if (USE_MOCK_DATA) return MOCK_REWARDS.find((r) => r.id === id) ?? null;

  // TODO SUPABASE:
  const { data, error } = await supabase.from('rewards').select('*').eq('id', id).single();
  if (error) return null;
  return rowToReward(data);
}

export async function getQuests(userId: string): Promise<Quest[]> {
  if (USE_MOCK_DATA) return MOCK_QUESTS;

  // TODO SUPABASE: join user_quest_progress to fill in `completed`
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

/**
 * Perform a redemption — deducts sparks atomically.
 * Throws if user doesn't have enough sparks (enforced by RPC).
 */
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
