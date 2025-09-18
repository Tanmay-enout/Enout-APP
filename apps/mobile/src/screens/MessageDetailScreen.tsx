import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../../types/navigation';
import { api } from '../api/client';

type MessageDetailScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'MessageDetail'>;
type MessageDetailScreenRouteProp = RouteProp<RootStackParamList, 'MessageDetail'>;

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

export default function MessageDetailScreen() {
  const navigation = useNavigation<MessageDetailScreenNavigationProp>();
  const route = useRoute<MessageDetailScreenRouteProp>();
  const { messageId } = route.params;
  
  const [message, setMessage] = useState<Message | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRead, setIsRead] = useState(false);

  useEffect(() => {
    fetchMessage();
  }, [messageId]);

  const fetchMessage = async () => {
    try {
      const response = await api.getMessage(messageId);
      setMessage(response.data);
      setIsRead(response.data.read);
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to load message');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = () => {
    // In a real app, this would call an API to mark the message as read
    // For now, we'll just toggle the local state
    setIsRead(!isRead);
    
    if (message) {
      setMessage({
        ...message,
        read: !isRead,
      });
    }
  };

  const handleAttachmentPress = async (attachment: { id: string; name: string; url: string }) => {
    try {
      const supported = await Linking.canOpenURL(attachment.url);
      if (supported) {
        await Linking.openURL(attachment.url);
      } else {
        Alert.alert('Error', 'Unable to open this attachment');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to open attachment');
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading message...</Text>
      </View>
    );
  }

  if (!message) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>Message not found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.subject}>{message.subject}</Text>
            <Text style={styles.date}>{formatDate(message.createdAt)}</Text>
            
            <View style={styles.statusContainer}>
              <View style={[
                styles.statusBadge,
                isRead ? styles.readBadge : styles.unreadBadge
              ]}>
                <Text style={[
                  styles.statusText,
                  isRead ? styles.readText : styles.unreadText
                ]}>
                  {isRead ? 'Read' : 'Unread'}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.bodyContainer}>
            <Text style={styles.body}>{message.body}</Text>
          </View>

          {message.attachments.length > 0 && (
            <View style={styles.attachmentsContainer}>
              <Text style={styles.attachmentsTitle}>
                📎 Attachments ({message.attachments.length})
              </Text>
              {message.attachments.map((attachment) => (
                <TouchableOpacity
                  key={attachment.id}
                  style={styles.attachmentItem}
                  onPress={() => handleAttachmentPress(attachment)}
                >
                  <Text style={styles.attachmentName}>{attachment.name}</Text>
                  <Text style={styles.attachmentAction}>Tap to open →</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <View style={styles.actionBar}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleMarkAsRead}
        >
          <Text style={styles.actionButtonText}>
            Mark as {isRead ? 'Unread' : 'Read'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  actionBar: {
    backgroundColor: '#fff',
    borderTopColor: '#e0e0e0',
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  actionButton: {
    alignItems: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  attachmentAction: {
    color: '#007AFF',
    fontSize: 12,
    fontWeight: '500',
  },
  attachmentItem: {
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  attachmentName: {
    color: '#333',
    flex: 1,
    fontSize: 14,
  },
  attachmentsContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    elevation: 3,
    marginBottom: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  attachmentsTitle: {
    color: '#1a1a1a',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
  },
  body: {
    color: '#333',
    fontSize: 16,
    lineHeight: 24,
  },
  bodyContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    elevation: 3,
    marginBottom: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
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
  },
  date: {
    color: '#666',
    fontSize: 14,
    marginBottom: 12,
  },
  errorText: {
    color: '#666',
    fontSize: 18,
  },
  header: {
    marginBottom: 24,
  },
  loadingText: {
    color: '#666',
    fontSize: 16,
    marginTop: 10,
  },
  readBadge: {
    backgroundColor: '#e8f5e8',
  },
  readText: {
    color: '#2d5a2d',
  },
  scrollView: {
    flex: 1,
  },
  statusBadge: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  statusContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  subject: {
    color: '#1a1a1a',
    fontSize: 24,
    fontWeight: 'bold',
    lineHeight: 32,
    marginBottom: 8,
  },
  unreadBadge: {
    backgroundColor: '#e3f2fd',
  },
  unreadText: {
    color: '#1565c0',
  },
});
