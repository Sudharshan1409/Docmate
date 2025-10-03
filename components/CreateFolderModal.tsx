import React, { useState } from "react";
import StyledModal from "./StyledModal";
import StyledTextInput from "./StyledTextInput";
import StyledButton from "./StyledButton";

interface CreateFolderModalProps {
  isVisible: boolean;
  onClose: () => void;
  onCreate: (folderName: string) => void;
  isLoading: boolean;
}

const CreateFolderModal: React.FC<CreateFolderModalProps> = ({
  isVisible,
  onClose,
  onCreate,
  isLoading,
}) => {
  const [folderName, setFolderName] = useState("");

  const handleCreate = () => {
    if (folderName.trim()) {
      onCreate(folderName.trim());
      setFolderName(""); // Reset for next time
    }
  };

  return (
    <StyledModal
      visible={isVisible}
      onClose={onClose}
      title="Create New Folder"
    >
      <StyledTextInput
        label="Folder Name"
        value={folderName}
        onChangeText={setFolderName}
        placeholder="e.g., Invoices"
      />
      <StyledButton
        title="Create Folder"
        onPress={handleCreate}
        isLoading={isLoading}
        style={{ marginTop: 10 }}
      />
    </StyledModal>
  );
};

export default CreateFolderModal;
