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

  // Create stable boolean flags from the user state.
  const isAuthenticated = !!user;
  const isVerified = user?.emailVerified ?? false;

  useEffect(() => {
    if (isLoading) {
      return; // Do nothing until the initial auth check is complete.
    }

    const inAuthGroup = segments[0] === "(auth)";

    if (isAuthenticated) {
      // User is logged in.
      if (isVerified) {
        // User is verified. They should NOT be in the auth group.
        // If they are, redirect them to the main app's root.
        if (inAuthGroup) {
          router.replace("/");
        }
      } else {
        // User is not verified. They MUST be on the verify screen.
        // If they are not, redirect them there.
        const inVerifyScreen = segments.includes("verify");
        if (!inVerifyScreen) {
          router.replace("/verify");
        }
      }
    } else {
      // User is not logged in. They MUST be in the auth group.
      // If they are not, redirect them to login.
      if (!inAuthGroup) {
        router.replace("/login");
      }
    }
    // This effect now depends only on stable, meaningful state changes.
  }, [isAuthenticated, isVerified, segments, isLoading, router]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <Stack>
      <Stack.Screen name="(drawer)" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
    </Stack>
  );
}
