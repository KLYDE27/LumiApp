// =============================================================================
// ROOT LAYOUT
// Entry point for the entire app. Wires providers in the correct order.
// =============================================================================

import 'react-native-gesture-handler';
import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';

import { AuthProvider, useProtectedRoute } from '@/contexts/AuthContext';
import { PointsProvider } from '@/contexts/PointsContext';
import { NotificationsProvider } from '@/contexts/NotificationsContext';

export default function RootLayout() {
  // TODO: Add Montserrat + Inter when font files are in /assets/fonts
  const [loaded] = useFonts({
    'Montserrat-Regular': require('@/assets/fonts/Montserrat-Regular.ttf'),
    'Montserrat-Bold': require('@/assets/fonts/Montserrat-Bold.ttf'),
    'MontserratAlternates-Bold': require('@/assets/fonts/MontserratAlternates-Bold.ttf'),
    'Inter-Regular': require('@/assets/fonts/Inter-Regular.ttf'),
  });
  if (!loaded) return null;

  return (
    <AuthProvider>
      <PointsProvider>
        <NotificationsProvider>
          <RootNav />
          <StatusBar style="light" />
        </NotificationsProvider>
      </PointsProvider>
    </AuthProvider>
  );
}

function RootNav() {
  useProtectedRoute();

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(admin)" />
      {/* Modals / full-screen routes */}
      <Stack.Screen name="chat-session" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="reward/[id]" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="admin-chat-session" options={{ animation: 'slide_from_right' }} />
    </Stack>
  );
}
