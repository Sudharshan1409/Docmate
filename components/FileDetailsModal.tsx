import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ActivityIndicator, Alert } from "react-native";
import Modal from "react-native-modal";
import { Colors } from "../constants/Colors";
import { getMetadata, FullMetadata } from "firebase/storage";
import { ref } from "firebase/storage";
import { storage } from "../firebaseConfig";
import StyledTextInput from "./StyledTextInput";
import StyledButton from "./StyledButton";

const formatBytes = (bytes: number, decimals = 2) => {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
};

interface FileDetailsModalProps {
  isVisible: boolean;
  onClose: () => void;
  item: { name: string; fullPath: string } | null;
  onRename: (oldPath: string, newName: string) => Promise<void>;
}

const FileDetailsModal: React.FC<FileDetailsModalProps> = ({
  isVisible,
  onClose,
  item,
  onRename,
}) => {
  const [metadata, setMetadata] = useState<FullMetadata | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState(item?.name || "");

  useEffect(() => {
    if (item) {
      setNewName(item.name);
      const fetchMetadata = async () => {
        setIsLoading(true);
        try {
          const fileRef = ref(storage, item.fullPath);
          const meta = await getMetadata(fileRef);
          setMetadata(meta);
        } catch (error) {
          console.error("Failed to fetch metadata:", error);
          Alert.alert("Error", "Could not load file details.");
        } finally {
          setIsLoading(false);
        }
      };
      fetchMetadata();
    }
  }, [item]);

  const handleSaveRename = async () => {
    if (!item || !newName.trim() || newName.trim() === item.name) {
      onClose();
      return;
    }
    setIsRenaming(true);
    try {
      await onRename(item.fullPath, newName.trim());
      // The modal will be closed by the parent component on success
    } catch (error) {
      // Error is handled in the parent component
    } finally {
      setIsRenaming(false);
    }
  };

  const renderContent = () => {
    if (isLoading) {
      return <ActivityIndicator size="large" color={Colors.primary} />;
    }
    if (!metadata) {
      return <Text>No details available.</Text>;
    }
    return (
      <>
        <StyledTextInput
          label="File Name"
          value={newName}
          onChangeText={setNewName}
        />
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Size:</Text>
          <Text style={styles.detailValue}>{formatBytes(metadata.size)}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Type:</Text>
          <Text style={styles.detailValue}>{metadata.contentType}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Created:</Text>
          {/* --- THIS IS THE CHANGE --- */}
          <Text style={styles.detailValue}>
            {new Date(metadata.timeCreated).toLocaleString()}
          </Text>
          {/* ------------------------ */}
        </View>
        <StyledButton
          title="Save Changes"
          onPress={handleSaveRename}
          isLoading={isRenaming}
          style={{ marginTop: 20 }}
        />
      </>
    );
  };

  return (
    <Modal
      isVisible={isVisible}
      onBackdropPress={onClose}
      onSwipeComplete={onClose}
      swipeDirection="down"
      style={styles.modal}
    >
      <View style={styles.container}>
        <View style={styles.handle} />
        <Text style={styles.title}>Details</Text>
        {renderContent()}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modal: {
    justifyContent: "flex-end",
    margin: 0,
  },
  container: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 25,
    paddingBottom: 40,
  },
  handle: {
    width: 40,
    height: 5,
    borderRadius: 4,
    backgroundColor: Colors.lightGray,
    alignSelf: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    color: Colors.text,
    textAlign: "center",
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.lightGray,
  },
  detailLabel: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
  detailValue: {
    fontSize: 16,
    color: Colors.text,
    fontWeight: "500",
    flexShrink: 1, // Allow text to wrap if needed
    textAlign: "right",
  },
});

export default FileDetailsModal;
