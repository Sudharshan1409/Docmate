import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { useNavigation } from "expo-router";
import { DrawerActions } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FontAwesome5 } from "@expo/vector-icons";
import { Colors } from "../constants/Colors";
import * as Haptics from "expo-haptics";

interface DrawerHeaderProps {
  title: string;
}

const DrawerHeader: React.FC<DrawerHeaderProps> = ({ title }) => {
  const navigation = useNavigation();

  const openDrawer = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.dispatch(DrawerActions.openDrawer());
  };

  return (
    <SafeAreaView style={styles.headerContainer} edges={["top"]}>
      <TouchableOpacity onPress={openDrawer} style={styles.menuButton}>
        <FontAwesome5 name="bars" size={22} color={Colors.text} />
      </TouchableOpacity>
      <Text style={styles.headerTitle}>{title}</Text>
      {/* --- THIS IS THE NEW NOTIFICATION ICON --- */}
      <TouchableOpacity
        onPress={() => Alert.alert("Notifications", "No new notifications.")}
        style={styles.menuButton}
      >
        <FontAwesome5 name="bell" solid size={20} color={Colors.text} />
      </TouchableOpacity>
      {/* -------------------------------------- */}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.white,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.lightGray,
  },
  menuButton: {
    padding: 5,
    width: 40, // Ensure consistent spacing
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: Colors.text,
  },
});

export default DrawerHeader;
