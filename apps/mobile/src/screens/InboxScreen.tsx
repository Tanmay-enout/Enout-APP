import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../types/navigation';
import { api } from '../api/client';

interface Message {
  id: string;
  subject: string;
  body: string;
  createdAt: string;
  read: boolean;
  attachments: Array<{
    id: string;
    name: string;
    url: string;
  }>;
}

type InboxScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Main'>;

export default function InboxScreen() {
  const navigation = useNavigation<InboxScreenNavigationProp>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchMessages = async () => {
    try {
      const response = await api.getMessages();
      setMessages(response.data);
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to load messages');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchMessages();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } else if (diffInHours < 168) { // 7 days
      return date.toLocaleDateString('en-US', { weekday: 'short' });
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
    }
  };

  const handleMessagePress = (message: Message) => {
    // Navigate to message detail screen
    navigation.navigate('MessageDetail', { messageId: message.id });
  };

  const renderMessage = ({ item }: { item: Message }) => (
    <TouchableOpacity
      style={[styles.messageCard, !item.read && styles.unreadMessage]}
      onPress={() => handleMessagePress(item)}
    >
      <View style={styles.messageHeader}>
        <Text style={[styles.messageSubject, !item.read && styles.unreadText]}>
          {item.subject}
        </Text>
        <Text style={styles.messageDate}>{formatDate(item.createdAt)}</Text>
      </View>
      <Text style={styles.messagePreview} numberOfLines={2}>
        {item.body}
      </Text>
      {item.attachments.length > 0 && (
        <View style={styles.attachmentsContainer}>
          <Text style={styles.attachmentsText}>
            📎 {item.attachments.length} attachment{item.attachments.length > 1 ? 's' : ''}
          </Text>
        </View>
      )}
      {!item.read && <View style={styles.unreadDot} />}
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading messages...</Text>
      </View>
    );
  }

  const unreadCount = messages.filter(msg => !msg.read).length;

  return (
    <View style={styles.container}>
      {unreadCount > 0 && (
        <View style={styles.unreadBadge}>
          <Text style={styles.unreadBadgeText}>
            {unreadCount} unread message{unreadCount > 1 ? 's' : ''}
          </Text>
        </View>
      )}
      <FlatList
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No messages</Text>
            <Text style={styles.emptySubtext}>
              Your inbox is empty
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  attachmentsContainer: {
    marginTop: 4,
  },
  attachmentsText: {
    color: '#007AFF',
    fontSize: 12,
    fontWeight: '500',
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
  listContainer: {
    padding: 16,
  },
  loadingText: {
    color: '#666',
    fontSize: 16,
    marginTop: 10,
  },
  messageCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    elevation: 5,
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
  messageDate: {
    color: '#666',
    fontSize: 12,
  },
  messageHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  messagePreview: {
    color: '#666',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  messageSubject: {
    color: '#1a1a1a',
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    marginRight: 8,
  },
  unreadBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#007AFF',
    borderRadius: 20,
    marginHorizontal: 16,
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  unreadBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  unreadDot: {
    backgroundColor: '#007AFF',
    borderRadius: 4,
    height: 8,
    position: 'absolute',
    right: 16,
    top: 16,
    width: 8,
  },
  unreadMessage: {
    borderLeftColor: '#007AFF',
    borderLeftWidth: 4,
  },
  unreadText: {
    fontWeight: '600',
  },
});
