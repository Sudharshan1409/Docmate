import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Alert,
  Keyboard,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import {
  createUserWithEmailAndPassword,
  updateProfile,
  sendEmailVerification,
} from "firebase/auth";
import { auth } from "../../firebaseConfig";
import StyledTextInput from "../../components/StyledTextInput";
import StyledButton from "../../components/StyledButton";
import { Colors } from "../../constants/Colors";
import { FontAwesome5 } from "@expo/vector-icons";

const useBlurOnLeave = () => {
  useFocusEffect(
    React.useCallback(() => {
      return () => {
        if (
          typeof document !== "undefined" &&
          document.activeElement instanceof HTMLElement
        ) {
          document.activeElement.blur();
        }
      };
    }, []),
  );
};

const SignUpScreen = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  useBlurOnLeave();

  const validate = () => {
    setErrors({});
    const newErrors: {
      name?: string;
      email?: string;
      password?: string;
      confirmPassword?: string;
    } = {};

    if (!name.trim()) {
      newErrors.name = "Full name is required.";
    }
    if (!email.trim()) {
      newErrors.email = "Email is required.";
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = "Email address is invalid.";
    }
    if (!password) {
      newErrors.password = "Password is required.";
    } else if (password.length < 8) {
      newErrors.password = "Password must be at least 8 characters long.";
    }
    if (password !== confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match.";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignUp = async () => {
    if (!validate()) {
      return;
    }
    Keyboard.dismiss();
    setIsLoading(true);

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password,
      );
      if (userCredential.user) {
        await updateProfile(userCredential.user, {
          displayName: name.trim(),
        });
        // Send the verification email
        await sendEmailVerification(userCredential.user);
        // Redirect to the new verify screen instead of home
        router.replace("/(auth)/verify");
      }
    } catch (error: any) {
      if (error.code === "auth/email-already-in-use") {
        Alert.alert("Sign Up Failed", "This email address is already in use.");
      } else {
        Alert.alert(
          "Sign Up Failed",
          "An unexpected error occurred. Please try again.",
        );
      }
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.contentContainer}
      >
        <View style={styles.header}>
          <FontAwesome5 name="file-alt" size={40} color={Colors.primary} />
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>
            Start managing your documents today
          </Text>
        </View>
        <View style={styles.form} accessibilityRole="form">
          <StyledTextInput
            label="Full Name"
            placeholder="Enter your full name"
            value={name}
            onChangeText={setName}
            error={errors.name}
          />
          <StyledTextInput
            label="Email"
            placeholder="Enter your email"
            value={email}
            onChangeText={(text) => setEmail(text.trim())}
            error={errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <StyledTextInput
            label="Password"
            placeholder="Enter a secure password"
            value={password}
            onChangeText={setPassword}
            error={errors.password}
            isPassword={true}
          />
          <StyledTextInput
            label="Confirm Password"
            placeholder="Confirm your password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            error={errors.confirmPassword}
            isPassword={true}
          />
        </View>
        <View style={styles.footer}>
          <StyledButton
            title="Sign Up"
            onPress={handleSignUp}
            isLoading={isLoading}
          />
          <TouchableOpacity
            style={styles.signInButton}
            onPress={() => router.back()}
          >
            <Text style={styles.signInText}>
              Already have an account?{" "}
              <Text style={styles.signInLink}>Sign In</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  contentContainer: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  header: { alignItems: "center", marginBottom: 40 },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: Colors.text,
    marginTop: 16,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    marginTop: 8,
    textAlign: "center",
  },
  form: { marginBottom: 20 },
  footer: { alignItems: "center" },
  signInButton: { marginTop: 20 },
  signInText: { color: Colors.textSecondary, fontSize: 14 },
  signInLink: { color: Colors.primary, fontWeight: "bold" },
});

export default SignUpScreen;
