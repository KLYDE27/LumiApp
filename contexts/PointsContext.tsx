// =============================================================================
// POINTS CONTEXT
// Provides a single source of truth for the user's sparks balance.
// The header, exchange screen, and redeem confirmation all pull from here,
// so redemptions instantly reflect everywhere.
//
// USAGE:
//   const { balance, redeem, refresh } = usePoints();
//   await redeem(reward); // deducts cost + updates UI everywhere
// =============================================================================

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import * as PointsService from '@/services/points.service';
import * as RewardService from '@/services/reward.service';
import { useAuth } from './AuthContext';
import type { Reward } from '@/types';
import { USE_MOCK_DATA } from '@/lib/supabase';

type PointsContextValue = {
  balance: number;
  isLoading: boolean;
  refresh: () => Promise<void>;
  /** Attempt to redeem. Returns the new balance. Throws on insufficient funds. */
  redeem: (reward: Reward) => Promise<number>;
  /** Award sparks (e.g. quest completion). */
  award: (amount: number, description: string) => Promise<void>;
  /** Check if the user can afford something. */
  canAfford: (cost: number) => boolean;
};

const PointsContext = createContext<PointsContextValue | null>(null);

export function usePoints(): PointsContextValue {
  const ctx = useContext(PointsContext);
  if (!ctx) throw new Error('usePoints must be used within PointsProvider');
  return ctx;
}

export function PointsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [balance, setBalance] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // ---- Initial load + user change ----
  useEffect(() => {
    if (!user) {
      setBalance(0);
      return;
    }
    setBalance(user.sparks);
    refresh();
  }, [user?.id]);

  // ---- Realtime subscription (live updates when admin adjusts or contributions approved) ----
  useEffect(() => {
    if (!user) return;
    const unsubscribe = PointsService.subscribeToSparks(user.id, (newBalance) => {
      setBalance(newBalance);
    });
    return unsubscribe;
  }, [user?.id]);

  // ---- Actions ----
  const refresh = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const latest = await PointsService.getBalance(user.id);
      setBalance(latest);
    } catch (e) {
      console.warn('[points] refresh failed:', e);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  const redeem = useCallback(
    async (reward: Reward): Promise<number> => {
      if (!user) throw new Error('Not signed in');
      if (balance < reward.cost) throw new Error('Insufficient sparks');

      if (USE_MOCK_DATA) {
        // Mock mode: update local state
        const newBalance = balance - reward.cost;
        setBalance(newBalance);
        return newBalance;
      }

      const newBalance = await RewardService.redeemReward(user.id, reward);
      setBalance(newBalance);
      return newBalance;
    },
    [user?.id, balance]
  );

  const award = useCallback(
    async (amount: number, description: string): Promise<void> => {
      if (!user) return;

      if (USE_MOCK_DATA) {
        setBalance((b) => b + amount);
        return;
      }

      const newBalance = await PointsService.adjustSparks(user.id, amount, 'bonus', description);
      setBalance(newBalance);
    },
    [user?.id]
  );

  const canAfford = useCallback((cost: number) => balance >= cost, [balance]);

  return (
    <PointsContext.Provider value={{ balance, isLoading, refresh, redeem, award, canAfford }}>
      {children}
    </PointsContext.Provider>
  );
}
