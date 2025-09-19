import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { USE_MOBILE_MOCKS } from '../config/flags';

const DevQA = () => {
  // Only render this component when mocks are enabled
  if (!USE_MOBILE_MOCKS) {
    return null;
  }

  const handleStartInvited = () => {
    // Navigate to email screen with pre-filled invited email
    router.push({
      pathname: '/(auth)/email',
      params: { email: 'invited@enout.local' },
    });
  };

  const handleStartNotInvited = () => {
    // Navigate to email screen with pre-filled random email
    router.push({
      pathname: '/(auth)/email',
      params: { email: 'notinvited@example.com' },
    });
  };

  const handleOpenTasks = () => {
    // Skip invite flow and go directly to tasks
    router.push('/(tasks)');
  };

  const handleMarkRegFormCompleted = () => {
    Alert.alert(
      'Registration Form',
      'Mark registration form as completed?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark Complete',
          onPress: () => {
            // This would update the mock data
            Alert.alert('Success', 'Registration form marked as completed');
          },
        },
      ]
    );
  };

  const handleMarkIdUploadCompleted = () => {
    Alert.alert(
      'ID Upload',
      'Mark ID upload as completed?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark Complete',
          onPress: () => {
            // This would update the mock data
            Alert.alert('Success', 'ID upload marked as completed');
          },
        },
      ]
    );
  };

  const handleMarkPhoneVerified = () => {
    Alert.alert(
      'Phone Verification',
      'Mark phone verification as completed?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark Complete',
          onPress: () => {
            // This would update the mock data
            Alert.alert('Success', 'Phone verification marked as completed');
          },
        },
      ]
    );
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

  const handleBack = () => {
    router.back();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Dev QA Menu</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Authentication Flows</Text>
          
          <TouchableOpacity style={styles.button} onPress={handleStartInvited}>
            <Text style={styles.buttonText}>Start → Email (Invited)</Text>
            <Text style={styles.buttonSubtext}>invited@enout.local</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.button} onPress={handleStartNotInvited}>
            <Text style={styles.buttonText}>Start → Not Invited</Text>
            <Text style={styles.buttonSubtext}>notinvited@example.com</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Task Management</Text>
          
          <TouchableOpacity style={styles.button} onPress={handleOpenTasks}>
            <Text style={styles.buttonText}>Open Tasks</Text>
            <Text style={styles.buttonSubtext}>Skip invite, show tasks</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.button} onPress={handleMarkRegFormCompleted}>
            <Text style={styles.buttonText}>Mark Reg Form Completed</Text>
            <Text style={styles.buttonSubtext}>Update task status</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.button} onPress={handleMarkIdUploadCompleted}>
            <Text style={styles.buttonText}>Mark ID Upload Completed</Text>
            <Text style={styles.buttonSubtext}>Update task status</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.button} onPress={handleMarkPhoneVerified}>
            <Text style={styles.buttonText}>Mark Phone Verified</Text>
            <Text style={styles.buttonSubtext}>Update task status</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Main App Screens</Text>
          
          <TouchableOpacity style={styles.button} onPress={handleOpenInbox}>
            <Text style={styles.buttonText}>Open Inbox</Text>
            <Text style={styles.buttonSubtext}>View messages</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.button} onPress={handleOpenSchedule}>
            <Text style={styles.buttonText}>Open Schedule</Text>
            <Text style={styles.buttonSubtext}>View event schedule</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.button} onPress={handleOpenProfile}>
            <Text style={styles.buttonText}>Open Profile</Text>
            <Text style={styles.buttonSubtext}>View user profile</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Test Data</Text>
          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              • Invited user: invited@enout.local{'\n'}
              • OTP code: 12345{'\n'}
              • Phone: +91 99999 99999{'\n'}
              • Event: Phuket Offsite{'\n'}
              • 3 messages, 2 unread{'\n'}
              • All tasks pending by default
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#007AFF',
  },
  backButton: {
    marginRight: 15,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  title: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  button: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  buttonSubtext: {
    fontSize: 14,
    color: '#666',
  },
  infoBox: {
    backgroundColor: '#e3f2fd',
    padding: 15,
    borderRadius: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#2196f3',
  },
  infoText: {
    fontSize: 14,
    color: '#1976d2',
    lineHeight: 20,
  },
});

export default DevQA;