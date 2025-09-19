import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { router } from 'expo-router';

interface Task {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  route: string;
}

export default function TasksScreen() {
  const [tasks, setTasks] = useState([
    {
      id: 'idUpload',
      title: 'Upload ID Document',
      description: 'Upload your passport or driver\'s license',
      completed: false,
      route: '/(tasks)/id-upload',
    },
    {
      id: 'registrationForm',
      title: 'Complete Registration Form',
      description: 'Fill out your personal information',
      completed: false,
      route: '/(tasks)/registration-form',
    },
    {
      id: 'phone',
      title: 'Verify Phone Number',
      description: 'Verify your phone number with OTP',
      completed: false,
      route: '/(tasks)/phone-verification',
    },
  ]);

  const completedTasks = tasks.filter(task => task.completed).length;
  const allCompleted = completedTasks === tasks.length;

  const handleTaskPress = (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (task && !task.completed) {
      router.push(task.route as any);
    }
  };

  const handleComplete = (taskId: string) => {
    setTasks(prev => prev.map(task => 
      task.id === taskId 
        ? { ...task, completed: true }
        : task
    ));
  };

  const handleContinue = () => {
    router.replace('/(tabs)/schedule');
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Complete Your Setup</Text>
        <Text style={styles.subtitle}>
          {completedTasks} of {tasks.length} tasks completed
        </Text>
      </View>

      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View 
            style={[
              styles.progressFill,
              { width: `${(completedTasks / tasks.length) * 100}%` }
            ]} 
          />
        </View>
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
            disabled={task.completed}
          >
            <View style={styles.taskContent}>
              <View style={styles.taskInfo}>
                <Text style={[
                  styles.taskTitle,
                  task.completed && styles.taskTitleCompleted,
                ]}>
                  {task.title}
                </Text>
                <Text style={[
                  styles.taskDescription,
                  task.completed && styles.taskDescriptionCompleted,
                ]}>
                  {task.description}
                </Text>
              </View>
              <View style={[
                styles.statusBadge,
                task.completed ? styles.statusCompleted : styles.statusPending,
              ]}>
                <Text style={[
                  styles.statusText,
                  task.completed ? styles.statusTextCompleted : styles.statusTextPending,
                ]}>
                  {task.completed ? 'Completed' : 'Pending'}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {allCompleted && (
        <TouchableOpacity style={styles.continueButton} onPress={handleContinue}>
          <Text style={styles.continueText}>Continue to App</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
  progressContainer: {
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e9ecef',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
  },
  tasksList: {
    paddingHorizontal: 24,
  },
  taskCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  taskCardCompleted: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#28a745',
  },
  taskContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  taskInfo: {
    flex: 1,
    marginRight: 16,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  taskTitleCompleted: {
    color: '#666',
  },
  taskDescription: {
    fontSize: 14,
    color: '#666',
  },
  taskDescriptionCompleted: {
    color: '#999',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusCompleted: {
    backgroundColor: '#d4edda',
  },
  statusPending: {
    backgroundColor: '#fff3cd',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusTextCompleted: {
    color: '#155724',
  },
  statusTextPending: {
    color: '#856404',
  },
  continueButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginHorizontal: 24,
    marginTop: 24,
    marginBottom: 32,
  },
  continueText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

