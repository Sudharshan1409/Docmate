import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  FlatList,
  TouchableOpacity,
  Alert,
} from "react-native";
import Modal from "react-native-modal";
import { Colors } from "../constants/Colors";
import { FontAwesome5 } from "@expo/vector-icons";
import { ref, listAll, uploadBytes } from "firebase/storage";
import { storage, auth } from "../firebaseConfig";
import StyledButton from "./StyledButton";
import CreateFolderModal from "./CreateFolderModal"; // <-- NEW IMPORT

interface FolderItem {
  name: string;
  fullPath: string;
}

interface FolderPickerModalProps {
  isVisible: boolean;
  onClose: () => void;
  onSelect: (destinationPath: string) => void;
  itemsToMove: { fullPath: string }[];
  title: string;
  confirmButtonTitle: string;
}

const FolderPickerModal: React.FC<FolderPickerModalProps> = ({
  isVisible,
  onClose,
  onSelect,
  itemsToMove,
  title,
  confirmButtonTitle,
}) => {
  const [currentPath, setCurrentPath] = useState("");
  const [pathStack, setPathStack] = useState<string[]>([]);
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  // --- NEW STATE ---
  const [isCreateFolderVisible, setCreateFolderVisible] = useState(false);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  // -----------------

  const initializePath = useCallback(() => {
    const user = auth.currentUser;
    if (user) {
      const rootPath = `users/${user.uid}`;
      setCurrentPath(rootPath);
      setPathStack([rootPath]);
    }
  }, []);

  const fetchFolders = useCallback(async () => {
    if (!currentPath) return;
    setIsLoading(true);
    try {
      const currentRef = ref(storage, currentPath);
      const res = await listAll(currentRef);
      const sourcePaths = itemsToMove.map((item) => item.fullPath);
      const fetchedFolders = res.prefixes
        .filter((prefix) => !sourcePaths.includes(prefix.fullPath))
        .map((prefix) => ({
          name: prefix.name,
          fullPath: prefix.fullPath,
        }));
      setFolders(fetchedFolders);
    } catch (error) {
      console.error("Failed to fetch folders:", error);
    } finally {
      setIsLoading(false);
    }
  }, [currentPath, itemsToMove]);

  useEffect(() => {
    if (isVisible) {
      initializePath();
    }
  }, [isVisible, initializePath]);

  useEffect(() => {
    fetchFolders();
  }, [fetchFolders]);

  const handleNavigate = (folder: FolderItem) => {
    setPathStack([...pathStack, folder.fullPath]);
    setCurrentPath(folder.fullPath);
  };

  const handleGoBack = () => {
    if (pathStack.length > 1) {
      const newStack = [...pathStack];
      newStack.pop();
      setPathStack(newStack);
      setCurrentPath(newStack[newStack.length - 1]);
    }
  };

  // --- NEW FUNCTION ---
  const handleCreateFolder = async (folderName: string) => {
    setIsCreatingFolder(true);
    const newFolderPath = `${currentPath}/${folderName}/.placeholder`;
    const folderRef = ref(storage, newFolderPath);
    try {
      await uploadBytes(folderRef, new Blob([]));
      setCreateFolderVisible(false);
      fetchFolders(); // Refresh the list to show the new folder
    } catch (error) {
      Alert.alert("Error", "Could not create folder.");
    } finally {
      setIsCreatingFolder(false);
    }
  };
  // --------------------

  const currentFolderName =
    pathStack.length === 1 ? "My Collections" : currentPath.split("/").pop();

  return (
    <Modal
      isVisible={isVisible}
      onBackdropPress={onClose}
      style={styles.modal}
      avoidKeyboard
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={handleGoBack}
            disabled={pathStack.length <= 1}
            style={styles.headerButton}
          >
            <FontAwesome5
              name="arrow-left"
              size={20}
              color={pathStack.length > 1 ? Colors.primary : Colors.mediumGray}
            />
          </TouchableOpacity>
          <Text style={styles.title} numberOfLines={1}>
            {title}: {currentFolderName}
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.headerButton}>
            <FontAwesome5 name="times" size={22} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <ActivityIndicator
            size="large"
            color={Colors.primary}
            style={{ flex: 1 }}
          />
        ) : (
          <FlatList
            data={folders}
            keyExtractor={(item) => item.fullPath}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.folderItem}
                onPress={() => handleNavigate(item)}
              >
                <FontAwesome5
                  name="folder"
                  solid
                  size={24}
                  color={Colors.primary}
                />
                <Text style={styles.folderName}>{item.name}</Text>
              </TouchableOpacity>
            )}
            // --- MODIFIED ListEmptyComponent ---
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No sub-folders here.</Text>
                <StyledButton
                  title="Create New Folder"
                  onPress={() => setCreateFolderVisible(true)}
                  style={{ marginTop: 20, width: "80%" }}
                />
              </View>
            }
            // ---------------------------------
          />
        )}

        <StyledButton
          title={confirmButtonTitle}
          onPress={() => onSelect(currentPath)}
          style={{ marginTop: 15 }}
        />
      </View>

      {/* --- ADD THE NEW MODAL HERE --- */}
      <CreateFolderModal
        isVisible={isCreateFolderVisible}
        onClose={() => setCreateFolderVisible(false)}
        onCreate={handleCreateFolder}
        isLoading={isCreatingFolder}
      />
      {/* ------------------------------ */}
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
    height: "75%",
    padding: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  headerButton: {
    padding: 5,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    color: Colors.text,
    textAlign: "center",
    flex: 1,
    marginHorizontal: 10,
  },
  folderItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: Colors.lightGray,
  },
  folderName: {
    marginLeft: 15,
    fontSize: 16,
    color: Colors.text,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 50,
  },
  emptyText: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
});

export default FolderPickerModal;
