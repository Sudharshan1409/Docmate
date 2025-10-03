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
import { signInWithEmailAndPassword } from "firebase/auth";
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

const LoginScreen = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {},
  );
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  useBlurOnLeave();

  const validate = () => {
    setErrors({});
    const newErrors: { email?: string; password?: string } = {};

    if (!email) {
      newErrors.email = "Email address is required.";
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = "Email address is invalid.";
    }

    if (!password) {
      newErrors.password = "Password is required.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // --- THIS IS THE UPDATED FUNCTION ---
  const handleLogin = async () => {
    if (!validate()) {
      return;
    }
    Keyboard.dismiss();
    setIsLoading(true);

    try {
      // This function's only job is to sign the user in.
      // The root layout (_layout.tsx) will automatically handle all redirects.
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error: any) {
      Alert.alert(
        "Login Failed",
        "The email or password you entered is incorrect. Please try again.",
      );
      // Only set loading to false on an error. On success, this screen
      // will unmount, so we don't need to update its state.
      setIsLoading(false);
    }
  };
  // ------------------------------------

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.contentContainer}
      >
        <View style={styles.header}>
          <FontAwesome5 name="file-alt" size={40} color={Colors.primary} />
          <Text style={styles.title}>Docmate</Text>
          <Text style={styles.subtitle}>Your Documents, Simplified</Text>
        </View>

        <View style={styles.form} accessibilityRole="form">
          <StyledTextInput
            label="Email"
            placeholder="Enter your email"
            value={email}
            onChangeText={(text) => setEmail(text.trim())}
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email}
          />
          <StyledTextInput
            label="Password"
            placeholder="Enter your password"
            value={password}
            onChangeText={setPassword}
            error={errors.password}
            isPassword={true}
          />
        </View>

        <View style={styles.footer}>
          <StyledButton
            title="Login"
            onPress={handleLogin}
            isLoading={isLoading}
          />

          <TouchableOpacity
            style={styles.signUpButton}
            onPress={() => router.push("/signup")}
          >
            <Text style={styles.signUpText}>
              Don't have an an account?{" "}
              <Text style={styles.signUpLink}>Sign Up</Text>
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
  subtitle: { fontSize: 16, color: Colors.textSecondary, marginTop: 8 },
  form: { marginBottom: 20 },
  footer: { alignItems: "center" },
  signUpButton: { marginTop: 20 },
  signUpText: { color: Colors.textSecondary, fontSize: 14 },
  signUpLink: { color: Colors.primary, fontWeight: "bold" },
});

export default LoginScreen;
