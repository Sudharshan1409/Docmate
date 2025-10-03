import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, Alert, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { auth } from "../../firebaseConfig";
import { sendEmailVerification, signOut } from "firebase/auth";
import { Colors } from "../../constants/Colors";
import { FontAwesome5 } from "@expo/vector-icons";
import StyledButton from "../../components/StyledButton";

const VerifyEmailScreen = () => {
  const router = useRouter();
  const [isSending, setIsSending] = useState(false);
  const user = auth.currentUser;

  useEffect(() => {
    const interval = setInterval(async () => {
      if (auth.currentUser) {
        await auth.currentUser.reload();
        if (auth.currentUser.emailVerified) {
          clearInterval(interval);
          router.replace("/(drawer)/home");
        }
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [router]);

  const handleResendVerification = async () => {
    if (!user) return;
    setIsSending(true);
    try {
      await sendEmailVerification(user);
      Alert.alert(
        "Email Sent",
        "A new verification email has been sent to your address.",
      );
    } catch (error: any) {
      // --- THIS IS THE FIX ---
      // Check for the specific "too many requests" error from Firebase
      if (error.code === "auth/too-many-requests") {
        Alert.alert(
          "Too Many Attempts",
          "You have requested a verification email too many times. Please wait a few moments before trying again.",
        );
      } else {
        // Fallback for any other potential errors
        Alert.alert(
          "Error",
          "An unexpected error occurred. Could not send verification email.",
        );
      }
      // -----------------------
    } finally {
      setIsSending(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    router.replace("/(auth)/login");
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <FontAwesome5
          name="envelope-open-text"
          size={60}
          color={Colors.primary}
        />
        <Text style={styles.title}>Verify Your Email</Text>
        <Text style={styles.subtitle}>
          We've sent a verification link to{" "}
          <Text style={styles.emailText}>{user?.email}</Text>. Please click the
          link in the email to continue.
        </Text>

        <Text style={styles.spamNote}>
          If you don't see the email, please check your spam or junk folder.
        </Text>

        <StyledButton
          title="Resend Verification Email"
          onPress={handleResendVerification}
          isLoading={isSending}
          style={{ marginTop: 30 }}
        />

        <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: Colors.text,
    marginTop: 30,
    marginBottom: 10,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 24,
  },
  emailText: {
    fontWeight: "bold",
    color: Colors.primary,
  },
  spamNote: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "center",
    marginTop: 20,
    fontStyle: "italic",
  },
  signOutButton: {
    marginTop: 20,
  },
  signOutText: {
    fontSize: 16,
    color: Colors.textSecondary,
    textDecorationLine: "underline",
  },
});

export default VerifyEmailScreen;
