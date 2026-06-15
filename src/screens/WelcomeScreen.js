import React, { useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, Image } from 'react-native';
import Button from '../components/Button';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../contexts/AuthContext';
import { Colors, Typography, Radius, Spacing } from '../constants/theme';

export default function WelcomeScreen({ navigation }) {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) navigation.replace('ChatList');
  }, [isAuthenticated, navigation]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Text style={styles.title}>ChatMunMun</Text>
        <Text style={styles.subtitle}>chat with those who matter</Text>
      </View>

      <View style={styles.illustrationContainer}>
        <Image source={require('../../assets/chatmunmun.png')} style={styles.logo} resizeMode="contain" />
      </View>

      <View style={styles.buttonContainer}>
        <Button 
          title="Get started" 
          onPress={() => navigation.navigate('Signup')} 
        />

        <Button 
          title="I already have an account" 
          type="secondary"
          onPress={() => navigation.navigate('Login')} 
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
    paddingHorizontal: Spacing.xl,
  },
  header: {
    alignItems: 'center',
    marginTop: Spacing.xxl,
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: Typography.xxl,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: Typography.base,
    color: Colors.textMuted,
  },
  illustrationContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 280,
    height: 280,
  },
  buttonContainer: {
    marginBottom: Spacing.xxl,
    gap: Spacing.md,
  },
});
