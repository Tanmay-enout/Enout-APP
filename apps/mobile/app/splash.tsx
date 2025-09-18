import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { session } from '../src/auth/session';
import { api } from '../src/api/client';

export default function SplashScreen() {
  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Show splash for at least 1 second
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Check if user has tokens
        const hasTokens = await session.hasTokens();
        
        if (!hasTokens) {
          // No tokens, go to auth
          router.replace('/(auth)/email');
          return;
        }

        // Has tokens, verify they're still valid
        try {
          await api.getMe();
          // Tokens are valid, go to main app
          router.replace('/(tabs)/schedule');
        } catch (error) {
          // Tokens are invalid, clear them and go to auth
          await session.clearTokens();
          router.replace('/(auth)/email');
        }
      } catch (error) {
        console.error('Splash initialization error:', error);
        // On any error, go to auth
        router.replace('/(auth)/email');
      }
    };

    initializeApp();
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.logoContainer}>
        <Text style={styles.logo}>Enout</Text>
        <Text style={styles.tagline}>Event Management</Text>
      </View>
      
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: '#007AFF',
    flex: 1,
    justifyContent: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
  },
  loadingText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
    marginTop: 16,
  },
  logo: {
    color: '#fff',
    fontSize: 48,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 80,
  },
  tagline: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
    fontWeight: '300',
  },
});
