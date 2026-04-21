// =============================================================================
// POINTS SERVICE
// Manages the sparks (points) economy. All point mutations go through here
// so they can be logged to a ledger and broadcasted via Supabase realtime.
// =============================================================================

import { supabase, USE_MOCK_DATA } from '@/lib/supabase';
import type { PointsTransaction, PointsTransactionType } from '@/types';

// -----------------------------------------------------------------------------
// GET USER'S CURRENT SPARKS BALANCE
// -----------------------------------------------------------------------------
export async function getBalance(userId: string): Promise<number> {
  if (USE_MOCK_DATA) return 1250;

  // TODO SUPABASE:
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
// Uses atomic RPC to prevent race conditions. Create this RPC in Supabase:
//
// create or replace function adjust_sparks(
//   p_user_id uuid,
//   p_amount int,
//   p_type text,
//   p_description text,
//   p_reference_id uuid default null
// ) returns int as $$
// declare new_balance int;
// begin
//   update profiles set sparks = sparks + p_amount
//   where id = p_user_id returning sparks into new_balance;
//
//   if new_balance < 0 then raise exception 'Insufficient sparks'; end if;
//
//   insert into points_transactions (user_id, type, amount, description, reference_id)
//   values (p_user_id, p_type, p_amount, p_description, p_reference_id);
//
//   return new_balance;
// end; $$ language plpgsql security definer;
// -----------------------------------------------------------------------------
export async function adjustSparks(
  userId: string,
  amount: number,
  type: PointsTransactionType,
  description: string,
  referenceId?: string
): Promise<number> {
  if (USE_MOCK_DATA) {
    // In mock mode, balance is managed by PointsContext; this function
    // just echoes the intended final amount so the context can update.
    return amount; // consumer should add/subtract locally
  }

  // TODO SUPABASE:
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
  if (USE_MOCK_DATA) return [];

  // TODO SUPABASE:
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
  if (USE_MOCK_DATA) return () => {};

  // TODO SUPABASE:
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
