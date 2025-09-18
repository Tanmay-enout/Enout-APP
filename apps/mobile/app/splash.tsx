import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { session } from '../src/auth/session';
import { api } from '../src/api/client';
import { USE_MOBILE_MOCKS } from '../src/config/flags';

export default function SplashScreen() {
  const [tapCount, setTapCount] = useState(0);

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

  const handleLogoTap = () => {
    if (!USE_MOBILE_MOCKS) return;
    
    const newTapCount = tapCount + 1;
    setTapCount(newTapCount);
    
    if (newTapCount >= 5) {
      // Reset tap count and navigate to DevQA
      setTapCount(0);
      router.push('/dev-qa');
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity 
        style={styles.logoContainer}
        onPress={handleLogoTap}
        activeOpacity={0.8}
      >
        <Text style={styles.logo}>Enout</Text>
        <Text style={styles.tagline}>Event Management</Text>
        {USE_MOBILE_MOCKS && tapCount > 0 && (
          <Text style={styles.tapHint}>
            Tap {5 - tapCount} more times for DevQA
          </Text>
        )}
      </TouchableOpacity>
      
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
  tapHint: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
    marginTop: 8,
    fontStyle: 'italic',
  },
});

