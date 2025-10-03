import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Stack, useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "../../constants/Colors";
import { FontAwesome5 } from "@expo/vector-icons";
import { getUserData, toggleFavorite } from "../../services/userDataService";
import Thumbnail from "../../components/Thumbnail";
import { auth } from "../../firebaseConfig";
import ActionMenu from "../../components/ActionMenu";

const FavoritesScreen = () => {
  const [favoriteItems, setFavoriteItems] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const [isItemMenuVisible, setItemMenuVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    const data = await getUserData();
    if (data && data.favorites) {
      setFavoriteItems(data.favorites);
    }
    setIsLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData]),
  );

  const handleUnfavorite = async () => {
    if (!selectedItem) return;
    try {
      await toggleFavorite(selectedItem);
      setItemMenuVisible(false);
      fetchData();
    } catch (error) {
      Alert.alert("Error", "Could not update favorites.");
    }
  };

  const handleItemPress = (item: any) => {
    if (item.type === "folder") {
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

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ title: "Favorites" }} />
      <FlatList
        data={favoriteItems}
        keyExtractor={(item) => item.fullPath}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.itemContainer}
            onPress={() => handleItemPress(item)}
          >
            <View style={styles.itemIconContainer}>
              <Thumbnail
                name={item.name}
                fullPath={item.fullPath}
                iconSize={24}
              />
            </View>
            <View style={styles.itemInfoContainer}>
              <Text style={styles.itemName} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.itemSubtext} numberOfLines={1}>
                {item.fullPath
                  .replace(`users/${auth.currentUser?.uid}/`, "")
                  .split("/")
                  .slice(0, -1)
                  .join(" / ") || "My Collections"}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.menuButton}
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
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.centered}>
            <FontAwesome5
              name="star"
              solid
              size={60}
              color={Colors.mediumGray}
            />
            <Text style={styles.title}>No Favorites Yet</Text>
            <Text style={styles.subtitle}>
              Use the menu on an item to add it to your favorites.
            </Text>
          </View>
        }
      />
      {selectedItem && (
        <ActionMenu
          visible={isItemMenuVisible}
          onClose={() => setItemMenuVisible(false)}
          actions={[
            {
              title: "Unfavorite",
              icon: "star-slash",
              onPress: handleUnfavorite,
            },
          ]}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    marginTop: 150,
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    color: Colors.textSecondary,
    marginTop: 20,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.mediumGray,
    marginTop: 8,
    textAlign: "center",
  },
  itemContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    paddingVertical: 15,
    paddingLeft: 20,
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
    overflow: "hidden",
  },
  itemInfoContainer: { flex: 1 },
  itemName: { fontSize: 16, color: Colors.text },
  itemSubtext: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  menuButton: {
    padding: 20,
  },
});

export default FavoritesScreen;
