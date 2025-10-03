import React, { useState, useCallback, useLayoutEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Stack, useFocusEffect, useRouter, useNavigation } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "../../constants/Colors";
import { FontAwesome5 } from "@expo/vector-icons";
import { getUserData, clearRecents } from "../../services/userDataService";
import Thumbnail from "../../components/Thumbnail";

const RecentsScreen = () => {
  const [recentItems, setRecentItems] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const navigation = useNavigation();

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    const data = await getUserData();
    if (data && data.recents) {
      const sortedRecents = data.recents.sort(
        (a: any, b: any) =>
          (b.viewedAt?.seconds || 0) - (a.viewedAt?.seconds || 0),
      );
      setRecentItems(sortedRecents);
    }
    setIsLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData]),
  );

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
              setRecentItems([]);
            } catch (error) {
              Alert.alert("Error", "Could not clear recents at this time.");
            }
          },
        },
      ],
    );
  };

  useLayoutEffect(() => {
    navigation.setOptions({
      title: "Recents",
      headerRight: () =>
        recentItems.length > 0 ? (
          <TouchableOpacity
            onPress={handleClearRecents}
            style={{ marginRight: 15 }}
          >
            <Text style={styles.clearButtonText}>Clear all</Text>
          </TouchableOpacity>
        ) : null,
    });
  }, [navigation, recentItems]);

  const handleItemPress = (item: any) => {
    router.push({
      pathname: "/file-preview",
      params: { name: item.name, fullPath: item.fullPath },
    });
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
      <Stack.Screen />
      <FlatList
        data={recentItems}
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
              <Text style={styles.itemSubtext}>
                Viewed{" "}
                {item.viewedAt
                  ? new Date(item.viewedAt.seconds * 1000).toLocaleDateString()
                  : "recently"}
              </Text>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.centered}>
            <FontAwesome5 name="clock" size={60} color={Colors.mediumGray} />
            <Text style={styles.title}>No Recent Files</Text>
            <Text style={styles.subtitle}>
              Files you view will appear here.
            </Text>
          </View>
        }
      />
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
    overflow: "hidden",
  },
  itemInfoContainer: { flex: 1 },
  itemName: { fontSize: 16, color: Colors.text },
  itemSubtext: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  clearButtonText: {
    fontSize: 16,
    color: Colors.primary,
    fontWeight: "500",
  },
});

export default RecentsScreen;
