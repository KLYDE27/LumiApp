// =============================================================================
// AUTH CONTEXT
// Provides the current user everywhere and handles sign-in/out flows.
// =============================================================================

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useRouter, useSegments } from 'expo-router';
import * as AuthService from '@/services/auth.service';
import type { User } from '@/types';
import { Colors } from '@/constants/theme';

// =============================================================================
// CONTEXT
// =============================================================================
type AuthContextValue = {
  user: User | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (payload: AuthService.SignUpPayload) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

// =============================================================================
// PROVIDER
// =============================================================================
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // ---- Load session on boot ----
  useEffect(() => {
    (async () => {
      try {
        const current = await AuthService.getCurrentUser();
        setUser(current);
      } catch (e) {
        console.warn('[auth] getCurrentUser failed:', e);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  // ---- Actions ----
  const handleSignIn = useCallback(async (email: string, password: string) => {
    const u = await AuthService.signIn(email, password);
    setUser(u);
  }, []);

  const handleSignUp = useCallback(async (payload: AuthService.SignUpPayload) => {
    const u = await AuthService.signUp(payload);
    setUser(u);
  }, []);

  const handleGoogle = useCallback(async () => {
    await AuthService.signInWithGoogle();
  }, []);

  const handleSignOut = useCallback(async () => {
    await AuthService.signOut();
    setUser(null);
  }, []);

  const refresh = useCallback(async () => {
    const u = await AuthService.getCurrentUser();
    setUser(u);
  }, []);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.brand.oxfordBlue }}>
        <ActivityIndicator color={Colors.brand.yellow} size="large" />
      </View>
    );
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        signIn: handleSignIn,
        signUp: handleSignUp,
        signInWithGoogle: handleGoogle,
        signOut: handleSignOut,
        refresh,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// =============================================================================
// ROUTE GUARD — redirects based on auth state + role
// Mount this ONCE at the top of the app inside AuthProvider.
// =============================================================================
export function useProtectedRoute() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inAdminGroup = segments[0] === '(admin)';

    if (!user && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (user) {
      if (inAuthGroup) {
        // Redirect to role-appropriate home
        if (user.role === 'admin') router.replace('/(admin)/');
        else router.replace('/(tabs)/');
      } else if (user.role === 'student' && inAdminGroup) {
        // Students can't access admin routes
        router.replace('/(tabs)/');
      }
    }
  }, [user, segments, isLoading]);
}
