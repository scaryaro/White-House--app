import 'react-native-reanimated';
import React, { useEffect } from 'react';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold } from '@expo-google-fonts/dm-sans';
import { PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display';
import { useAuth } from '@/store/auth';
import { useCall } from '@/services/call';
import { getSocket } from '@/services/socket';
import { colors } from '@/constants/theme';

void SplashScreen.preventAutoHideAsync();
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000, gcTime: 5 * 60_000, refetchOnWindowFocus: false } } });

function RealtimeBridge() {
  const user = useAuth((s) => s.user);
  const incoming = useCall((s) => s.bindSocket);
  useEffect(() => {
    if (!user) return;
    let off: (() => void) | undefined;
    const t = setInterval(() => {
      const s = getSocket();
      if (!s) return;
      clearInterval(t);
      off = incoming(s);
      const refresh = () => { queryClient.invalidateQueries({ queryKey: ['orders'] }); queryClient.invalidateQueries({ queryKey: ['order'] }); };
      s.on('order:status', refresh);
      s.on('order:payment', refresh);
      s.on('notification', () => queryClient.invalidateQueries({ queryKey: ['notifications'] }));
      s.on('restaurant:updated', () => queryClient.invalidateQueries({ queryKey: ['restaurant'] }));
    }, 300);
    return () => { clearInterval(t); off?.(); };
  }, [user, incoming]);
  return null;
}

export default function RootLayout() {
  const [loaded] = useFonts({ DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold, PlayfairDisplay_700Bold });
  const bootstrap = useAuth((s) => s.bootstrap);
  const ready = useAuth((s) => s.ready);
  useEffect(() => { void bootstrap(); }, [bootstrap]);
  useEffect(() => { if (loaded && ready) SplashScreen.hideAsync(); }, [loaded, ready]);
  if (!loaded || !ready) return null;
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="light" />
        <RealtimeBridge />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.cream }, animation: 'fade' }}>
          <Stack.Screen name="call" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
        </Stack>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
