import React, { useEffect, useState } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth } from "../firebaseConfig";
import { View, ActivityIndicator } from "react-native";
import { Colors } from "../constants/Colors";

export default function RootLayout() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === "(auth)";
    const inAppGroup = segments[0] === "(tabs)";

    // This condition handles redirecting logged-in users away from the login/signup pages.
    if (user && inAuthGroup) {
      router.replace("/(tabs)");
    }
    // This condition acts as a "guard" to protect the main app from logged-out users.
    else if (!user && inAppGroup) {
      router.replace("/(auth)/login");
    }

    // --- THIS IS THE FIX ---
    // The incorrect "else if" block that was here has been removed.
    // By removing it, the navigator will no longer force a redirect when the user
    // is on a valid, authenticated screen outside of the '(tabs)' group, like '/collection'.
  }, [user, segments, isLoading, router]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />

      <Stack.Screen
        name="collection"
        options={{
          headerShown: true,
          title: "Collection",
        }}
      />
    </Stack>
  );
}
