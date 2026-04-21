// =============================================================================
// FORGOT PASSWORD SCREEN
// =============================================================================

import React, { useState } from 'react';
import {
  StyleSheet, View, TextInput, TouchableOpacity,
  ScrollView, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { Mail, ArrowLeft } from 'lucide-react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import * as AuthService from '@/services/auth.service';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim()) return;
    setIsLoading(true);
    try {
      await AuthService.sendPasswordReset(email.trim());
      setSent(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message ?? 'Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <ArrowLeft color={Colors.brand.yellow} size={22} />
        </TouchableOpacity>

        <ThemedText type="display" style={styles.heading}>
          <ThemedText type="display" style={{ color: Colors.brand.yellow }}>Reset </ThemedText>
          password
        </ThemedText>
        <ThemedText type="body" style={styles.subheading}>
          We'll email you a secure reset link.
        </ThemedText>

        {sent ? (
          <View style={styles.successCard}>
            <ThemedText type="sectionHeader" style={{ color: Colors.brand.green }}>
              Check your inbox
            </ThemedText>
            <ThemedText type="body" style={styles.successText}>
              We sent a password reset link to {email}. Follow the instructions to set a new password.
            </ThemedText>
            <TouchableOpacity style={styles.submitBtn} onPress={() => router.replace('/(auth)/login')}>
              <ThemedText style={styles.submitBtnText}>Back to Login</ThemedText>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.inputWrapper}>
              <Mail color={Colors.brand.yellow} size={18} />
              <TextInput
                value={email} onChangeText={setEmail}
                placeholder="Email" placeholderTextColor={Colors.brand.textMuted}
                style={styles.input} autoCapitalize="none" keyboardType="email-address"
              />
            </View>

            <TouchableOpacity
              style={[styles.submitBtn, isLoading && { opacity: 0.5 }]}
              onPress={handleSubmit} disabled={isLoading}
            >
              <ThemedText style={styles.submitBtnText}>
                {isLoading ? 'Sending...' : 'Send Reset Link'}
              </ThemedText>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.brand.oxfordBlue },
  scroll: { padding: Spacing.xl, paddingTop: 80 },
  backBtn: {
    width: 40, height: 40, backgroundColor: Colors.brand.stallionBlack,
    borderRadius: Radius.sm, justifyContent: 'center', alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  heading: { color: Colors.brand.creamWhite, fontSize: 30, lineHeight: 40, marginBottom: Spacing.sm },
  subheading: { color: Colors.brand.textMuted, marginBottom: Spacing.xxl },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    borderWidth: 1, borderColor: Colors.brand.yellow, borderRadius: Radius.pill,
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm + 2,
    marginBottom: Spacing.lg,
  },
  input: { flex: 1, color: Colors.brand.creamWhite, fontFamily: Fonts.body, fontSize: 14 },
  submitBtn: {
    backgroundColor: Colors.brand.yellow, borderRadius: Radius.pill,
    paddingVertical: Spacing.base, alignItems: 'center',
  },
  submitBtnText: { color: Colors.brand.stallionBlack, fontFamily: Fonts.heading, fontSize: 16 },
  successCard: {
    backgroundColor: Colors.brand.stallionBlack,
    borderRadius: Radius.xl, padding: Spacing.xl,
    gap: Spacing.base,
  },
  successText: { color: Colors.brand.creamWhite, opacity: 0.8 },
});
