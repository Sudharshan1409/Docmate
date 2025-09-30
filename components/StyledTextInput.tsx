import React, { useState } from "react";
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  TextInputProps,
  TouchableOpacity,
} from "react-native";
import { Colors } from "../constants/Colors";
import { FontAwesome5 } from "@expo/vector-icons";

// Add the new isPassword prop to the interface
interface StyledTextInputProps extends TextInputProps {
  label: string;
  error?: string;
  isPassword?: boolean;
}

const StyledTextInput = ({
  label,
  error,
  style,
  isPassword = false,
  ...props
}: StyledTextInputProps) => {
  // State to manage whether the password text is visible or hidden
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  // Function to toggle the password visibility state
  const togglePasswordVisibility = () => {
    setIsPasswordVisible(!isPasswordVisible);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      {/* The input and icon are now wrapped in a container for styling */}
      <View style={[styles.inputContainer, error ? styles.inputError : null]}>
        <TextInput
          style={styles.input}
          placeholderTextColor={Colors.mediumGray}
          // The `secureTextEntry` prop is now controlled by our state
          secureTextEntry={isPassword && !isPasswordVisible}
          {...props}
        />
        {/* If it's a password field, render the eye icon */}
        {isPassword && (
          <TouchableOpacity
            onPress={togglePasswordVisibility}
            style={styles.iconContainer}
          >
            <FontAwesome5
              name={isPasswordVisible ? "eye" : "eye-slash"} // Switch icon based on state
              size={18}
              color={Colors.textSecondary}
            />
          </TouchableOpacity>
        )}
      </View>
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
    width: "100%",
  },
  label: {
    marginBottom: 8,
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: "500",
  },
  // New container style for the input and icon
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.lightGray,
    borderRadius: 8,
  },
  input: {
    flex: 1, // Make the input take up the available space
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: Colors.text,
  },
  inputError: {
    borderColor: Colors.error,
  },
  // Style for the tappable icon area
  iconContainer: {
    paddingHorizontal: 12,
  },
  errorText: {
    marginTop: 4,
    fontSize: 12,
    color: Colors.error,
  },
});

export default StyledTextInput;
