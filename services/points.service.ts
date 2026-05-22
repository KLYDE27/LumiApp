// =============================================================================
// POINTS SERVICE (Live Supabase Integration)
// =============================================================================

import { supabase } from '@/lib/supabase';
import type { PointsTransaction, PointsTransactionType } from '@/types';

// -----------------------------------------------------------------------------
// GET USER'S CURRENT SPARKS BALANCE
// -----------------------------------------------------------------------------
export async function getBalance(userId: string): Promise<number> {
  const { data, error } = await supabase
    .from('profiles')
    .select('sparks')
    .eq('id', userId)
    .single();
    
  if (error) throw error;
  return data?.sparks ?? 0;
}

// -----------------------------------------------------------------------------
// ADD / SUBTRACT POINTS
// -----------------------------------------------------------------------------
export async function adjustSparks(
  userId: string,
  amount: number,
  type: PointsTransactionType,
  description: string,
  referenceId?: string
): Promise<number> {
  const { data, error } = await supabase.rpc('adjust_sparks', {
    p_user_id: userId,
    p_amount: amount,
    p_type: type,
    p_description: description,
    p_reference_id: referenceId,
  });
  
  if (error) throw error;
  return data as number;
}

// -----------------------------------------------------------------------------
// REDEEM A REWARD
// -----------------------------------------------------------------------------
export async function redeemReward(
  userId: string,
  rewardId: string,
  cost: number,
  rewardTitle: string
): Promise<number> {
  return adjustSparks(
    userId,
    -cost,
    'reward_redeemed',
    `Redeemed: ${rewardTitle}`,
    rewardId
  );
}

// -----------------------------------------------------------------------------
// AWARD SPARKS FOR APPROVED CONTRIBUTION
// -----------------------------------------------------------------------------
export async function awardContributionSparks(
  userId: string,
  amount: number,
  contributionId: string
): Promise<number> {
  return adjustSparks(
    userId,
    amount,
    'contribution_approved',
    'Contribution approved',
    contributionId
  );
}

// -----------------------------------------------------------------------------
// GET TRANSACTION HISTORY
// -----------------------------------------------------------------------------
export async function getTransactions(userId: string, limit = 50): Promise<PointsTransaction[]> {
  const { data, error } = await supabase
    .from('points_transactions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);
    
  if (error) throw error;

  return (data ?? []).map((row: any) => ({
    id: row.id,
    userId: row.user_id,
    type: row.type,
    amount: row.amount,
    referenceId: row.reference_id,
    description: row.description,
    createdAt: row.created_at,
  }));
}

// -----------------------------------------------------------------------------
// REALTIME
// -----------------------------------------------------------------------------
export function subscribeToSparks(
  userId: string,
  onChange: (newBalance: number) => void
): () => void {
  const channel = supabase
    .channel(`sparks-${userId}`)
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${userId}` },
      (payload: any) => onChange(payload.new.sparks ?? 0)
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}