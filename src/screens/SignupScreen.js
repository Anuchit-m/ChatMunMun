import React, { useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, Alert, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity,
} from 'react-native';
import Button from '../components/Button';
import Input from '../components/Input';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { Colors, Typography, Radius, Spacing } from '../constants/theme';

export default function SignupScreen({ navigation }) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { signup, loading } = useAuth();

  const validate = () => {
    if (!username.trim()) { Alert.alert('Error', 'Please enter a username'); return false; }
    if (!email.includes('@')) { Alert.alert('Error', 'Please enter a valid email'); return false; }
    if (password.length < 6) { Alert.alert('Error', 'Password must be at least 6 characters'); return false; }
    return true;
  };

  const handleSignup = async () => {
    if (!validate()) return;
    try {
      const result = await signup(email.trim(), password, username.trim());
      if (result.success) {
        Alert.alert('Success', 'Account created successfully');
        // Navigation is handled automatically by App.js auth state
      } else {
        Alert.alert('Signup failed', result.error || 'Failed to create account.');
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
            <Text style={styles.headerTitle}>Create account</Text>
            <View style={{ width: 40 }} />
          </View>

          <View style={styles.form}>
            <Input
              label="Username"
              placeholder="how others will find you"
              value={username}
              onChangeText={setUsername}
              containerStyle={{ marginBottom: Spacing.xl }}
            />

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
              placeholder="at least 6 characters"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              containerStyle={{ marginBottom: Spacing.xl }}
            />

            <Button
              title="Sign up"
              onPress={handleSignup}
              loading={loading}
              style={{ marginTop: Spacing.xxl }}
            />
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.footerLink}>Log in</Text>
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
    justifyContent: 'space-between', paddingTop: Spacing.sm, paddingBottom: Spacing.xxl,
  },
  backButton: { padding: Spacing.sm },
  headerTitle: { fontSize: Typography.lg, fontWeight: '600', color: Colors.textPrimary },
  form: { flex: 1, paddingTop: Spacing.sm },
  footer: {
    flexDirection: 'row', justifyContent: 'center',
    alignItems: 'center', paddingVertical: Spacing.xxl,
  },
  footerText: { fontSize: Typography.sm, color: Colors.textMuted },
  footerLink: { fontSize: Typography.sm, color: Colors.primary600, fontWeight: '600' },
});
