import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';

export function ActionButton({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.wrapper} onPress={onPress}>
      <LinearGradient 
        colors={Colors.brand.gradient} 
        start={{ x: 0, y: 0 }} 
        end={{ x: 1, y: 0 }} 
        style={styles.gradient}
      >
        <ThemedText type="defaultSemiBold" style={styles.text}>{title}</ThemedText>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, height: 60 },
  gradient: { flex: 1, borderRadius: 15, justifyContent: 'center', alignItems: 'center' },
  text: { color: Colors.dark.background, fontSize: 18 },
});