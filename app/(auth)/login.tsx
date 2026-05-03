// =============================================================================
// LOGIN SCREEN
// =============================================================================

import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Mail, Key, Eye, EyeOff } from 'lucide-react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';

import MainLogo from '@/assets/icons/lumi-blue-yellow.svg';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn, signInWithGoogle } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing fields', 'Please enter both email and password.');
      return;
    }
    setIsLoading(true);
    try {
      await signIn(email.trim(), password);
      // Navigation handled by useProtectedRoute based on role
    } catch (err: any) {
      Alert.alert('Login failed', err?.message ?? 'Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogle = async () => {
    try {
      await signInWithGoogle();
    } catch (err: any) {
      Alert.alert('Google sign-in failed', err?.message ?? 'Try again.');
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Logo placeholder — replace with <Image> */}
        <View style={styles.logoCircle}>
          <MainLogo/>
        </View>

        {/* Heading */}
        <ThemedText type="display" style={styles.heading}>
          <ThemedText type="display" style={{ color: Colors.brand.yellow }}>Login </ThemedText>
          to your account
        </ThemedText>

        <View style={styles.subheadingRow}>
          <ThemedText type="body" style={styles.subheading}>Don't have an account? </ThemedText>
          <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
            <ThemedText type="defaultSemiBold" style={styles.link}>Sign Up</ThemedText>
          </TouchableOpacity>
        </View>

        {/* Email */}
        <View style={styles.inputWrapper}>
          <Mail color={Colors.brand.yellow} size={18} />
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            placeholderTextColor={Colors.brand.textMuted}
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />
        </View>

        {/* Password */}
        <View style={styles.inputWrapper}>
          <Key color={Colors.brand.yellow} size={18} />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            placeholderTextColor={Colors.brand.textMuted}
            style={styles.input}
            secureTextEntry={!showPassword}
            autoComplete="password"
          />
          <TouchableOpacity onPress={() => setShowPassword((s) => !s)}>
            {showPassword ? (
              <EyeOff color={Colors.brand.yellow} size={18} />
            ) : (
              <Eye color={Colors.brand.yellow} size={18} />
            )}
          </TouchableOpacity>
        </View>

        {/* Forgot */}
        <TouchableOpacity
          style={styles.forgotWrap}
          onPress={() => router.push('/(auth)/forgot-password')}
        >
          <ThemedText type="defaultSemiBold" style={styles.link}>Forgot Password?</ThemedText>
        </TouchableOpacity>

        {/* Login Button */}
        <TouchableOpacity
          style={[styles.loginBtn, isLoading && styles.loginBtnDisabled]}
          onPress={handleLogin}
          disabled={isLoading}
          activeOpacity={0.85}
        >
          <ThemedText style={styles.loginBtnText}>
            {isLoading ? 'Signing in...' : 'Login'}
          </ThemedText>
        </TouchableOpacity>

        {/* Divider */}
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <ThemedText type="caption" style={styles.dividerText}>Or login with</ThemedText>
          <View style={styles.dividerLine} />
        </View>

        {/* Google */}
        <TouchableOpacity style={styles.googleBtn} onPress={handleGoogle} activeOpacity={0.85}>
          <View style={styles.googleIcon}>
            <ThemedText style={styles.googleIconText}>G</ThemedText>
          </View>
          <ThemedText style={styles.googleText}>Google</ThemedText>
        </TouchableOpacity>

        {/* Mock mode hint */}
        <ThemedText type="caption" style={styles.hint}>
          Dev mode: use email starting with "nina" or "admin" to preview admin view.
        </ThemedText>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.brand.oxfordBlue },
  scroll: {
    flexGrow: 1,
    padding: Spacing.xl,
    paddingTop: 80,
    paddingBottom: Spacing.xxxl,
  },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.brand.creamWhite,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  logoDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.brand.yellow,
    // Replace with <Image source={require('@/assets/lumi-logo.png')} />
  },
  heading: {
    color: Colors.brand.creamWhite,
    fontSize: 32,
    lineHeight: 42,
    marginBottom: Spacing.sm,
  },
  subheadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  subheading: {
    color: Colors.brand.textMuted,
  },
  link: {
    color: Colors.brand.yellow,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Colors.brand.yellow,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm + 2,
    marginBottom: Spacing.base,
  },
  input: {
    flex: 1,
    color: Colors.brand.creamWhite,
    fontFamily: Fonts.body,
    fontSize: 14,
  },
  forgotWrap: {
    alignSelf: 'flex-end',
    marginBottom: Spacing.xl,
  },
  loginBtn: {
    backgroundColor: Colors.brand.yellow,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.base,
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  loginBtnDisabled: { opacity: 0.5 },
  loginBtnText: {
    color: Colors.brand.stallionBlack,
    fontFamily: Fonts.heading,
    fontSize: 16,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.brand.cardBorder,
  },
  dividerText: {
    color: Colors.brand.textMuted,
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: Colors.brand.cardBorder,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.base,
  },
  googleIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.brand.creamWhite,
    justifyContent: 'center',
    alignItems: 'center',
  },
  googleIconText: {
    color: '#4285F4',
    fontFamily: Fonts.heading,
    fontSize: 14,
  },
  googleText: {
    color: Colors.brand.creamWhite,
    fontFamily: Fonts.heading,
  },
  hint: {
    color: Colors.brand.textMuted,
    textAlign: 'center',
    marginTop: Spacing.xl,
    fontStyle: 'italic',
  },
});
