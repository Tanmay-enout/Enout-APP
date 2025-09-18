import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../types/navigation';
import { session } from '../auth/session';
import { api } from '../api/client';

type SplashScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Splash'>;

export default function SplashScreen() {
  const navigation = useNavigation<SplashScreenNavigationProp>();

  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Show splash for at least 1 second
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Check if user has tokens
        const hasTokens = await session.hasTokens();
        
        if (!hasTokens) {
          // No tokens, go to auth
          navigation.replace('AuthEmail');
          return;
        }

        // Has tokens, verify they're still valid
        try {
          await api.getMe();
          // Tokens are valid, go to main app
          navigation.replace('Main');
        } catch (error) {
          // Tokens are invalid, clear them and go to auth
          await session.clearTokens();
          navigation.replace('AuthEmail');
        }
      } catch (error) {
        console.error('Splash initialization error:', error);
        // On any error, go to auth
        navigation.replace('AuthEmail');
      }
    };

    initializeApp();
  }, [navigation]);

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
