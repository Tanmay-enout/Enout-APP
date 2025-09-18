import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { api } from '../api/client';

interface Event {
  id: string;
  title: string;
  description: string | null;
  startDate: string;
  endDate: string;
  timezone: string;
  location: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function ScheduleScreen() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchEvents = async () => {
    try {
      const response = await api.getEvents();
      setEvents(response.data);
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to load events');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchEvents();
  };

  const formatEventTime = (startDate: string, endDate: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    const date = start.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    
    const timeRange = `${start.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })} - ${end.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    
    return { date, timeRange };
  };

  const renderEvent = ({ item }: { item: Event }) => {
    const { date, timeRange } = formatEventTime(item.startDate, item.endDate);
    
    return (
      <View style={styles.eventCard}>
        <View style={styles.eventTimeContainer}>
          <Text style={styles.eventDate}>{date}</Text>
          <Text style={styles.eventTime}>{timeRange}</Text>
        </View>
        
        <View style={styles.eventContent}>
          <Text style={styles.eventTitle}>{item.title}</Text>
          {item.location && (
            <Text style={styles.eventLocation}>📍 {item.location}</Text>
          )}
          {item.description && (
            <Text style={styles.eventDescription}>{item.description}</Text>
          )}
        </View>
        
        <View style={styles.eventIndicator} />
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading events...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={events}
        renderItem={renderEvent}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No events scheduled</Text>
            <Text style={styles.emptySubtext}>
              Check back later for upcoming events
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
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
  emptyContainer: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingTop: 100,
  },
  emptySubtext: {
    color: '#999',
    fontSize: 14,
    textAlign: 'center',
  },
  emptyText: {
    color: '#666',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  eventCard: {
    alignItems: 'flex-start',
    backgroundColor: '#fff',
    borderRadius: 12,
    elevation: 5,
    flexDirection: 'row',
    marginBottom: 12,
    padding: 16,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
  },
  eventContent: {
    flex: 1,
  },
  eventDate: {
    color: '#007AFF',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
    textAlign: 'center',
  },
  eventDescription: {
    color: '#888',
    fontSize: 13,
    lineHeight: 18,
  },
  eventIndicator: {
    backgroundColor: '#007AFF',
    borderBottomLeftRadius: 12,
    borderTopLeftRadius: 12,
    bottom: 0,
    left: 0,
    position: 'absolute',
    top: 0,
    width: 4,
  },
  eventLocation: {
    color: '#666',
    fontSize: 13,
    marginBottom: 4,
  },
  eventTime: {
    color: '#666',
    fontSize: 10,
    lineHeight: 14,
    textAlign: 'center',
  },
  eventTimeContainer: {
    alignItems: 'center',
    marginRight: 16,
    width: 80,
  },
  eventTitle: {
    color: '#1a1a1a',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
  },
  listContainer: {
    padding: 16,
  },
  loadingText: {
    color: '#666',
    fontSize: 16,
    marginTop: 10,
  },
});
