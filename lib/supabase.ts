import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

const supabaseUrl = 'https://hrzsnuuyehfjnllzdlut.supabase.co';
const supabaseAnonKey = 'sb_publishable_iPL6TbOrkEpx8OkKsbmzxA_YLKoT22Z';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export const USE_MOCK_DATA = false;