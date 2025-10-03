import React, { useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import StyledModal from "./StyledModal";
import StyledTextInput from "./StyledTextInput";
import StyledButton from "./StyledButton";
import { Colors } from "../constants/Colors";

interface PasswordConfirmationModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (password: string) => void;
  isLoading?: boolean;
}

const PasswordConfirmationModal: React.FC<PasswordConfirmationModalProps> = ({
  visible,
  onClose,
  onConfirm,
  isLoading = false,
}) => {
  const [password, setPassword] = useState("");

  const handleConfirm = () => {
    onConfirm(password);
    setPassword(""); // Clear password after submission
  };

  return (
    <StyledModal
      visible={visible}
      onClose={onClose}
      title="Confirm Your Identity"
    >
      <Text style={styles.promptText}>
        For your security, please enter your password to continue.
      </Text>
      <StyledTextInput
        label="Password"
        value={password}
        onChangeText={setPassword}
        isPassword={true}
        placeholder="Enter your current password"
      />
      <StyledButton
        title="Confirm"
        onPress={handleConfirm}
        isLoading={isLoading}
        disabled={password === ""}
        style={[styles.confirmButton, password === "" && styles.disabledButton]}
      />
    </StyledModal>
  );
};

const styles = StyleSheet.create({
  promptText: {
    fontSize: 16,
    color: Colors.textSecondary,
    marginBottom: 20,
    textAlign: "center",
  },
  confirmButton: {
    marginTop: 10,
  },
  disabledButton: {
    backgroundColor: Colors.mediumGray,
  },
});

export default PasswordConfirmationModal;
