import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { AuthProvider, useAuth } from "@/lib/auth";
import { colors, ToastProvider } from "@/components/ui";

// Erstatter JoinInWeb/app/layout.tsx + components/Header.tsx.
// Hele appen er ÉN stack. Skærme skubbes ovenpå hinanden (push) og poppes med tilbage-knappen.
// Stack.Protected styrer adgang: er man ikke logget ind, findes kun login/verify;
// admin-skærmene findes kun for admins. Logger man ud, fjerner Expo Router selv de beskyttede skærme.

SplashScreen.preventAutoHideAsync();

function RootStack() {
  const { session, isAdmin, ready } = useAuth();

  // Splash-skærmen bliver vist, indtil tokenet er læst fra SecureStore
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.violet,
        headerTitleStyle: { color: colors.ink, fontWeight: "700" },
        headerBackButtonDisplayMode: "minimal",
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      {/* Ikke logget ind */}
      <Stack.Protected guard={!session}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>

      {/* Logget ind */}
      <Stack.Protected guard={!!session}>
        <Stack.Screen name="index" options={{ title: "JoinIn" }} />
        <Stack.Screen name="events/[id]/index" options={{ title: "" }} />
        <Stack.Screen name="events/new" options={{ title: "Opret event", presentation: "modal" }} />
        <Stack.Screen name="events/[id]/edit" options={{ title: "Rediger event", presentation: "modal" }} />

        {/* Kun admins */}
        <Stack.Protected guard={isAdmin}>
          <Stack.Screen name="events/[id]/participants" options={{ title: "Deltagere", presentation: "modal" }} />
          <Stack.Screen name="admin/users" options={{ title: "Brugere" }} />
        </Stack.Protected>
      </Stack.Protected>

      {/* Deep link fra verifikationsmailen: joinin://verify?token=... */}
      <Stack.Screen name="verify" options={{ title: "Bekræft email", presentation: "modal" }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <ToastProvider>
        <StatusBar style="dark" />
        <RootStack />
      </ToastProvider>
    </AuthProvider>
  );
}
