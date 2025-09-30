import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Colors } from "../constants/Colors";
import { FontAwesome5 } from "@expo/vector-icons";
import { deleteCollection, renameCollection } from "../services/storageService";
import StyledModal from "../components/StyledModal";
import StyledTextInput from "../components/StyledTextInput";
import StyledButton from "../components/StyledButton";
import ConfirmationModal from "../components/ConfirmationModal"; // <-- 1. Import the new component

const CollectionDetailScreen = () => {
  const params = useLocalSearchParams<{ name: string; fullPath: string }>();
  const router = useRouter();

  const [isRenameModalVisible, setRenameModalVisible] = useState(false);
  const [isDeleteModalVisible, setDeleteModalVisible] = useState(false); // <-- 2. Add state for the new modal
  const [newName, setNewName] = useState(params.name || "");
  const [isProcessing, setIsProcessing] = useState(false);

  // --- 3. Update the handleDelete function ---
  const handleDelete = async () => {
    setIsProcessing(true);
    setDeleteModalVisible(false); // Close the confirmation modal

    try {
      await deleteCollection(params.fullPath);
      Alert.alert("Success", "Collection deleted.", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      console.error("Error deleting collection:", error);
      Alert.alert("Error", "Could not delete the collection.");
      setIsProcessing(false);
    }
  };

  const handleRename = () => {
    // This function remains the same
    if (!newName.trim()) {
      Alert.alert("Invalid Name", "New name cannot be empty.");
      return;
    }
    Alert.alert(
      "Rename Collection",
      `Are you sure you want to rename "${params.name}" to "${newName.trim()}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Rename",
          onPress: async () => {
            setIsProcessing(true);
            setRenameModalVisible(false);
            try {
              await renameCollection(params.fullPath, newName.trim());
              Alert.alert("Success", "Collection renamed.", [
                { text: "OK", onPress: () => router.back() },
              ]);
            } catch (error) {
              Alert.alert("Error", "Could not rename the collection.");
              setIsProcessing(false);
            }
          },
        },
      ],
    );
  };

  if (isProcessing && !isRenameModalVisible) {
    return (
      <View style={styles.processingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.processingText}>Processing...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.placeholderText}>
          Files and folders within the "{params.name}" collection will be
          displayed here.
        </Text>
      </View>

      <View style={styles.actionsContainer}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => setRenameModalVisible(true)}
        >
          <FontAwesome5 name="edit" size={20} color={Colors.primary} />
          <Text style={styles.actionButtonText}>Rename</Text>
        </TouchableOpacity>
        {/* --- 4. The delete button now just opens our new modal --- */}
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => setDeleteModalVisible(true)}
        >
          <FontAwesome5 name="trash" size={20} color={Colors.error} />
          <Text style={[styles.actionButtonText, styles.deleteText]}>
            Delete
          </Text>
        </TouchableOpacity>
      </View>

      <StyledModal
        visible={isRenameModalVisible}
        onClose={() => setRenameModalVisible(false)}
        title={`Rename "${params.name}"`}
      >
        <StyledTextInput
          label="New Collection Name"
          placeholder="Enter new name"
          value={newName}
          onChangeText={setNewName}
        />
        <StyledButton
          title="Rename"
          onPress={handleRename}
          style={{ marginTop: 10 }}
        />
      </StyledModal>

      {/* --- 5. Add the new ConfirmationModal to our render --- */}
      <ConfirmationModal
        visible={isDeleteModalVisible}
        onClose={() => setDeleteModalVisible(false)}
        onConfirm={handleDelete}
        title={`Delete "${params.name}"?`}
        prompt={`This will permanently delete the collection and all of its contents. This action cannot be undone.`}
        confirmText="DELETE"
        isLoading={isProcessing}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  placeholderText: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: "center",
  },
  actionsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 20, // Increased padding for better spacing
    paddingBottom: 30, // Extra padding for home bar
    borderTopWidth: 1,
    borderTopColor: Colors.lightGray,
    backgroundColor: Colors.white,
  },
  actionButton: {
    alignItems: "center",
    padding: 10,
  },
  actionButtonText: {
    marginTop: 6,
    fontSize: 14,
    color: Colors.primary,
    fontWeight: "500",
  },
  deleteText: {
    color: Colors.error,
  },
  processingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.background,
  },
  processingText: {
    marginTop: 10,
    fontSize: 16,
    color: Colors.text,
    fontWeight: "500",
  },
});

export default CollectionDetailScreen;
