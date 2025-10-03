import React from "react";
import { Drawer } from "expo-router/drawer";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { FontAwesome5 } from "@expo/vector-icons";
import { Colors } from "../../constants/Colors";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { signOut } from "firebase/auth";
import { auth } from "../../firebaseConfig";
import DrawerHeader from "../../components/DrawerHeader";

const CustomDrawerContent = () => {
  const router = useRouter();
  const handleLogout = async () => {
    await signOut(auth);
  };

  return (
    <SafeAreaView style={styles.drawerContainer}>
      <View>
        <Text style={styles.drawerTitle}>Docmate</Text>
        <TouchableOpacity
          style={styles.drawerItem}
          onPress={() => router.navigate("/")}
        >
          <FontAwesome5 name="home" size={20} color={Colors.textSecondary} />
          <Text style={styles.drawerItemText}>Home</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.drawerItem}
          onPress={() => router.navigate("/recents")}
        >
          <FontAwesome5 name="clock" size={20} color={Colors.textSecondary} />
          <Text style={styles.drawerItemText}>Recents</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.drawerItem}
          onPress={() => router.navigate("/favorites")}
        >
          <FontAwesome5 name="star" size={20} color={Colors.textSecondary} />
          <Text style={styles.drawerItemText}>Favorites</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.drawerItem}
          onPress={() => router.navigate("/account")}
        >
          <FontAwesome5
            name="user-cog"
            size={20}
            color={Colors.textSecondary}
          />
          <Text style={styles.drawerItemText}>Account & Security</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity
        style={[styles.drawerItem, styles.logoutButton]}
        onPress={handleLogout}
      >
        <FontAwesome5 name="sign-out-alt" size={20} color={Colors.error} />
        <Text style={[styles.drawerItemText, { color: Colors.error }]}>
          Logout
        </Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

const DrawerLayout = () => {
  return (
    <Drawer
      drawerContent={() => <CustomDrawerContent />}
      screenOptions={{
        drawerStyle: { width: "75%" },
        header: ({ options }) => (
          <DrawerHeader title={options.title || "Docmate"} />
        ),
        headerShown: true,
      }}
    >
      <Drawer.Screen name="index" options={{ title: "My Collections" }} />
      <Drawer.Screen name="recents" options={{ title: "Recents" }} />
      <Drawer.Screen name="favorites" options={{ title: "Favorites" }} />
      <Drawer.Screen name="account" options={{ title: "Account & Security" }} />

      {/* --- THIS IS THE CHANGE --- */}
      {/* This tells the drawer to not render a header for the collection screen */}
      <Drawer.Screen name="collection" options={{ title: "Collection" }} />
      {/* ------------------------- */}

      <Drawer.Screen
        name="file-preview"
        options={{
          title: "File Preview",
          presentation: "modal",
        }}
      />
    </Drawer>
  );
};

const styles = StyleSheet.create({
  drawerContainer: { flex: 1, padding: 20, justifyContent: "space-between" },
  drawerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: Colors.primary,
    marginBottom: 30,
  },
  drawerItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
  },
  drawerItemText: { fontSize: 18, marginLeft: 15, color: Colors.text },
  logoutButton: { borderTopWidth: 1, borderTopColor: Colors.lightGray },
});

export default DrawerLayout;
