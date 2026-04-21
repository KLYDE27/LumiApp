// =============================================================================
// AUTH SERVICE
// All authentication logic lives here. Screens never call supabase.auth directly.
//
// BACKEND: Each function has a `// TODO SUPABASE:` block showing the real query.
// The mock fallback keeps the UI working offline during dev.
// =============================================================================

import { supabase, USE_MOCK_DATA } from '@/lib/supabase';
import { MOCK_STUDENT, MOCK_ADMIN } from '@/lib/mock-data';
import type { User, UserRole } from '@/types';

export type SignUpPayload = {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  studentId?: string;
  department?: string;
};

// -----------------------------------------------------------------------------
// SIGN IN
// -----------------------------------------------------------------------------
export async function signIn(email: string, password: string): Promise<User> {
  if (USE_MOCK_DATA) {
    // Toggle preview role by email prefix
    return email.toLowerCase().startsWith('nina') || email.toLowerCase().startsWith('admin')
      ? MOCK_ADMIN
      : MOCK_STUDENT;
  }

  // TODO SUPABASE:
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  if (!data.user) throw new Error('No user returned');

  return fetchUserProfile(data.user.id);
}

// -----------------------------------------------------------------------------
// SIGN UP
// -----------------------------------------------------------------------------
export async function signUp(payload: SignUpPayload): Promise<User> {
  if (USE_MOCK_DATA) {
    return {
      ...(payload.role === 'admin' ? MOCK_ADMIN : MOCK_STUDENT),
      email: payload.email,
      fullName: payload.fullName,
      role: payload.role,
      studentId: payload.studentId,
      department: payload.department,
    };
  }

  // TODO SUPABASE: auth.signUp + profiles insert
  const { data, error } = await supabase.auth.signUp({
    email: payload.email,
    password: payload.password,
  });
  if (error) throw error;
  if (!data.user) throw new Error('No user returned');

  // Create profile row
  const profile = {
    id: data.user.id,
    email: payload.email,
    full_name: payload.fullName,
    role: payload.role,
    student_id: payload.studentId,
    department: payload.department,
    sparks: 0,
  };
  const { error: profileError } = await supabase.from('profiles').insert(profile);
  if (profileError) throw profileError;

  return fetchUserProfile(data.user.id);
}

// -----------------------------------------------------------------------------
// SIGN IN WITH GOOGLE (OAuth)
// -----------------------------------------------------------------------------
export async function signInWithGoogle(): Promise<void> {
  if (USE_MOCK_DATA) return;

  // TODO SUPABASE: configure Google provider in Supabase dashboard first
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: 'lumiapp://auth/callback', // expo-router deep-link
    },
  });
  if (error) throw error;
}

// -----------------------------------------------------------------------------
// SIGN OUT
// -----------------------------------------------------------------------------
export async function signOut(): Promise<void> {
  if (USE_MOCK_DATA) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

// -----------------------------------------------------------------------------
// FETCH CURRENT SESSION — call on app boot
// -----------------------------------------------------------------------------
export async function getCurrentUser(): Promise<User | null> {
  if (USE_MOCK_DATA) return null; // force login screen in mock mode

  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return null;

  return fetchUserProfile(session.user.id);
}

// -----------------------------------------------------------------------------
// FETCH USER PROFILE (private helper)
// -----------------------------------------------------------------------------
async function fetchUserProfile(userId: string): Promise<User> {
  // TODO SUPABASE:
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) throw error;

  return {
    id: data.id,
    email: data.email,
    fullName: data.full_name,
    role: data.role,
    studentId: data.student_id,
    department: data.department,
    avatarUrl: data.avatar_url,
    sparks: data.sparks ?? 0,
    totalContributions: data.total_contributions ?? 0,
    totalChats: data.total_chats ?? 0,
    createdAt: data.created_at,
  };
}

// -----------------------------------------------------------------------------
// FORGOT PASSWORD
// -----------------------------------------------------------------------------
export async function sendPasswordReset(email: string): Promise<void> {
  if (USE_MOCK_DATA) return;
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) throw error;
}
