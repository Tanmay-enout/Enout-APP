import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { USE_MOBILE_MOCKS } from '../src/config/flags';

export default function SplashScreen() {
  const fadeAnim = new Animated.Value(0);
  const [tapCount, setTapCount] = useState(0);

  useEffect(() => {
    // Start fade-in animation
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 1500,
      useNativeDriver: true,
    }).start();

    // Navigate to auth/email after 1.5 seconds
    const timer = setTimeout(() => {
      router.replace('/(auth)/email');
    }, 2000);

    return () => clearTimeout(timer);
  }, [fadeAnim]);

  const handleLogoTap = () => {
    if (!USE_MOBILE_MOCKS) {
      // If mocks are disabled, just navigate to email screen
      router.replace('/(auth)/email');
      return;
    }
    
    const newTapCount = tapCount + 1;
    setTapCount(newTapCount);
    
    if (newTapCount >= 5) {
      // Navigate to DevQA screen
      router.push('/dev-qa');
      setTapCount(0);
    } else {
      // Reset tap count after 2 seconds
      setTimeout(() => setTapCount(0), 2000);
    }
  };

  const handleScreenTap = () => {
    // Allow tapping anywhere on screen to skip splash
    router.replace('/(auth)/email');
  };

  return (
    <TouchableOpacity style={styles.container} onPress={handleScreenTap} activeOpacity={1}>
      <Animated.View style={[styles.logoContainer, { opacity: fadeAnim }]}>
        <TouchableOpacity onPress={handleLogoTap} activeOpacity={0.8}>
          <Text style={styles.logo}>Enout</Text>
        </TouchableOpacity>
        <Text style={styles.tagline}>Event Management</Text>
        {USE_MOBILE_MOCKS && tapCount > 0 && (
          <Text style={styles.tapIndicator}>
            {tapCount}/5 taps to open DevQA
          </Text>
        )}
        <Text style={styles.tapToSkip}>Tap anywhere to continue</Text>
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    alignItems: 'center',
  },
  logo: {
    color: '#fff',
    fontSize: 48,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  tagline: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
    fontWeight: '300',
  },
  tapIndicator: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
    fontWeight: '300',
    marginTop: 8,
  },
  tapToSkip: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    fontWeight: '400',
    marginTop: 20,
    textAlign: 'center',
  },
});
