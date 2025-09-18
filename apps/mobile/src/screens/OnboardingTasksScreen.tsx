import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../types/navigation';

type OnboardingTasksScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'OnboardingTasks'>;

interface Task {
  id: string;
  title: string;
  description: string;
  icon: string;
  completed: boolean;
}

const ONBOARDING_STORAGE_KEY = 'onboarding_tasks';

export default function OnboardingTasksScreen() {
  const navigation = useNavigation<OnboardingTasksScreenNavigationProp>();
  const [tasks, setTasks] = useState<Task[]>([
    {
      id: 'upload-id',
      title: 'Upload ID',
      description: 'Upload a photo of your government-issued ID for verification',
      icon: '🆔',
      completed: false,
    },
    {
      id: 'registration-form',
      title: 'Registration Form',
      description: 'Complete your personal information and emergency contacts',
      icon: '📝',
      completed: false,
    },
    {
      id: 'phone-verify',
      title: 'Phone Verification',
      description: 'Verify your phone number for important event updates',
      icon: '📱',
      completed: false,
    },
  ]);

  useEffect(() => {
    loadTaskStates();
  }, []);

  const loadTaskStates = async () => {
    try {
      const saved = await AsyncStorage.getItem(ONBOARDING_STORAGE_KEY);
      if (saved) {
        const savedTasks = JSON.parse(saved);
        setTasks(current => 
          current.map(task => ({
            ...task,
            completed: savedTasks[task.id] || false,
          }))
        );
      }
    } catch (error) {
      console.error('Failed to load task states:', error);
    }
  };

  const saveTaskStates = async (updatedTasks: Task[]) => {
    try {
      const taskStates = updatedTasks.reduce((acc, task) => {
        acc[task.id] = task.completed;
        return acc;
      }, {} as Record<string, boolean>);
      
      await AsyncStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(taskStates));
    } catch (error) {
      console.error('Failed to save task states:', error);
    }
  };

  const handleTaskPress = (taskId: string) => {
    // Show stub form for the task
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    Alert.alert(
      task.title,
      `This is a stub for ${task.title.toLowerCase()}. In a real app, this would open the actual form.`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Mark Complete',
          onPress: () => toggleTaskCompletion(taskId),
        },
      ]
    );
  };

  const toggleTaskCompletion = (taskId: string) => {
    const updatedTasks = tasks.map(task =>
      task.id === taskId ? { ...task, completed: !task.completed } : task
    );
    setTasks(updatedTasks);
    saveTaskStates(updatedTasks);
  };

  const allTasksCompleted = tasks.every(task => task.completed);
  const completedCount = tasks.filter(task => task.completed).length;

  const handleContinueToApp = () => {
    navigation.replace('Main');
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Complete Your Setup</Text>
          <Text style={styles.subtitle}>
            Please complete these tasks to finish your registration
          </Text>
          <Text style={styles.progress}>
            {completedCount} of {tasks.length} completed
          </Text>
        </View>

        <View style={styles.progressBar}>
          <View 
            style={[
              styles.progressFill, 
              { width: `${(completedCount / tasks.length) * 100}%` }
            ]} 
          />
        </View>

        <View style={styles.tasksList}>
          {tasks.map((task) => (
            <TouchableOpacity
              key={task.id}
              style={[
                styles.taskCard,
                task.completed && styles.taskCardCompleted,
              ]}
              onPress={() => handleTaskPress(task.id)}
            >
              <View style={styles.taskIcon}>
                <Text style={styles.taskIconText}>{task.icon}</Text>
                {task.completed && (
                  <View style={styles.checkmark}>
                    <Text style={styles.checkmarkText}>✓</Text>
                  </View>
                )}
              </View>
              
              <View style={styles.taskContent}>
                <Text style={[
                  styles.taskTitle,
                  task.completed && styles.taskTitleCompleted,
                ]}>
                  {task.title}
                </Text>
                <Text style={styles.taskDescription}>
                  {task.description}
                </Text>
              </View>
              
              <View style={styles.taskStatus}>
                {task.completed ? (
                  <Text style={styles.statusCompleted}>✓ Done</Text>
                ) : (
                  <Text style={styles.statusPending}>Tap to complete</Text>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {allTasksCompleted && (
          <View style={styles.completionContainer}>
            <Text style={styles.completionTitle}>🎉 All Done!</Text>
            <Text style={styles.completionText}>
              You've completed all the required tasks. Welcome to Enout!
            </Text>
            <TouchableOpacity
              style={styles.continueButton}
              onPress={handleContinueToApp}
            >
              <Text style={styles.continueButtonText}>Continue to App</Text>
            </TouchableOpacity>
          </View>
        )}

        {!allTasksCompleted && (
          <TouchableOpacity
            style={styles.skipButton}
            onPress={handleContinueToApp}
          >
            <Text style={styles.skipButtonText}>Skip for now</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  checkmark: {
    alignItems: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 8,
    height: 16,
    justifyContent: 'center',
    position: 'absolute',
    right: -4,
    top: -4,
    width: 16,
  },
  checkmarkText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  completionContainer: {
    alignItems: 'center',
    backgroundColor: '#e8f5e8',
    borderRadius: 16,
    marginBottom: 20,
    padding: 24,
  },
  completionText: {
    color: '#2d5a2d',
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 20,
    textAlign: 'center',
  },
  completionTitle: {
    color: '#2d5a2d',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  container: {
    backgroundColor: '#f8f9fa',
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 60,
  },
  continueButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingHorizontal: 32,
    paddingVertical: 12,
  },
  continueButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  progress: {
    color: '#007AFF',
    fontSize: 14,
    fontWeight: '600',
  },
  progressBar: {
    backgroundColor: '#e0e0e0',
    borderRadius: 2,
    height: 4,
    marginBottom: 32,
  },
  progressFill: {
    backgroundColor: '#007AFF',
    borderRadius: 2,
    height: '100%',
  },
  skipButton: {
    alignItems: 'center',
    padding: 16,
  },
  skipButtonText: {
    color: '#666',
    fontSize: 16,
  },
  statusCompleted: {
    color: '#007AFF',
    fontSize: 12,
    fontWeight: '600',
  },
  statusPending: {
    color: '#999',
    fontSize: 12,
  },
  subtitle: {
    color: '#666',
    fontSize: 16,
    marginBottom: 12,
    textAlign: 'center',
  },
  taskCard: {
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    elevation: 3,
    flexDirection: 'row',
    marginBottom: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  taskCardCompleted: {
    backgroundColor: '#f0f9ff',
    borderColor: '#007AFF',
    borderWidth: 1,
  },
  taskContent: {
    flex: 1,
  },
  taskDescription: {
    color: '#666',
    fontSize: 14,
    lineHeight: 20,
  },
  taskIcon: {
    marginRight: 16,
    position: 'relative',
  },
  taskIconText: {
    fontSize: 24,
  },
  taskStatus: {
    marginLeft: 12,
  },
  taskTitle: {
    color: '#1a1a1a',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  taskTitleCompleted: {
    color: '#007AFF',
  },
  tasksList: {
    marginBottom: 32,
  },
  title: {
    color: '#1a1a1a',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
});
