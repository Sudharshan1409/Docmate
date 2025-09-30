import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "../../constants/Colors";
import { FontAwesome5 } from "@expo/vector-icons";
import { auth, storage } from "../../firebaseConfig";
import { ref, listAll, uploadBytes } from "firebase/storage";
import { useFocusEffect, useRouter } from "expo-router";
import StyledModal from "../../components/StyledModal";
import StyledTextInput from "../../components/StyledTextInput";
import StyledButton from "../../components/StyledButton";
import ActionMenu from "../../components/ActionMenu";
import ConfirmationModal from "../../components/ConfirmationModal";
import {
  deleteCollection,
  renameCollection,
} from "../../services/storageService";

interface CollectionItem {
  name: string;
  fullPath: string;
}

const HomeScreen = () => {
  const [collections, setCollections] = useState<CollectionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateModalVisible, setCreateModalVisible] = useState(false);
  const [isRenameModalVisible, setRenameModalVisible] = useState(false);
  const [isDeleteModalVisible, setDeleteModalVisible] = useState(false);
  const [isMenuVisible, setMenuVisible] = useState(false);
  const [selectedCollection, setSelectedCollection] =
    useState<CollectionItem | null>(null);
  const [newName, setNewName] = useState("");
  const [newCollectionName, setNewCollectionName] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const router = useRouter();

  const fetchCollections = useCallback(() => {
    const fetchData = async () => {
      const user = auth.currentUser;
      if (!user) {
        setIsLoading(false);
        setCollections([]);
        return;
      }
      setIsLoading(true);
      try {
        const userStorageRef = ref(storage, `users/${user.uid}/`);
        const res = await listAll(userStorageRef);
        const fetchedCollections: CollectionItem[] = res.prefixes.map(
          (folderRef) => ({
            name: folderRef.name,
            fullPath: folderRef.fullPath,
          }),
        );
        setCollections(fetchedCollections);
      } catch (error) {
        console.error("Error fetching collections:", error);
        Alert.alert("Error", "Could not fetch your collections.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  useFocusEffect(fetchCollections);

  const handleCreateCollection = async () => {
    if (!newCollectionName.trim()) {
      Alert.alert("Invalid Name", "Collection name cannot be empty.");
      return;
    }
    setIsProcessing(true);
    setCreateModalVisible(false);
    const user = auth.currentUser;
    if (!user) {
      setIsProcessing(false);
      return;
    }

    const collectionRef = ref(
      storage,
      `users/${user.uid}/${newCollectionName.trim()}/.placeholder`,
    );

    try {
      await uploadBytes(collectionRef, new Blob([]));
      Alert.alert(
        "Success",
        `Collection "${newCollectionName.trim()}" created.`,
      );
      fetchCollections();
    } catch (error) {
      console.error("Error creating collection:", error);
      Alert.alert("Error", "Could not create the collection.");
    } finally {
      setIsProcessing(false);
      setNewCollectionName("");
    }
  };

  const openMenu = (collection: CollectionItem) => {
    setSelectedCollection(collection);
    setMenuVisible(true);
  };

  const handleDelete = async () => {
    if (!selectedCollection) return;

    setIsProcessing(true);
    setDeleteModalVisible(false);

    try {
      await deleteCollection(selectedCollection.fullPath);
      Alert.alert("Success", "Collection deleted.");
      fetchCollections();
    } catch (error) {
      console.error("Error deleting collection:", error);
      Alert.alert("Error", "Could not delete the collection.");
    } finally {
      setIsProcessing(false);
      setSelectedCollection(null);
    }
  };

  const handleRename = () => {
    if (!selectedCollection || !newName.trim()) {
      Alert.alert("Invalid Name", "New name cannot be empty.");
      return;
    }
    Alert.alert(
      "Rename Collection",
      `Are you sure you want to rename "${selectedCollection.name}" to "${newName.trim()}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Rename",
          onPress: async () => {
            setIsProcessing(true);
            setRenameModalVisible(false);
            try {
              await renameCollection(
                selectedCollection.fullPath,
                newName.trim(),
              );
              Alert.alert("Success", "Collection renamed.");
              fetchCollections();
            } catch (error) {
              console.error("Error renaming collection:", error);
              Alert.alert("Error", "Could not rename the collection.");
            } finally {
              setIsProcessing(false);
              setNewName("");
              setSelectedCollection(null);
            }
          },
        },
      ],
    );
  };

  const handleNavigateToCollection = (item: CollectionItem) => {
    router.push({
      pathname: "/collection",
      params: { name: item.name, fullPath: item.fullPath },
    });
  };

  const renderCollectionItem = ({ item }: { item: CollectionItem }) => (
    <TouchableOpacity
      style={styles.itemContainer}
      onPress={() => handleNavigateToCollection(item)}
    >
      <View style={styles.itemIconContainer}>
        <FontAwesome5 name="folder" solid size={24} color={Colors.primary} />
      </View>
      <View style={styles.itemInfoContainer}>
        <Text style={styles.itemName} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.itemSubtext}>0 items</Text>
      </View>
      <TouchableOpacity
        style={styles.menuButton}
        onPress={(e) => {
          e.stopPropagation();
          openMenu(item);
        }}
      >
        <FontAwesome5
          name="ellipsis-v"
          size={16}
          color={Colors.textSecondary}
        />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const ListEmptyOrLoadingComponent = () => {
    if (isLoading) {
      return (
        <ActivityIndicator
          size="large"
          color={Colors.primary}
          style={{ marginTop: 100 }}
        />
      );
    }
    return (
      <View style={styles.emptyContainer}>
        <FontAwesome5 name="archive" size={60} color={Colors.mediumGray} />
        <Text style={styles.emptyText}>No collections yet</Text>
        <Text style={styles.emptySubtitle}>
          Tap the '+' button to create your first collection.
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: Colors.white }}
      edges={["bottom", "left", "right"]}
    >
      <View style={styles.container}>
        <FlatList
          data={isLoading ? [] : collections}
          renderItem={renderCollectionItem}
          keyExtractor={(item) => item.fullPath}
          numColumns={1}
          contentContainerStyle={styles.listContainer}
          ListHeaderComponent={
            <Text style={styles.pageTitle}>My Collections</Text>
          }
          ListEmptyComponent={ListEmptyOrLoadingComponent}
        />

        {isProcessing && (
          <View style={styles.processingOverlay}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.processingText}>Processing...</Text>
          </View>
        )}

        <TouchableOpacity
          style={styles.fab}
          onPress={() => setCreateModalVisible(true)}
        >
          <FontAwesome5 name="plus" size={22} color={Colors.white} />
        </TouchableOpacity>

        {selectedCollection && (
          <ActionMenu
            visible={isMenuVisible}
            onClose={() => setMenuVisible(false)}
            actions={[
              {
                title: "Rename",
                icon: "edit",
                onPress: () => {
                  setRenameModalVisible(true);
                  setNewName(selectedCollection.name);
                },
              },
              {
                title: "Delete",
                icon: "trash",
                onPress: () => setDeleteModalVisible(true),
                isDestructive: true,
              },
            ]}
          />
        )}

        <StyledModal
          visible={isCreateModalVisible}
          onClose={() => setCreateModalVisible(false)}
          title="Create New Collection"
        >
          <StyledTextInput
            label="Collection Name"
            placeholder="e.g., Work Documents"
            value={newCollectionName}
            onChangeText={setNewCollectionName}
          />
          <StyledButton
            title="Create Collection"
            onPress={handleCreateCollection}
            style={{ marginTop: 10 }}
          />
        </StyledModal>

        {selectedCollection && (
          <StyledModal
            visible={isRenameModalVisible}
            onClose={() => setRenameModalVisible(false)}
            title={`Rename "${selectedCollection.name}"`}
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
        )}

        {selectedCollection && (
          <ConfirmationModal
            visible={isDeleteModalVisible}
            onClose={() => setDeleteModalVisible(false)}
            onConfirm={handleDelete}
            title={`Delete "${selectedCollection.name}"?`}
            prompt={`This will permanently delete the collection and all of its contents. This action cannot be undone.`}
            confirmText="DELETE"
            isLoading={isProcessing}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  pageTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: Colors.text,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
  },
  listContainer: {
    paddingHorizontal: 20,
  },
  itemContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    padding: 15,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 1,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 1 },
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
  itemInfoContainer: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: "500",
    color: Colors.text,
  },
  itemSubtext: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  menuButton: {
    padding: 10,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 100,
    paddingHorizontal: 20,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: "bold",
    color: Colors.textSecondary,
    marginTop: 20,
  },
  emptySubtitle: {
    fontSize: 16,
    color: Colors.mediumGray,
    marginTop: 8,
    textAlign: "center",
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

export default HomeScreen;
