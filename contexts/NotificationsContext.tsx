// =============================================================================
// NOTIFICATIONS CONTEXT
// Live notifications + routing helpers.
// =============================================================================

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'expo-router';
import * as NotificationService from '@/services/notification.service';
import { useAuth } from './AuthContext';
import type { AppNotification } from '@/types';

type NotificationsContextValue = {
  notifications: AppNotification[];
  unreadCount: number;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  /** Handle tap on a notification — marks read and navigates to deep-link. */
  handleTap: (n: AppNotification) => Promise<void>;
  refresh: () => Promise<void>;
};

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

export function useNotifications(): NotificationsContextValue {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationsProvider');
  return ctx;
}

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  // ---- Initial load ----
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }
    refresh();
  }, [user?.id]);

  // ---- Realtime subscription ----
  useEffect(() => {
    if (!user) return;
    const unsubscribe = NotificationService.subscribeToNotifications(user.id, (n) => {
      setNotifications((prev) => [n, ...prev]);
    });
    return unsubscribe;
  }, [user?.id]);

  const refresh = useCallback(async () => {
    if (!user) return;
    try {
      const list = await NotificationService.getNotifications(user.id);
      setNotifications(list);
    } catch (e) {
      console.warn('[notif] refresh failed:', e);
    }
  }, [user?.id]);

  const markAsRead = useCallback(async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    await NotificationService.markAsRead(id);
  }, []);

  const markAllAsRead = useCallback(async () => {
    if (!user) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await NotificationService.markAllAsRead(user.id);
  }, [user?.id]);

  const handleTap = useCallback(
    async (n: AppNotification) => {
      // 1. Mark as read
      if (!n.read) await markAsRead(n.id);

      // 2. Deep-link route
      if (n.actionRoute) {
        if (n.actionParams) {
          router.push({ pathname: n.actionRoute as any, params: n.actionParams });
        } else {
          router.push(n.actionRoute as any);
        }
      }
    },
    [markAsRead, router]
  );

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <NotificationsContext.Provider
      value={{ notifications, unreadCount, markAsRead, markAllAsRead, handleTap, refresh }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}
