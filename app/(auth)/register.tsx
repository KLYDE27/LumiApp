// =============================================================================
// REGISTER SCREEN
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
import { Mail, Key, User, Hash, Eye, EyeOff } from 'lucide-react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, Radius, Fonts } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import type { UserRole } from '@/types';

import MainLogo from '@/assets/icons/lumi-blue-yellow.svg';

export default function RegisterScreen() {
  const router = useRouter();
  const { signUp } = useAuth();

  const [role, setRole] = useState<UserRole>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [department, setDepartment] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = async () => {
    if (!email.trim() || !password.trim() || !fullName.trim()) {
      Alert.alert('Missing fields', 'Email, password, and full name are required.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Weak password', 'Password must be at least 6 characters.');
      return;
    }
    if (role === 'student' && !studentId.trim()) {
      Alert.alert('Missing field', 'Student ID is required.');
      return;
    }

    setIsLoading(true);
    try {
      await signUp({
        email: email.trim(),
        password,
        fullName: fullName.trim(),
        role,
        studentId: role === 'student' ? studentId.trim() : undefined,
        department: department.trim() || undefined,
      });
    } catch (err: any) {
      Alert.alert('Registration failed', err?.message ?? 'Please try again.');
    } finally {
      setIsLoading(false);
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
        <View style={styles.logoCircle}>
          <MainLogo/>
        </View>

        <ThemedText type="display" style={styles.heading}>
          <ThemedText type="display" style={{ color: Colors.brand.yellow }}>Create </ThemedText>
          your account
        </ThemedText>

        <View style={styles.subheadingRow}>
          <ThemedText type="body" style={styles.subheading}>Already have one? </ThemedText>
          <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
            <ThemedText type="defaultSemiBold" style={styles.link}>Login</ThemedText>
          </TouchableOpacity>
        </View>

        {/* Role toggle */}
        <View style={styles.roleToggle}>
          <TouchableOpacity
            style={[styles.roleBtn, role === 'student' && styles.roleBtnActive]}
            onPress={() => setRole('student')}
          >
            <ThemedText
              style={[styles.roleBtnText, role === 'student' && styles.roleBtnTextActive]}
            >
              🎓 Student
            </ThemedText>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.roleBtn, role === 'admin' && styles.roleBtnActive]}
            onPress={() => setRole('admin')}
          >
            <ThemedText
              style={[styles.roleBtnText, role === 'admin' && styles.roleBtnTextActive]}
            >
              ⚙️ Admin
            </ThemedText>
          </TouchableOpacity>
        </View>

        {/* Full Name */}
        <View style={styles.inputWrapper}>
          <User color={Colors.brand.yellow} size={18} />
          <TextInput
            value={fullName}
            onChangeText={setFullName}
            placeholder="Full name"
            placeholderTextColor={Colors.brand.textMuted}
            style={styles.input}
          />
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
          />
        </View>

        {/* Student ID (if student) */}
        {role === 'student' && (
          <View style={styles.inputWrapper}>
            <Hash color={Colors.brand.yellow} size={18} />
            <TextInput
              value={studentId}
              onChangeText={setStudentId}
              placeholder="Student ID (e.g. 2021-00123)"
              placeholderTextColor={Colors.brand.textMuted}
              style={styles.input}
            />
          </View>
        )}

        {/* Department */}
        <View style={styles.inputWrapper}>
          <User color={Colors.brand.yellow} size={18} />
          <TextInput
            value={department}
            onChangeText={setDepartment}
            placeholder={role === 'admin' ? 'Office / Department' : 'College / Department'}
            placeholderTextColor={Colors.brand.textMuted}
            style={styles.input}
          />
        </View>

        {/* Password */}
        <View style={styles.inputWrapper}>
          <Key color={Colors.brand.yellow} size={18} />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password (min 6 chars)"
            placeholderTextColor={Colors.brand.textMuted}
            style={styles.input}
            secureTextEntry={!showPassword}
          />
          <TouchableOpacity onPress={() => setShowPassword((s) => !s)}>
            {showPassword ? (
              <EyeOff color={Colors.brand.yellow} size={18} />
            ) : (
              <Eye color={Colors.brand.yellow} size={18} />
            )}
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.registerBtn, isLoading && styles.registerBtnDisabled]}
          onPress={handleRegister}
          disabled={isLoading}
        >
          <ThemedText style={styles.registerBtnText}>
            {isLoading ? 'Creating account...' : 'Create Account'}
          </ThemedText>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.brand.oxfordBlue },
  scroll: { padding: Spacing.xl, paddingTop: 80, paddingBottom: Spacing.xxxl },
  logoCircle: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: Colors.brand.creamWhite,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  logoDot: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.brand.yellow },
  heading: { color: Colors.brand.creamWhite, fontSize: 30, lineHeight: 40, marginBottom: Spacing.sm },
  subheadingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.xl },
  subheading: { color: Colors.brand.textMuted },
  link: { color: Colors.brand.yellow },

  roleToggle: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: Radius.pill,
    padding: 4,
    marginBottom: Spacing.base,
  },
  roleBtn: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    alignItems: 'center',
  },
  roleBtnActive: { backgroundColor: Colors.brand.yellow },
  roleBtnText: { color: Colors.brand.textMuted, fontFamily: Fonts.body, fontSize: 13 },
  roleBtnTextActive: { color: Colors.brand.stallionBlack, fontFamily: Fonts.heading },

  inputWrapper: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    borderWidth: 1, borderColor: Colors.brand.yellow, borderRadius: Radius.pill,
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm + 2,
    marginBottom: Spacing.base,
  },
  input: { flex: 1, color: Colors.brand.creamWhite, fontFamily: Fonts.body, fontSize: 14 },

  registerBtn: {
    backgroundColor: Colors.brand.yellow,
    borderRadius: Radius.pill, paddingVertical: Spacing.base,
    alignItems: 'center', marginTop: Spacing.md,
  },
  registerBtnDisabled: { opacity: 0.5 },
  registerBtnText: { color: Colors.brand.stallionBlack, fontFamily: Fonts.heading, fontSize: 16 },
});
