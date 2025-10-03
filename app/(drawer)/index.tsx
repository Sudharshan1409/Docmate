import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  Alert,
  ScrollView,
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
import {
  getUserData,
  clearRecents,
  toggleFavorite,
  updateUserDataPaths,
  deleteUserDataPaths,
} from "../../services/userDataService";
import {
  renameCollection,
  deleteCollection,
} from "../../services/storageService";
import Thumbnail from "../../components/Thumbnail";
import ActionMenu from "../../components/ActionMenu";
import ConfirmationModal from "../../components/ConfirmationModal";

interface CollectionItem {
  name: string;
  fullPath: string;
  itemCount: number;
}

const Separator = () => <View style={styles.separator} />;

const HomeScreen = () => {
  const [collections, setCollections] = useState<CollectionItem[]>([]);
  const [recents, setRecents] = useState<any[]>([]);
  const [favorites, setFavorites] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCreateModalVisible, setCreateModalVisible] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState("");
  const router = useRouter();

  const [isActionMenuVisible, setActionMenuVisible] = useState(false);
  const [selectedCollection, setSelectedCollection] =
    useState<CollectionItem | null>(null);
  const [isRenameModalVisible, setRenameModalVisible] = useState(false);
  const [isDeleteModalVisible, setDeleteModalVisible] = useState(false);

  const fetchAllData = useCallback(async () => {
    setIsLoading(true);
    const user = auth.currentUser;
    if (!user) {
      setIsLoading(false);
      return;
    }
    try {
      const [collectionsData, userData] = await Promise.all([
        listAll(ref(storage, `users/${user.uid}/`)),
        getUserData(),
      ]);
      const collectionsWithCounts = await Promise.all(
        collectionsData.prefixes.map(async (folderRef) => {
          const contents = await listAll(folderRef);
          const fileCount = contents.items.filter(
            (item) => item.name !== ".placeholder",
          ).length;
          return {
            name: folderRef.name,
            fullPath: folderRef.fullPath,
            itemCount: fileCount + contents.prefixes.length,
          };
        }),
      );
      setCollections(collectionsWithCounts);
      if (userData) {
        setRecents(
          (userData.recents || [])
            .sort(
              (a: any, b: any) =>
                (b.viewedAt?.seconds || 0) - (a.viewedAt?.seconds || 0),
            )
            .slice(0, 10),
        );
        setFavorites((userData.favorites || []).slice(0, 10));
      }
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      Alert.alert("Error", "Could not load your dashboard.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchAllData();
    }, [fetchAllData]),
  );

  const handleNavigate = (item: {
    name: string;
    fullPath: string;
    type?: string;
  }) => {
    if (item.type === "folder" || !item.type) {
      router.push({
        pathname: "/collection",
        params: { name: item.name, fullPath: item.fullPath },
      });
    } else {
      router.push({
        pathname: "/file-preview",
        params: { name: item.name, fullPath: item.fullPath },
      });
    }
  };

  const handleCreateCollection = async () => {
    if (!newCollectionName.trim()) {
      Alert.alert("Invalid Name", "Collection name cannot be empty.");
      return;
    }
    setCreateModalVisible(false);
    const user = auth.currentUser;
    if (!user) return;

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
      await fetchAllData();
    } catch (error) {
      console.error("Error creating collection:", error);
      Alert.alert("Error", "Could not create the collection.");
    } finally {
      setNewCollectionName("");
    }
  };

  const handleRenameCollection = async () => {
    if (!selectedCollection || !newCollectionName.trim()) return;
    setIsProcessing(true);
    setRenameModalVisible(false);
    try {
      const pathChanges = await renameCollection(
        selectedCollection.fullPath,
        newCollectionName.trim(),
      );
      await updateUserDataPaths(pathChanges);
      Alert.alert("Success", "Collection renamed successfully.");
      await fetchAllData();
    } catch (error) {
      Alert.alert("Error", "Could not rename the collection.");
    } finally {
      setIsProcessing(false);
      setNewCollectionName("");
      setSelectedCollection(null);
    }
  };

  const handleDeleteCollection = async () => {
    if (!selectedCollection) return;
    setIsProcessing(true);
    setDeleteModalVisible(false);
    try {
      await deleteCollection(selectedCollection.fullPath);
      await deleteUserDataPaths([selectedCollection.fullPath]);
      Alert.alert("Success", "Collection deleted successfully.");
      await fetchAllData();
    } catch (error) {
      Alert.alert("Error", "Could not delete the collection.");
    } finally {
      setIsProcessing(false);
      setSelectedCollection(null);
    }
  };

  const handleClearRecents = () => {
    Alert.alert(
      "Clear Recents",
      "Are you sure you want to clear all your recently viewed items?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: async () => {
            try {
              await clearRecents();
              setRecents([]);
            } catch (error) {
              Alert.alert("Error", "Could not clear recents at this time.");
            }
          },
        },
      ],
    );
  };

  const handleToggleFavorite = async (item: any) => {
    try {
      await toggleFavorite(item);
      await fetchAllData();
    } catch (error) {
      Alert.alert("Error", "Could not update favorites.");
    }
  };

  const renderRecentItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.recentItemContainer}
      onPress={() => handleNavigate(item)}
    >
      <View style={styles.recentItemThumbnail}>
        <Thumbnail name={item.name} fullPath={item.fullPath} iconSize={22} />
      </View>
      <Text style={styles.recentItemName} numberOfLines={2}>
        {item.name}
      </Text>
    </TouchableOpacity>
  );

  const renderFavoriteItem = ({ item }: { item: any }) => (
    <View style={styles.favoriteItemContainer}>
      <TouchableOpacity onPress={() => handleNavigate(item)}>
        <View style={styles.favoriteItemThumbnail}>
          <Thumbnail name={item.name} fullPath={item.fullPath} iconSize={30} />
        </View>
        <Text style={styles.favoriteItemName} numberOfLines={1}>
          {item.name}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.favoriteItemStarButton}
        onPress={(e) => {
          e.stopPropagation();
          handleToggleFavorite(item);
        }}
      >
        <FontAwesome5 name="star" solid size={16} color="#FDB813" />
      </TouchableOpacity>
    </View>
  );

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScrollView>
        {recents.length > 0 && (
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recents</Text>
              <TouchableOpacity onPress={handleClearRecents}>
                <Text style={styles.clearButtonText}>Clear all</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={recents}
              renderItem={renderRecentItem}
              keyExtractor={(item) => item.fullPath}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingLeft: 20, paddingRight: 10 }}
            />
          </View>
        )}

        {recents.length > 0 && favorites.length > 0 && <Separator />}

        {favorites.length > 0 && (
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Favorites</Text>
            </View>
            <FlatList
              data={favorites}
              renderItem={renderFavoriteItem}
              keyExtractor={(item) => item.fullPath}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingLeft: 20, paddingRight: 10 }}
            />
          </View>
        )}

        {(recents.length > 0 || favorites.length > 0) && <Separator />}

        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>My Collections</Text>
          </View>
          {collections.length > 0 ? (
            <View style={{ paddingHorizontal: 20 }}>
              {/* --- THIS IS THE FIX --- */}
              {/* We map over the collections directly here and apply the unique key prop */}
              {/* to the outermost View of each item, resolving the warning. */}
              {collections.map((item) => (
                <View
                  key={item.fullPath}
                  style={styles.collectionItemContainer}
                >
                  <TouchableOpacity
                    style={styles.collectionItemTouchable}
                    onPress={() => handleNavigate(item)}
                  >
                    <FontAwesome5
                      name="folder"
                      solid
                      size={24}
                      color={Colors.primary}
                    />
                    <View style={styles.collectionItemInfo}>
                      <Text style={styles.collectionItemName}>{item.name}</Text>
                      <Text style={styles.collectionItemSubtext}>
                        {item.itemCount}{" "}
                        {item.itemCount === 1 ? "item" : "items"}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.collectionMenuButton}
                    onPress={() => {
                      setSelectedCollection(item);
                      setActionMenuVisible(true);
                    }}
                  >
                    <FontAwesome5
                      name="ellipsis-v"
                      size={16}
                      color={Colors.textSecondary}
                    />
                  </TouchableOpacity>
                </View>
              ))}
              {/* ----------------------- */}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <FontAwesome5
                name="archive"
                size={60}
                color={Colors.mediumGray}
              />
              <Text style={styles.emptyText}>No collections yet</Text>
              <Text style={styles.emptySubtitle}>
                Tap the '+' button to create your first collection.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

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

      <StyledModal
        visible={isCreateModalVisible}
        onClose={() => setCreateModalVisible(false)}
        title="Create New Collection"
      >
        <StyledTextInput
          label="Collection Name"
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
        <ActionMenu
          visible={isActionMenuVisible}
          onClose={() => setActionMenuVisible(false)}
          actions={[
            {
              title: "Rename",
              icon: "edit",
              onPress: () => {
                setNewCollectionName(selectedCollection.name);
                setRenameModalVisible(true);
              },
            },
            {
              title: "Delete",
              icon: "trash",
              isDestructive: true,
              onPress: () => setDeleteModalVisible(true),
            },
          ]}
        />
      )}

      <StyledModal
        visible={isRenameModalVisible}
        onClose={() => setRenameModalVisible(false)}
        title="Rename Collection"
      >
        <StyledTextInput
          label="New Collection Name"
          value={newCollectionName}
          onChangeText={setNewCollectionName}
        />
        <StyledButton
          title="Rename"
          onPress={handleRenameCollection}
          isLoading={isProcessing}
          style={{ marginTop: 10 }}
        />
      </StyledModal>

      <ConfirmationModal
        visible={isDeleteModalVisible}
        onClose={() => setDeleteModalVisible(false)}
        onConfirm={handleDeleteCollection}
        title={`Delete "${selectedCollection?.name}"?`}
        prompt="This will permanently delete this collection and all of its contents. This action cannot be undone."
        confirmText="DELETE"
        isLoading={isProcessing}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  separator: {
    height: 1,
    backgroundColor: Colors.lightGray,
    marginHorizontal: 20,
    marginVertical: 10,
  },
  sectionContainer: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 15,
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: Colors.text,
  },
  clearButtonText: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: "500",
  },
  recentItemContainer: {
    width: 120,
    marginRight: 10,
  },
  recentItemThumbnail: {
    width: 120,
    height: 100,
    borderRadius: 8,
    backgroundColor: Colors.lightPrimary,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  recentItemName: {
    fontSize: 14,
    color: Colors.text,
    marginTop: 8,
  },
  favoriteItemContainer: {
    width: 150,
    marginRight: 15,
  },
  favoriteItemThumbnail: {
    width: 150,
    height: 120,
    borderRadius: 8,
    backgroundColor: Colors.white,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.lightGray,
  },
  favoriteItemName: {
    fontSize: 14,
    fontWeight: "500",
    color: Colors.text,
    marginTop: 8,
    textAlign: "center",
  },
  favoriteItemStarButton: {
    position: "absolute",
    top: 5,
    right: 5,
    backgroundColor: "rgba(255, 255, 255, 0.8)",
    borderRadius: 15,
    padding: 6,
    zIndex: 1,
  },
  collectionItemContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.white,
    padding: 15,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 1,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 5,
  },
  collectionItemTouchable: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  collectionItemInfo: {
    marginLeft: 15,
  },
  collectionItemName: {
    fontSize: 16,
    fontWeight: "500",
    color: Colors.text,
  },
  collectionItemSubtext: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  collectionMenuButton: {
    padding: 10,
  },
  emptyContainer: {
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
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
