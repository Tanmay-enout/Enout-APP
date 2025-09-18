import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../types/navigation';
import { api } from '../api/client';

type InvitationScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Invitation'>;

interface Event {
  id: string;
  title: string;
  description: string | null;
  startDate: string;
  endDate: string;
  timezone: string;
  location: string | null;
}

export default function InvitationScreen() {
  const navigation = useNavigation<InvitationScreenNavigationProp>();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFirstEvent();
  }, []);

  const fetchFirstEvent = async () => {
    try {
      const response = await api.getEvents();
      const events = response.data;
      
      if (events && events.length > 0) {
        setEvent(events[0]); // Use first event
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to load event details');
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptInvitation = () => {
    // For now, just navigate to onboarding
    // In a real app, this might call an API to accept the invitation
    navigation.replace('OnboardingTasks');
  };

  const formatEventDate = (startDate: string, endDate: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    const startFormatted = start.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    
    const timeRange = `${start.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })} - ${end.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    
    return { startFormatted, timeRange };
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading invitation...</Text>
      </View>
    );
  }

  if (!event) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>No event found</Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.replace('OnboardingTasks')}
        >
          <Text style={styles.buttonText}>Continue</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const { startFormatted, timeRange } = formatEventDate(event.startDate, event.endDate);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.welcomeText}>🎉</Text>
          <Text style={styles.title}>You're Invited!</Text>
        </View>

        <View style={styles.eventCard}>
          <Text style={styles.eventTitle}>{event.title}</Text>
          
          {event.description && (
            <Text style={styles.eventDescription}>{event.description}</Text>
          )}
          
          <View style={styles.eventDetails}>
            <View style={styles.detailRow}>
              <Text style={styles.detailIcon}>📅</Text>
              <Text style={styles.detailText}>{startFormatted}</Text>
            </View>
            
            <View style={styles.detailRow}>
              <Text style={styles.detailIcon}>⏰</Text>
              <Text style={styles.detailText}>{timeRange}</Text>
            </View>
            
            {event.location && (
              <View style={styles.detailRow}>
                <Text style={styles.detailIcon}>📍</Text>
                <Text style={styles.detailText}>{event.location}</Text>
              </View>
            )}
            
            <View style={styles.detailRow}>
              <Text style={styles.detailIcon}>🌍</Text>
              <Text style={styles.detailText}>{event.timezone}</Text>
            </View>
          </View>
        </View>

        <View style={styles.messageContainer}>
          <Text style={styles.messageText}>
            We're excited to have you join us for this special event! 
            To complete your registration, please complete a few quick onboarding tasks.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.acceptButton}
          onPress={handleAcceptInvitation}
        >
          <Text style={styles.acceptButtonText}>Accept Invitation</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.skipButton}
          onPress={() => navigation.replace('OnboardingTasks')}
        >
          <Text style={styles.skipButtonText}>Skip for now</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  acceptButton: {
    alignItems: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 12,
    marginBottom: 12,
    padding: 16,
  },
  acceptButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  button: {
    alignItems: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 12,
    marginTop: 20,
    padding: 16,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  centerContainer: {
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    flex: 1,
    justifyContent: 'center',
  },
  container: {
    backgroundColor: '#f8f9fa',
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 60,
  },
  detailIcon: {
    fontSize: 16,
    marginRight: 12,
    width: 20,
  },
  detailRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: 12,
  },
  detailText: {
    color: '#333',
    flex: 1,
    fontSize: 16,
  },
  errorText: {
    color: '#666',
    fontSize: 18,
    marginBottom: 20,
  },
  eventCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    elevation: 8,
    marginBottom: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  eventDescription: {
    color: '#666',
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 20,
    textAlign: 'center',
  },
  eventDetails: {
    marginTop: 16,
  },
  eventTitle: {
    color: '#1a1a1a',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  loadingText: {
    color: '#666',
    fontSize: 16,
    marginTop: 10,
  },
  messageContainer: {
    backgroundColor: '#e3f2fd',
    borderRadius: 12,
    marginBottom: 32,
    padding: 16,
  },
  messageText: {
    color: '#1565c0',
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
  },
  skipButton: {
    alignItems: 'center',
    padding: 16,
  },
  skipButtonText: {
    color: '#666',
    fontSize: 16,
  },
  title: {
    color: '#1a1a1a',
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  welcomeText: {
    fontSize: 48,
    marginBottom: 16,
  },
});
