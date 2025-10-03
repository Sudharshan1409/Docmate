import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import StyledModal from "./StyledModal";
import StyledTextInput from "./StyledTextInput";
import StyledButton from "./StyledButton";
import { Colors } from "../constants/Colors";

interface DestructiveConfirmationModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  prompt: string;
  confirmText: string;
  confirmButtonTitle: string; // <-- NEW PROP
  isLoading?: boolean;
}

const DestructiveConfirmationModal: React.FC<
  DestructiveConfirmationModalProps
> = ({
  visible,
  onClose,
  onConfirm,
  title,
  prompt,
  confirmText,
  confirmButtonTitle, // <-- NEW PROP
  isLoading = false,
}) => {
  const [inputText, setInputText] = useState("");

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
        label={`To confirm, type "${confirmText}" in the box below`}
        value={inputText}
        onChangeText={setInputText}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {/* --- THIS IS THE CHANGE --- */}
      <StyledButton
        title={confirmButtonTitle}
        onPress={onConfirm}
        isLoading={isLoading}
        disabled={isButtonDisabled}
        style={[
          styles.confirmButton,
          isButtonDisabled && styles.disabledButton,
        ]}
      />
      {/* ------------------------ */}
    </StyledModal>
  );
};

const styles = StyleSheet.create({
  promptText: {
    fontSize: 16,
    color: Colors.textSecondary,
    marginBottom: 20,
    lineHeight: 24,
    textAlign: "center",
  },
  confirmButton: {
    backgroundColor: Colors.error,
    marginTop: 10,
  },
  disabledButton: {
    backgroundColor: Colors.mediumGray,
  },
});

export default DestructiveConfirmationModal;
