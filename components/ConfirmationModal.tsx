import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import StyledModal from "./StyledModal";
import StyledTextInput from "./StyledTextInput";
import StyledButton from "./StyledButton";
import { Colors } from "../constants/Colors";

interface ConfirmationModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  prompt: string;
  confirmText: string;
  isLoading?: boolean;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  visible,
  onClose,
  onConfirm,
  title,
  prompt,
  confirmText,
  isLoading = false,
}) => {
  const [inputText, setInputText] = useState("");

  // Reset the input text whenever the modal becomes visible
  useEffect(() => {
    if (visible) {
      setInputText("");
    }
  }, [visible]);

  const isButtonDisabled = inputText !== confirmText;

  return (
    <StyledModal visible={visible} onClose={onClose} title={title}>
      <Text style={styles.promptText}>{prompt}</Text>
      <StyledTextInput
        label={`Type "${confirmText}" to confirm`}
        value={inputText}
        onChangeText={setInputText}
        autoCapitalize="none"
      />
      <StyledButton
        title="Confirm"
        onPress={onConfirm}
        isLoading={isLoading}
        disabled={isButtonDisabled} // Button is disabled until text matches
        style={[
          styles.confirmButton,
          isButtonDisabled && styles.disabledButton, // Visual feedback for disabled state
        ]}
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
    backgroundColor: Colors.error, // Make the confirm button red for destructive actions
    marginTop: 10,
  },
  disabledButton: {
    backgroundColor: Colors.mediumGray,
  },
});

export default ConfirmationModal;
