// =============================================================================
// NOTIFICATION SERVICE
// Clickable notifications with routing.
// =============================================================================

import { supabase, USE_MOCK_DATA } from '@/lib/supabase';
import { MOCK_NOTIFICATIONS } from '@/lib/mock-data';
import type { AppNotification } from '@/types';

export async function getNotifications(userId: string): Promise<AppNotification[]> {
  if (USE_MOCK_DATA) return MOCK_NOTIFICATIONS.filter((n) => n.userId === userId);

  // TODO SUPABASE:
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
  if (USE_MOCK_DATA) {
    const n = MOCK_NOTIFICATIONS.find((x) => x.id === notificationId);
    if (n) n.read = true;
    return;
  }

  // TODO SUPABASE:
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('id', notificationId);
  if (error) throw error;
}

export async function markAllAsRead(userId: string): Promise<void> {
  if (USE_MOCK_DATA) {
    MOCK_NOTIFICATIONS.forEach((n) => {
      if (n.userId === userId) n.read = true;
    });
    return;
  }

  // TODO SUPABASE:
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('user_id', userId)
    .eq('read', false);
  if (error) throw error;
}

/**
 * Subscribe to new notifications for a user in realtime.
 */
export function subscribeToNotifications(
  userId: string,
  onNew: (n: AppNotification) => void
): () => void {
  if (USE_MOCK_DATA) return () => {};

  // TODO SUPABASE:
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
