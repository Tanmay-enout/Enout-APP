import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { USE_MOBILE_MOCKS } from '../src/config/flags';
import { mockHandlers } from '../src/mocks/mobileMocks';

const DevQA: React.FC = () => {
  if (!USE_MOBILE_MOCKS) {
    return null;
  }

  const handleStartInvited = () => {
    router.push({
      pathname: '/(auth)/email',
      params: { email: 'invited@enout.local' },
    });
  };

  const handleStartNotInvited = () => {
    router.push({
      pathname: '/(auth)/email',
      params: { email: 'notinvited@example.com' },
    });
  };

  const handleOpenTasks = () => {
    router.push('/(tabs)/tasks');
  };

  const handleMarkRegistrationCompleted = async () => {
    try {
      await mockHandlers.markRegistrationCompleted();
      Alert.alert('Success', 'Registration marked as completed');
    } catch (error) {
      Alert.alert('Error', 'Failed to mark registration as completed');
    }
  };

  const handleMarkIdUploadCompleted = async () => {
    try {
      await mockHandlers.markIdUploadCompleted();
      Alert.alert('Success', 'ID upload marked as completed');
    } catch (error) {
      Alert.alert('Error', 'Failed to mark ID upload as completed');
    }
  };

  const handleMarkPhoneVerified = async () => {
    try {
      await mockHandlers.markPhoneVerified();
      Alert.alert('Success', 'Phone marked as verified');
    } catch (error) {
      Alert.alert('Error', 'Failed to mark phone as verified');
    }
  };

  const handleOpenInbox = () => {
    router.push('/(tabs)/mail');
  };

  const handleOpenSchedule = () => {
    router.push('/(tabs)/schedule');
  };

  const handleOpenProfile = () => {
    router.push('/(tabs)/profile');
  };

  const handleResetState = () => {
    mockHandlers.resetUserState();
    Alert.alert('Success', 'User state reset to initial values');
  };

  const currentUser = mockHandlers.getCurrentUser();

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🧪 Dev QA Tools</Text>
        <Text style={styles.subtitle}>Mock Mode Enabled</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🚀 Quick Start Flows</Text>
        
        <TouchableOpacity style={styles.button} onPress={handleStartInvited}>
          <Text style={styles.buttonText}>Start → Email (Invited)</Text>
          <Text style={styles.buttonSubtext}>invited@enout.local</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={handleStartNotInvited}>
          <Text style={styles.buttonText}>Start → Not Invited</Text>
          <Text style={styles.buttonSubtext}>notinvited@example.com</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={handleOpenTasks}>
          <Text style={styles.buttonText}>Open Tasks</Text>
          <Text style={styles.buttonSubtext}>Skip invite, show tasks</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>✅ Task Completion</Text>
        
        <TouchableOpacity style={styles.button} onPress={handleMarkRegistrationCompleted}>
          <Text style={styles.buttonText}>Mark Reg Form Completed</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={handleMarkIdUploadCompleted}>
          <Text style={styles.buttonText}>Mark ID Upload Completed</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={handleMarkPhoneVerified}>
          <Text style={styles.buttonText}>Mark Phone Verified</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📱 Navigation</Text>
        
        <TouchableOpacity style={styles.button} onPress={handleOpenInbox}>
          <Text style={styles.buttonText}>Open Inbox</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={handleOpenSchedule}>
          <Text style={styles.buttonText}>Open Schedule</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={handleOpenProfile}>
          <Text style={styles.buttonText}>Open Profile</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🔄 State Management</Text>
        
        <TouchableOpacity style={[styles.button, styles.resetButton]} onPress={handleResetState}>
          <Text style={styles.buttonText}>Reset User State</Text>
          <Text style={styles.buttonSubtext}>Clear all completions</Text>
        </TouchableOpacity>
      </View>

      {currentUser && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📊 Current State</Text>
          <View style={styles.stateContainer}>
            <Text style={styles.stateText}>
              ID Upload: {currentUser.profile.idDocumentUploaded ? '✅' : '❌'}
            </Text>
            <Text style={styles.stateText}>
              Registration: {currentUser.profile.registrationCompleted ? '✅' : '❌'}
            </Text>
            <Text style={styles.stateText}>
              Phone: {currentUser.profile.phoneVerified ? '✅' : '❌'}
            </Text>
            <Text style={styles.stateText}>
              Messages: {currentUser.messages.filter(m => !m.read).length} unread
            </Text>
          </View>
        </View>
      )}

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          This screen is only available in mock mode
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#007AFF',
    padding: 20,
    paddingTop: 60,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  section: {
    margin: 16,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    color: '#333',
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    alignItems: 'center',
  },
  resetButton: {
    backgroundColor: '#FF3B30',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonSubtext: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    marginTop: 2,
  },
  stateContainer: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
  },
  stateText: {
    fontSize: 14,
    marginBottom: 4,
    color: '#333',
  },
  footer: {
    padding: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
});

export default DevQA;