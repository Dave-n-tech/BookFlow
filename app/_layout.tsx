import React, { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as Font from 'expo-font';
import { initDB } from '../lib/db';
import { useLibraryStore } from '../store/library';
import { colors } from '../constants/theme';

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [isReady, setIsReady] = useState(false);
  const loadLibrary = useLibraryStore(state => state.loadLibrary);

  useEffect(() => {
    async function prepare() {
      try {
        // Initialize database
        await initDB();

        // Load initial library
        await loadLibrary();

        // Load fonts (graceful fallback if fonts not available)
        try {
          await Font.loadAsync({
            'Lora': require('../assets/fonts/Lora-Regular.ttf'),
            'Lora-Bold': require('../assets/fonts/Lora-Bold.ttf'),
            'DMSans': require('../assets/fonts/DMSans-Regular.ttf'),
            'DMSans-Bold': require('../assets/fonts/DMSans-Bold.ttf'),
          });
        } catch (fontError) {
          console.warn('Font loading error (using system fonts):', fontError);
          // Continue without custom fonts
        }
      } catch (e) {
        console.warn(e);
      } finally {
        setIsReady(true);
      }
    }

    prepare();
  }, []);

  useEffect(() => {
    if (isReady) {
      SplashScreen.hideAsync();
    }
  }, [isReady]);

  if (!isReady) {
    return null;
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.background,
        },
        headerTintColor: colors.ink,
        headerTitleStyle: {
          fontWeight: '600',
        },
        contentStyle: {
          backgroundColor: colors.background,
        },
      }}
    >
      <Stack.Screen
        name="(tabs)"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="reader/[id]"
        options={{
          presentation: 'fullScreenModal',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="book/[id]"
        options={{
          headerShown: true,
          title: 'Book Details',
        }}
      />
    </Stack>
  );
}
