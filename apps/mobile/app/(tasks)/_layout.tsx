import { Stack } from 'expo-router';

export default function TasksLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="id-upload" />
      <Stack.Screen name="registration-form" />
      <Stack.Screen name="phone-verification" />
    </Stack>
  );
}
