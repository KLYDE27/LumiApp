// =============================================================================
// SUPABASE CLIENT (STUB)
// For frontend-only dev, Supabase is disabled and USE_MOCK_DATA is always true.
// When you're ready to integrate the real backend, uncomment the code below and
// run: npm install @supabase/supabase-js @react-native-async-storage/async-storage react-native-url-polyfill
// =============================================================================

// Dummy export so services don't crash on import
export const supabase = null as any;

// ALWAYS use mock data for now
export const USE_MOCK_DATA = true;

/* UNCOMMENT WHEN READY FOR REAL BACKEND:

import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.warn(
    '[supabase] Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY. ' +
      'Using mock data. Check .env and restart Expo.'
  );
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export const USE_MOCK_DATA = !SUPABASE_URL || !SUPABASE_ANON_KEY;

*/