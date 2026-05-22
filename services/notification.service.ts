// =============================================================================
// NOTIFICATION SERVICE (Live Supabase Integration)
// =============================================================================

import { supabase } from '@/lib/supabase';
import type { AppNotification } from '@/types';

export async function getNotifications(userId: string): Promise<AppNotification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []).map(rowToNotif);
}

export async function markAsRead(notificationId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('id', notificationId);
  if (error) throw error;
}

export async function markAllAsRead(userId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('user_id', userId)
    .eq('read', false);
  if (error) throw error;
}

export function subscribeToNotifications(
  userId: string,
  onNew: (n: AppNotification) => void
): () => void {
  const channel = supabase
    .channel(`notif-${userId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
      (payload: any) => onNew(rowToNotif(payload.new))
    )
    .subscribe();
  return () => supabase.removeChannel(channel);
}

function rowToNotif(row: any): AppNotification {
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    title: row.title,
    message: row.message,
    read: row.read,
    actionRoute: row.action_route,
    actionParams: row.action_params,
    createdAt: row.created_at,
  };
}