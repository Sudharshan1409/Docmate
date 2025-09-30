import React from "react";
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  View,
  Platform,
  ViewStyle,
  StyleProp,
} from "react-native";
import { Colors } from "../constants/Colors";

interface StyledButtonProps {
  title: string;
  onPress: () => void;
  isLoading?: boolean;
  style?: StyleProp<ViewStyle>;
}

const StyledButton: React.FC<StyledButtonProps> = ({
  title,
  onPress,
  isLoading = false,
  style,
}) => {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isLoading}
      style={[
        styles.button,
        isLoading && styles.buttonDisabled,
        style,
        // --- THIS IS THE FIX for shadow warning ---
        // By applying shadows with Platform.select directly on the style prop,
        // we avoid the deprecated props. This is the most compliant way.
        Platform.select({
          ios: styles.shadowIos,
          android: styles.shadowAndroid,
          web: styles.shadowWeb,
        }),
        isLoading && styles.disabledShadow, // Remove shadow when disabled
      ]}
      activeOpacity={0.8}
    >
      {isLoading ? (
        <ActivityIndicator color={Colors.white} />
      ) : (
        <Text style={styles.buttonText}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: Colors.primary,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  // --- THIS IS THE FIX for pointerEvents warning ---
  // The `disabled` prop on TouchableOpacity correctly handles pointer events.
  // We simply provide a visual style change.
  buttonDisabled: {
    backgroundColor: Colors.mediumGray,
  },
  buttonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: "bold",
  },
  // Shadow styles separated for clarity
  shadowIos: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  shadowAndroid: {
    elevation: 2,
  },
  shadowWeb: {
    boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
  },
  // Style to remove shadow when the button is disabled
  disabledShadow: {
    ...Platform.select({
      ios: {
        shadowOpacity: 0,
      },
      android: {
        elevation: 0,
      },
      web: {
        boxShadow: "none",
      },
    }),
  },
});

export default StyledButton;
