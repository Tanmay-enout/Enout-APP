import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import useAuthStore from '../stores/auth';

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

export default function RootLayout() {
  const rehydrateTokens = useAuthStore((state) => state.rehydrateTokens);

  useEffect(() => {
    // Rehydrate tokens on app startup
    console.log('RootLayout: Starting token rehydration');
    rehydrateTokens().then(() => {
      console.log('RootLayout: Token rehydration completed');
    }).catch((error) => {
      console.error('RootLayout: Token rehydration failed:', error);
    });
  }, [rehydrateTokens]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <Stack
            screenOptions={{
              headerShown: false,
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="splash" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(tasks)" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="invite" />
            <Stack.Screen name="message-detail" />
            <Stack.Screen name="event-detail" />
            <Stack.Screen name="document-preview" />
            <Stack.Screen name="dev-qa" />
          </Stack>
          <StatusBar style="auto" />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
