import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  FlatList,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useLocalSearchParams,
  useFocusEffect,
  Stack,
  useRouter,
} from "expo-router";
import { Colors } from "../constants/Colors";
import { FontAwesome5 } from "@expo/vector-icons";
import { storage, auth } from "../firebaseConfig";
import { ref, listAll, uploadBytes, getDownloadURL } from "firebase/storage";
import * as DocumentPicker from "expo-document-picker";
import ActionMenu from "../components/ActionMenu";
import StyledModal from "../components/StyledModal";
import StyledTextInput from "../components/StyledTextInput";
import StyledButton from "../components/StyledButton";

// Define types for our storage items
interface FileItem {
  type: "file";
  name: string;
  fullPath: string;
}
interface FolderItem {
  type: "folder";
  name: string;
  fullPath: string;
}
type StorageItem = FileItem | FolderItem;

const CollectionDetailScreen = () => {
  const params = useLocalSearchParams<{ name: string; fullPath: string }>();
  const router = useRouter();

  const [items, setItems] = useState<StorageItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);

  const [isActionMenuVisible, setActionMenuVisible] = useState(false);
  const [isCreateFolderModalVisible, setCreateFolderModalVisible] =
    useState(false);
  const [newFolderName, setNewFolderName] = useState("");

  const fetchItems = useCallback(() => {
    const fetchData = async () => {
      if (!params.fullPath) return;
      setIsLoading(true);
      try {
        const collectionRef = ref(storage, params.fullPath);
        const res = await listAll(collectionRef);

        const folders: FolderItem[] = res.prefixes.map((folderRef) => ({
          type: "folder",
          name: folderRef.name,
          fullPath: folderRef.fullPath,
        }));

        // --- THIS IS THE FIX ---
        // We add a .filter() step to explicitly remove the .placeholder file from the list.
        const files: FileItem[] = res.items
          .filter((itemRef) => itemRef.name !== ".placeholder")
          .map((itemRef) => ({
            type: "file",
            name: itemRef.name,
            fullPath: itemRef.fullPath,
          }));

        setItems([...folders, ...files]);
      } catch (error) {
        console.error("Error fetching items:", error);
        Alert.alert("Error", "Could not load collection contents.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [params.fullPath]);

  useFocusEffect(fetchItems);

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) {
      Alert.alert("Invalid Name", "Folder name cannot be empty.");
      return;
    }
    setIsProcessing(true);
    setCreateFolderModalVisible(false);

    const folderRef = ref(
      storage,
      `${params.fullPath}/${newFolderName.trim()}/.placeholder`,
    );

    try {
      await uploadBytes(folderRef, new Blob([]));
      Alert.alert("Success", `Folder "${newFolderName.trim()}" created.`);
      fetchItems();
    } catch (error) {
      Alert.alert("Error", "Could not create folder.");
    } finally {
      setIsProcessing(false);
      setNewFolderName("");
    }
  };

  const handleUploadFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({});
      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      // Prevent uploading another placeholder file
      if (asset.name === ".placeholder") {
        Alert.alert("Invalid Name", "This filename is reserved.");
        return;
      }

      setIsProcessing(true);

      const response = await fetch(asset.uri);
      const blob = await response.blob();

      const fileRef = ref(storage, `${params.fullPath}/${asset.name}`);
      await uploadBytes(fileRef, blob);

      Alert.alert("Success", "File uploaded successfully.");
      fetchItems();
    } catch (error) {
      console.error("Error uploading file:", error);
      Alert.alert(
        "Upload Failed",
        "An error occurred while uploading the file.",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const renderItem = ({ item }: { item: StorageItem }) => (
    <TouchableOpacity style={styles.itemContainer}>
      <View style={styles.itemIconContainer}>
        <FontAwesome5
          name={item.type === "folder" ? "folder" : "file-alt"}
          solid
          size={24}
          color={Colors.primary}
        />
      </View>
      <View style={styles.itemInfoContainer}>
        <Text style={styles.itemName} numberOfLines={1}>
          {item.name}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={["bottom", "left", "right"]}>
      <Stack.Screen options={{ title: params.name }} />

      <View style={styles.content}>
        {isLoading ? (
          <ActivityIndicator size="large" color={Colors.primary} />
        ) : (
          <FlatList
            data={items}
            renderItem={renderItem}
            keyExtractor={(item) => item.fullPath}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <FontAwesome5
                  name="folder-open"
                  size={60}
                  color={Colors.mediumGray}
                />
                <Text style={styles.emptyText}>This collection is empty</Text>
              </View>
            }
          />
        )}
      </View>

      {isProcessing && (
        <View style={styles.processingOverlay}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.processingText}>Processing...</Text>
        </View>
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => setActionMenuVisible(true)}
      >
        <FontAwesome5 name="plus" size={22} color={Colors.white} />
      </TouchableOpacity>

      <ActionMenu
        visible={isActionMenuVisible}
        onClose={() => setActionMenuVisible(false)}
        actions={[
          {
            title: "Upload File",
            icon: "file-upload",
            onPress: handleUploadFile,
          },
          {
            title: "Create Folder",
            icon: "folder-plus",
            onPress: () => setCreateFolderModalVisible(true),
          },
        ]}
      />

      <StyledModal
        visible={isCreateFolderModalVisible}
        onClose={() => setCreateFolderModalVisible(false)}
        title="Create New Folder"
      >
        <StyledTextInput
          label="Folder Name"
          value={newFolderName}
          onChangeText={setNewFolderName}
        />
        <StyledButton
          title="Create Folder"
          onPress={handleCreateFolder}
          style={{ marginTop: 10 }}
        />
      </StyledModal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { flex: 1 },
  itemContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: Colors.lightGray,
  },
  itemIconContainer: {
    width: 45,
    height: 45,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.lightPrimary,
    borderRadius: 10,
    marginRight: 15,
  },
  itemInfoContainer: { flex: 1 },
  itemName: { fontSize: 16, color: Colors.text },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 100,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: "bold",
    color: Colors.textSecondary,
    marginTop: 20,
  },
  fab: {
    position: "absolute",
    right: 24,
    bottom: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    elevation: 6,
  },
  processingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255, 255, 255, 0.7)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  processingText: {
    marginTop: 10,
    fontSize: 16,
    color: Colors.text,
    fontWeight: "500",
  },
});

export default CollectionDetailScreen;
