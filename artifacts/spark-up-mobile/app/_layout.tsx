import React, { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ClerkProvider, useAuth } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { setAuthTokenGetter, setBaseUrl } from '@workspace/api-client-react';
import { LanguageProvider } from '@/i18n/language';
import {
  useFonts,
} from 'expo-font';
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';
import {
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from '@expo-google-fonts/manrope';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();
const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
const expoDomain = process.env.EXPO_PUBLIC_DOMAIN;
const clerkProxyUrl = process.env.EXPO_PUBLIC_CLERK_PROXY_URL;

setBaseUrl(expoDomain ? `https://${expoDomain}` : null);

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerBackTitle: 'Back' }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false, presentation: 'modal' }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="events/[eventId]" options={{ headerShown: false }} />
    </Stack>
  );
}

function ClerkApp() {
  const { getToken, isLoaded, userId } = useAuth();
  const [authTokenReady, setAuthTokenReady] = React.useState(false);

  useEffect(() => {
    setAuthTokenGetter(() => getToken());
    setAuthTokenReady(true);
    return () => setAuthTokenGetter(null);
  }, [getToken]);

  useEffect(() => {
    queryClient.clear();
  }, [userId]);

  if (!isLoaded || !authTokenReady) {
    return (
      <View style={styles.state}>
        <ActivityIndicator color="#FFB84D" />
        <Text style={styles.stateText}>Spark Up</Text>
      </View>
    );
  }

  return (
    <LanguageProvider>
      <RootLayoutNav />
    </LanguageProvider>
  );
}

function MissingClerkConfiguration() {
  return (
    <View style={styles.state}>
      <Text style={styles.errorTitle}>Spark Up</Text>
      <Text style={styles.stateText}>
        Не настроена авторизация мобильного приложения. Проверьте публичный ключ Clerk в настройках Expo.
      </Text>
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={styles.flex}>
      <KeyboardProvider>
        <SafeAreaProvider>
          <ErrorBoundary>
            {publishableKey ? (
              <ClerkProvider
                publishableKey={publishableKey}
                tokenCache={tokenCache}
                proxyUrl={clerkProxyUrl}
              >
                <QueryClientProvider client={queryClient}>
                  <ClerkApp />
                </QueryClientProvider>
              </ClerkProvider>
            ) : (
              <MissingClerkConfiguration />
            )}
          </ErrorBoundary>
        </SafeAreaProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  state: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
    backgroundColor: '#FAF9F6',
  },
  stateText: {
    color: '#111111',
    fontFamily: 'DMSans_500Medium',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  errorTitle: {
    color: '#111111',
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 22,
  },
});
