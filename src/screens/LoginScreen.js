import React, { useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, Image, Alert, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity,
} from 'react-native';
import Button from '../components/Button';
import Input from '../components/Input';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { Colors, Typography, Radius, Spacing } from '../constants/theme';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login, loading } = useAuth();

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Error', 'Please enter both email and password');
      return;
    }
    try {
      const result = await login(email.trim(), password);
      if (result.success) {
        // Navigation is handled automatically by App.js auth state
      } else {
        Alert.alert('Login failed', result.error || 'Invalid email or password.');
      }
    } catch {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
              <Ionicons name="chevron-back" size={24} color={Colors.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Log in</Text>
            <View style={{ width: 40 }} />
          </View>

          <View style={styles.logoContainer}>
            <Image source={require('../../assets/chatmunmun.png')} style={styles.logo} resizeMode="contain" />
          </View>

          <View style={styles.form}>
            <Input
              label="Email"
              placeholder="your@email.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              containerStyle={{ marginBottom: Spacing.xl }}
            />

            <Input
              label="Password"
              placeholder="••••••••"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              containerStyle={{ marginBottom: Spacing.xl }}
            />

            <Button
              title="Log in"
              onPress={handleLogin}
              loading={loading}
              style={{ marginTop: Spacing.md }}
            />
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
              <Text style={styles.footerLink}>Sign up</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll: { flexGrow: 1, paddingHorizontal: Spacing.xl },
  header: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingTop: Spacing.sm, paddingBottom: Spacing.lg,
  },
  backButton: { padding: Spacing.sm },
  headerTitle: { fontSize: Typography.lg, fontWeight: '600', color: Colors.textPrimary },
  logoContainer: { alignItems: 'center', marginVertical: Spacing.xl },
  logo: { width: 160, height: 160 },
  form: { marginTop: Spacing.xl },
  footer: {
    flexDirection: 'row', justifyContent: 'center',
    alignItems: 'center', paddingVertical: Spacing.xxl,
  },
  footerText: { fontSize: Typography.sm, color: Colors.textMuted },
  footerLink: { fontSize: Typography.sm, color: Colors.primary600, fontWeight: '600' },
});
