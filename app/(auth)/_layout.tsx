import { Stack } from "expo-router";
import React from "react";

// This is the layout for the authentication screens.
// It sets up a Stack navigator and hides the default header for all screens within this group.
export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
