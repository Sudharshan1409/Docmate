import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Colors } from "../../constants/Colors";

const SharedScreen = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Shared Screen</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.background,
  },
  text: {
    fontSize: 20,
    fontWeight: "bold",
    color: Colors.text,
  },
});

export default SharedScreen;
