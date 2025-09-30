import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { signOut } from "firebase/auth";
import { auth } from "../../firebaseConfig";
import { Colors } from "../../constants/Colors";
import { FontAwesome5 } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

const SettingsScreen = () => {
  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout Error: ", error);
      Alert.alert(
        "Logout Error",
        "There was an issue logging out. Please try again.",
      );
    }
  };

  const confirmLogout = () => {
    Alert.alert(
      "Confirm Logout",
      "Are you sure you want to log out?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Logout", onPress: handleLogout, style: "destructive" },
      ],
      { cancelable: true },
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.menuContainer}>
        <TouchableOpacity style={styles.menuItem}>
          <FontAwesome5
            name="user-circle"
            size={20}
            color={Colors.textSecondary}
            style={styles.icon}
          />
          <Text style={styles.menuItemText}>Account</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem}>
          <FontAwesome5
            name="bell"
            size={20}
            color={Colors.textSecondary}
            style={styles.icon}
          />
          <Text style={styles.menuItemText}>Notifications</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem}>
          <FontAwesome5
            name="shield-alt"
            size={20}
            color={Colors.textSecondary}
            style={styles.icon}
          />
          <Text style={styles.menuItemText}>Security</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.menuItem, styles.logoutButton]}
          onPress={confirmLogout}
        >
          <FontAwesome5
            name="sign-out-alt"
            size={20}
            color={Colors.error}
            style={styles.icon}
          />
          <Text style={[styles.menuItemText, styles.logoutText]}>Logout</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  menuContainer: { marginTop: 20 },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
    paddingHorizontal: 20,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.lightGray,
  },
  icon: { width: 30 },
  menuItemText: { fontSize: 16, color: Colors.text, marginLeft: 10 },
  logoutButton: {
    marginTop: 30,
    borderTopWidth: 1,
    borderTopColor: Colors.lightGray,
  },
  logoutText: { color: Colors.error, fontWeight: "500" },
});

export default SettingsScreen;
