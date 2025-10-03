import React, { useState, useCallback, useLayoutEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  FlatList,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useLocalSearchParams,
  useFocusEffect,
  useRouter,
  useNavigation,
} from "expo-router";
import { Colors } from "../../constants/Colors";
import { FontAwesome5 } from "@expo/vector-icons";
import { auth, storage } from "../../firebaseConfig";
import { ref, listAll, uploadBytes, deleteObject } from "firebase/storage";
import * as DocumentPicker from "expo-document-picker";
import ActionMenu from "../../components/ActionMenu";
import StyledModal from "../../components/StyledModal";
import StyledTextInput from "../../components/StyledTextInput";
import StyledButton from "../../components/StyledButton";
import {
  deleteCollection,
  renameFile,
  moveItems,
  copyItems,
  renameCollection,
} from "../../services/storageService";
import ConfirmationModal from "../../components/ConfirmationModal";
import FileDetailsModal from "../../components/FileDetailsModal";
import Thumbnail from "../../components/Thumbnail";
import FolderPickerModal from "../../components/MovePickerModal";
import {
  getUserData,
  toggleFavorite,
  deleteUserDataPaths,
  updateUserDataPaths,
} from "../../services/userDataService";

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
  const params = useLocalSearchParams<{
    name: string;
    fullPath: string;
    rootCollectionName: string;
  }>();
  const router = useRouter();
  const navigation = useNavigation();
  const [items, setItems] = useState<StorageItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isActionMenuVisible, setActionMenuVisible] = useState(false);
  const [isHeaderMenuVisible, setHeaderMenuVisible] = useState(false);
  const [isCreateFolderModalVisible, setCreateFolderModalVisible] =
    useState(false);
  const [isRenameModalVisible, setRenameModalVisible] = useState(false);
  const [isDeleteModalVisible, setDeleteModalVisible] = useState(false);
  const [isFileDetailsVisible, setFileDetailsVisible] = useState(false);
  const [isItemMenuVisible, setItemMenuVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<StorageItem | null>(null);
  const [isSelectionMode, setSelectionMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [newFolderName, setNewFolderName] = useState("");
  const [isMovePickerVisible, setMovePickerVisible] = useState(false);
  const [isCopyPickerVisible, setCopyPickerVisible] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

  const areAllItemsSelected =
    items.length > 0 && selectedItems.length === items.length;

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
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [params.fullPath]);

  const fetchUserData = useCallback(async () => {
    const data = await getUserData();
    if (data && data.favorites) {
      setFavorites(data.favorites.map((fav: any) => fav.fullPath));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchItems();
      fetchUserData();
    }, [fetchItems, fetchUserData]),
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      title: params.rootCollectionName || params.name,
    });
  }, [navigation, params.rootCollectionName, params.name]);

  const handleToggleFavorite = async () => {
    if (!selectedItem) return;
    setItemMenuVisible(false);
    await toggleFavorite(selectedItem);
    await fetchUserData();
  };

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
      const result = await DocumentPicker.getDocumentAsync({ multiple: true });
      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }
      setIsProcessing(true);
      const uploadPromises = result.assets.map(async (asset) => {
        const fileRef = ref(storage, `${params.fullPath}/${asset.name}`);
        const response = await fetch(asset.uri);
        const blob = await response.blob();
        await uploadBytes(fileRef, blob, { contentType: asset.mimeType });
      });
      await Promise.all(uploadPromises);
      Alert.alert(
        "Success",
        `${result.assets.length} file(s) uploaded successfully.`,
      );
      fetchItems();
    } catch (error) {
      console.error("Error uploading file:", error);
      Alert.alert(
        "Upload Failed",
        "An error occurred while uploading the file(s).",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleSelection = (itemPath: string) => {
    setSelectedItems((current) =>
      current.includes(itemPath)
        ? current.filter((path) => path !== itemPath)
        : [...current, itemPath],
    );
  };

  const startSelectionMode = (itemPath: string) => {
    setSelectionMode(true);
    setSelectedItems([itemPath]);
  };

  const cancelSelectionMode = () => {
    setSelectionMode(false);
    setSelectedItems([]);
  };

  const handleSelectAll = () => {
    if (areAllItemsSelected) {
      setSelectedItems([]);
    } else {
      setSelectedItems(items.map((item) => item.fullPath));
    }
  };

  const handleBatchDelete = async () => {
    setDeleteModalVisible(false);
    setIsProcessing(true);
    const pathsToDelete = [...selectedItems];
    try {
      const deletePromises = pathsToDelete.map((path) => {
        const item = items.find((i) => i.fullPath === path);
        return item?.type === "folder"
          ? deleteCollection(path)
          : deleteObject(ref(storage, path));
      });
      await Promise.all(deletePromises);
      await deleteUserDataPaths(pathsToDelete);
      Alert.alert("Success", "Selected items have been deleted.");
    } catch (error) {
      Alert.alert("Error", "Could not delete all selected items.");
    } finally {
      cancelSelectionMode();
      setIsProcessing(false);
      fetchItems();
      fetchUserData();
    }
  };

  const handleRenameFile = async (oldPath: string, newName: string) => {
    setIsProcessing(true);
    setFileDetailsVisible(false);
    try {
      await renameFile(oldPath, newName);
      const newPath = `${ref(storage, oldPath).parent?.fullPath}/${newName}`;
      await updateUserDataPaths({ [oldPath]: newPath });
      Alert.alert("Success", "File renamed successfully.");
      fetchItems();
      fetchUserData();
    } catch (error) {
      Alert.alert("Error", "Could not rename the file.");
    } finally {
      setIsProcessing(false);
    }
  };

  // --- THIS IS THE CORRECTED FUNCTION ---
  const handleRenameFolder = async () => {
    if (
      !selectedItem ||
      !newFolderName.trim() ||
      selectedItem.type !== "folder"
    ) {
      return;
    }
    setIsProcessing(true);
    setRenameModalVisible(false);
    try {
      const pathChanges = await renameCollection(
        selectedItem.fullPath,
        newFolderName.trim(),
      );
      await updateUserDataPaths(pathChanges); // This step is crucial
      Alert.alert("Success", "Folder renamed successfully.");
      fetchItems();
      fetchUserData();
    } catch (error) {
      console.error("Rename folder error:", error);
      Alert.alert("Error", "Could not rename the folder.");
    } finally {
      setIsProcessing(false);
      setNewFolderName("");
    }
  };

  const handleDeleteSingleItem = async () => {
    if (!selectedItem) return;
    setItemMenuVisible(false);
    setSelectedItems([selectedItem.fullPath]);
    setDeleteModalVisible(true);
  };

  const handleMovePress = () => {
    if (isSelectionMode && selectedItems.length === 0) return;
    setItemMenuVisible(false);
    setMovePickerVisible(true);
  };

  const handleMoveConfirm = async (destinationPath: string) => {
    setMovePickerVisible(false);
    setIsProcessing(true);
    const itemsToMove = (
      isSelectionMode ? selectedItems : [selectedItem?.fullPath]
    )
      .map((path) => items.find((i) => i.fullPath === path))
      .filter((i): i is StorageItem => !!i);

    for (const item of itemsToMove) {
      if (item.type === "folder" && destinationPath.startsWith(item.fullPath)) {
        Alert.alert("Invalid Move", "You cannot move a folder into itself.");
        setIsProcessing(false);
        return;
      }
    }

    try {
      const pathChanges = await moveItems(itemsToMove, destinationPath);
      await updateUserDataPaths(pathChanges);
      Alert.alert("Success", "Items moved successfully.");
      fetchItems();
      fetchUserData();
    } catch (error) {
      console.error("Move error:", error);
      Alert.alert("Error", "An error occurred while moving items.");
    } finally {
      cancelSelectionMode();
      setIsProcessing(false);
    }
  };

  const handleCopyPress = () => {
    if (isSelectionMode && selectedItems.length === 0) return;
    setItemMenuVisible(false);
    setCopyPickerVisible(true);
  };

  const handleCopyConfirm = async (destinationPath: string) => {
    setCopyPickerVisible(false);
    setIsProcessing(true);
    const itemsToCopy = (
      isSelectionMode ? selectedItems : [selectedItem?.fullPath]
    )
      .map((path) => items.find((i) => i.fullPath === path))
      .filter((i): i is StorageItem => !!i);

    try {
      await copyItems(itemsToCopy, destinationPath);
      Alert.alert("Success", "Items copied successfully.");
      if (destinationPath === params.fullPath) {
        fetchItems();
      }
    } catch (error) {
      Alert.alert("Error", "An error occurred while copying items.");
    } finally {
      cancelSelectionMode();
      setIsProcessing(false);
    }
  };

  const handleItemPress = (item: StorageItem) => {
    if (isSelectionMode) {
      toggleSelection(item.fullPath);
    } else if (item.type === "folder") {
      router.push({
        pathname: "/collection",
        params: {
          name: item.name,
          fullPath: item.fullPath,
          rootCollectionName: params.rootCollectionName,
        },
      });
    } else {
      router.push({
        pathname: "/file-preview",
        params: { name: item.name, fullPath: item.fullPath },
      });
    }
  };

  const renderItem = ({ item }: { item: StorageItem }) => {
    const isSelected = selectedItems.includes(item.fullPath);
    const isFavorited = favorites.includes(item.fullPath);

    if (viewMode === "grid") {
      return (
        <TouchableOpacity
          style={[styles.gridItemContainer, isSelected && styles.itemSelected]}
          onPress={() => handleItemPress(item)}
          onLongPress={() => startSelectionMode(item.fullPath)}
        >
          {isSelectionMode && (
            <View style={styles.gridCheckboxContainer}>
              <FontAwesome5
                name={isSelected ? "check-circle" : "circle"}
                solid={isSelected}
                size={22}
                color={isSelected ? Colors.white : Colors.lightGray}
              />
            </View>
          )}
          <View style={styles.gridItemThumbnail}>
            {item.type === "folder" ? (
              <FontAwesome5
                name="folder"
                solid
                size={40}
                color={Colors.primary}
              />
            ) : (
              <Thumbnail
                name={item.name}
                fullPath={item.fullPath}
                iconSize={40}
              />
            )}
          </View>
          <View style={styles.gridItemInfo}>
            <Text style={styles.gridItemName} numberOfLines={2}>
              {item.name}
            </Text>
            {isFavorited && (
              <FontAwesome5
                name="star"
                solid
                size={12}
                color="#FDB813"
                style={{ marginTop: 2 }}
              />
            )}
          </View>
          {!isSelectionMode && (
            <TouchableOpacity
              style={styles.gridMenuButton}
              onPress={() => {
                setSelectedItem(item);
                setItemMenuVisible(true);
              }}
            >
              <FontAwesome5
                name="ellipsis-v"
                size={16}
                color={Colors.textSecondary}
              />
            </TouchableOpacity>
          )}
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity
        style={[styles.listItemContainer, isSelected && styles.itemSelected]}
        onPress={() => handleItemPress(item)}
        onLongPress={() => startSelectionMode(item.fullPath)}
      >
        {isSelectionMode && (
          <View style={styles.listCheckboxContainer}>
            <FontAwesome5
              name={isSelected ? "check-circle" : "circle"}
              solid={isSelected}
              size={20}
              color={isSelected ? Colors.primary : Colors.mediumGray}
            />
          </View>
        )}
        <View style={styles.listItemIconContainer}>
          {item.type === "folder" ? (
            <FontAwesome5
              name="folder"
              solid
              size={24}
              color={Colors.primary}
            />
          ) : (
            <Thumbnail
              name={item.name}
              fullPath={item.fullPath}
              iconSize={24}
            />
          )}
        </View>
        <View style={styles.listItemInfo}>
          <Text style={styles.listItemName} numberOfLines={1}>
            {item.name}
          </Text>
          {isFavorited && (
            <FontAwesome5
              name="star"
              solid
              size={14}
              color="#FDB813"
              style={{ marginTop: 4 }}
            />
          )}
        </View>
        {!isSelectionMode && (
          <TouchableOpacity
            style={styles.listMenuButton}
            onPress={() => {
              setSelectedItem(item);
              setItemMenuVisible(true);
            }}
          >
            <FontAwesome5
              name="ellipsis-v"
              size={16}
              color={Colors.textSecondary}
            />
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  const Toolbar = () => {
    const canGoBack = router.canGoBack();
    const user = auth.currentUser;
    const isRoot = params.fullPath === `users/${user?.uid}`;

    if (isSelectionMode) {
      return (
        <View style={[styles.toolbarContainer, styles.selectionToolbar]}>
          <View style={styles.toolbarLeft}>
            <TouchableOpacity
              onPress={cancelSelectionMode}
              style={styles.toolbarButton}
            >
              <FontAwesome5 name="times" size={22} color={Colors.primary} />
            </TouchableOpacity>
            <Text style={[styles.toolbarTitle, { color: Colors.primary }]}>
              {selectedItems.length} selected
            </Text>
          </View>
          <View style={styles.toolbarRight}>
            <TouchableOpacity
              onPress={handleSelectAll}
              style={styles.toolbarButton}
            >
              <Text style={styles.toolbarActionText}>
                {areAllItemsSelected ? "Deselect All" : "Select All"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.toolbarContainer}>
        <View style={styles.toolbarLeft}>
          {canGoBack && !isRoot && (
            <TouchableOpacity
              onPress={() => {
                const pathSegments = params.fullPath.split("/");
                pathSegments.pop();
                const parentPath = pathSegments.join("/");
                const parentName = pathSegments[pathSegments.length - 1];

                if (parentPath === `users/${user?.uid}`) {
                  router.back();
                } else {
                  router.replace({
                    pathname: "/collection",
                    params: {
                      name: parentName,
                      fullPath: parentPath,
                      rootCollectionName: params.rootCollectionName,
                    },
                  });
                }
              }}
              style={styles.toolbarButton}
            >
              <FontAwesome5 name="arrow-left" size={20} color={Colors.text} />
            </TouchableOpacity>
          )}
          <Text style={styles.toolbarTitle} numberOfLines={1}>
            {params.name}
          </Text>
        </View>
        <View style={styles.toolbarRight}>
          <TouchableOpacity
            onPress={() =>
              setViewMode((current) => (current === "list" ? "grid" : "list"))
            }
            style={styles.toolbarButton}
          >
            <FontAwesome5
              name={viewMode === "list" ? "th-large" : "list"}
              size={20}
              color={Colors.textSecondary}
            />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setHeaderMenuVisible(true)}
            style={styles.toolbarButton}
          >
            <FontAwesome5
              name="ellipsis-v"
              size={20}
              color={Colors.textSecondary}
            />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const RootComponent = Platform.OS === "web" ? View : SafeAreaView;
  const rootProps =
    Platform.OS === "web"
      ? { style: styles.container }
      : { style: styles.container, edges: ["left", "right"] as const };

  return (
    <RootComponent {...rootProps}>
      <Toolbar />
      <View style={styles.content}>
        {isLoading ? (
          <ActivityIndicator size="large" color={Colors.primary} />
        ) : (
          <FlatList
            key={viewMode}
            data={items}
            renderItem={renderItem}
            keyExtractor={(item) => item.fullPath}
            numColumns={viewMode === "grid" ? 2 : 1}
            contentContainerStyle={
              viewMode === "grid"
                ? styles.gridContentContainer
                : styles.listContentContainer
            }
            extraData={{ selectedItems, favorites, viewMode }}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <FontAwesome5
                  name="folder-open"
                  size={60}
                  color={Colors.mediumGray}
                />
                <Text style={styles.emptyText}>This folder is empty</Text>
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

      {!isSelectionMode ? (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => setActionMenuVisible(true)}
        >
          <FontAwesome5 name="plus" size={22} color={Colors.white} />
        </TouchableOpacity>
      ) : (
        <View style={styles.bottomActionBar}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleCopyPress}
            disabled={selectedItems.length === 0}
          >
            <FontAwesome5
              name="copy"
              size={20}
              color={
                selectedItems.length > 0
                  ? Colors.textSecondary
                  : Colors.mediumGray
              }
            />
            <Text
              style={[
                styles.actionButtonText,
                {
                  color:
                    selectedItems.length > 0
                      ? Colors.textSecondary
                      : Colors.mediumGray,
                },
              ]}
            >
              Copy
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleMovePress}
            disabled={selectedItems.length === 0}
          >
            <FontAwesome5
              name="folder-open"
              size={20}
              color={
                selectedItems.length > 0
                  ? Colors.textSecondary
                  : Colors.mediumGray
              }
            />
            <Text
              style={[
                styles.actionButtonText,
                {
                  color:
                    selectedItems.length > 0
                      ? Colors.textSecondary
                      : Colors.mediumGray,
                },
              ]}
            >
              Move
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            disabled={selectedItems.length === 0}
            onPress={() => setDeleteModalVisible(true)}
          >
            <FontAwesome5
              name="trash"
              size={20}
              color={
                selectedItems.length > 0 ? Colors.error : Colors.mediumGray
              }
            />
            <Text
              style={[
                styles.actionButtonText,
                {
                  color:
                    selectedItems.length > 0 ? Colors.error : Colors.mediumGray,
                },
              ]}
            >
              Delete
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <ActionMenu
        visible={isActionMenuVisible}
        onClose={() => setActionMenuVisible(false)}
        actions={[
          {
            title: "Upload File(s)",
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
      <ActionMenu
        visible={isHeaderMenuVisible}
        onClose={() => setHeaderMenuVisible(false)}
        actions={[
          {
            title: "Select Items",
            icon: "check-double",
            onPress: () => setSelectionMode(true),
          },
          {
            title: "Upload File(s)",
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
      {selectedItem && (
        <ActionMenu
          visible={isItemMenuVisible}
          onClose={() => setItemMenuVisible(false)}
          actions={[
            {
              title: favorites.includes(selectedItem.fullPath)
                ? "Unfavorite"
                : "Favorite",
              icon: "star",
              onPress: handleToggleFavorite,
            },
            { title: "Copy", icon: "copy", onPress: handleCopyPress },
            { title: "Move", icon: "folder-open", onPress: handleMovePress },
            ...(selectedItem.type === "file"
              ? [
                  {
                    title: "Details",
                    icon: "info-circle",
                    onPress: () => setFileDetailsVisible(true),
                  },
                ]
              : [
                  {
                    title: "Rename",
                    icon: "edit",
                    onPress: () => {
                      setNewFolderName(selectedItem.name);
                      setRenameModalVisible(true);
                    },
                  },
                ]),
            {
              title: "Delete",
              icon: "trash",
              isDestructive: true,
              onPress: handleDeleteSingleItem,
            },
          ]}
        />
      )}
      <FolderPickerModal
        isVisible={isMovePickerVisible}
        onClose={() => setMovePickerVisible(false)}
        onSelect={handleMoveConfirm}
        itemsToMove={
          isSelectionMode
            ? selectedItems.map((path) => ({ fullPath: path }))
            : selectedItem
              ? [{ fullPath: selectedItem.fullPath }]
              : []
        }
        title="Move to"
        confirmButtonTitle="Move Here"
      />
      <FolderPickerModal
        isVisible={isCopyPickerVisible}
        onClose={() => setCopyPickerVisible(false)}
        onSelect={handleCopyConfirm}
        itemsToMove={
          isSelectionMode
            ? selectedItems.map((path) => ({ fullPath: path }))
            : selectedItem
              ? [{ fullPath: selectedItem.fullPath }]
              : []
        }
        title="Copy to"
        confirmButtonTitle="Copy Here"
      />
      <FileDetailsModal
        isVisible={isFileDetailsVisible}
        onClose={() => setFileDetailsVisible(false)}
        item={selectedItem?.type === "file" ? selectedItem : null}
        onRename={handleRenameFile}
      />
      <StyledModal
        visible={isRenameModalVisible}
        onClose={() => setRenameModalVisible(false)}
        title="Rename Folder"
      >
        <StyledTextInput
          label="New Folder Name"
          value={newFolderName}
          onChangeText={setNewFolderName}
        />
        <StyledButton
          title="Rename"
          onPress={handleRenameFolder}
          style={{ marginTop: 10 }}
        />
      </StyledModal>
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
      <ConfirmationModal
        visible={isDeleteModalVisible}
        onClose={() => setDeleteModalVisible(false)}
        onConfirm={handleBatchDelete}
        title={`Delete ${selectedItems.length} item(s)?`}
        prompt={`This will permanently delete the selected item(s) and their contents. This action cannot be undone.`}
        confirmText="DELETE"
        isLoading={isProcessing}
      />
    </RootComponent>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { flex: 1 },
  toolbarContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.lightGray,
  },
  selectionToolbar: {
    backgroundColor: Colors.lightPrimary,
  },
  toolbarActionText: {
    fontSize: 16,
    color: Colors.primary,
    fontWeight: "500",
  },
  toolbarLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  toolbarRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  toolbarButton: {
    padding: 10,
  },
  toolbarTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.text,
    marginLeft: 15,
  },
  itemSelected: { backgroundColor: Colors.lightPrimary },
  listContentContainer: { paddingBottom: 100 },
  listItemContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.lightGray,
  },
  listCheckboxContainer: { marginRight: 15, width: 20, alignItems: "center" },
  listItemIconContainer: {
    width: 45,
    height: 45,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.lightPrimary,
    borderRadius: 10,
    marginRight: 15,
    overflow: "hidden",
  },
  listItemInfo: { flex: 1 },
  listItemName: { fontSize: 16, color: Colors.text },
  listMenuButton: { padding: 10 },
  gridContentContainer: {
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 100,
  },
  gridItemContainer: {
    flex: 1,
    margin: 10,
    backgroundColor: Colors.white,
    borderRadius: 12,
    alignItems: "center",
    padding: 10,
    elevation: 1,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  gridItemThumbnail: {
    width: "100%",
    height: 100,
    borderRadius: 8,
    backgroundColor: Colors.lightPrimary,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  gridItemInfo: {
    marginTop: 10,
    alignItems: "center",
    width: "100%",
    minHeight: 50,
  },
  gridItemName: {
    fontSize: 14,
    color: Colors.text,
    textAlign: "center",
    fontWeight: "500",
  },
  gridCheckboxContainer: {
    position: "absolute",
    top: 8,
    left: 8,
    zIndex: 1,
    backgroundColor: "rgba(0,0,0,0.3)",
    borderRadius: 15,
    width: 28,
    height: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  gridMenuButton: {
    position: "absolute",
    top: 0,
    right: 0,
    padding: 10,
  },
  bottomActionBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.lightGray,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    elevation: 10,
    paddingBottom: 10,
  },
  actionButton: { alignItems: "center", padding: 10, flex: 1 },
  actionButtonText: {
    marginTop: 5,
    fontSize: 14,
    color: Colors.textSecondary,
  },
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
