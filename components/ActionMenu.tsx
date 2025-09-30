import React from "react";
import { View, StyleSheet, Text, TouchableOpacity } from "react-native";
import Modal from "react-native-modal"; // <-- 1. Import from the new library
import { Colors } from "../constants/Colors";
import { FontAwesome5 } from "@expo/vector-icons";

interface Action {
  title: string;
  icon: string;
  onPress: () => void;
  isDestructive?: boolean;
}

interface ActionMenuProps {
  visible: boolean;
  onClose: () => void;
  actions: Action[];
}

const ActionMenu: React.FC<ActionMenuProps> = ({
  visible,
  onClose,
  actions,
}) => {
  return (
    // --- THIS IS THE FIX ---
    // 2. Use the new Modal component with its improved props.
    <Modal
      isVisible={visible}
      onBackdropPress={onClose} // Allows closing by tapping the background
      onSwipeComplete={onClose} // Allows swiping down to close
      swipeDirection="down"
      style={styles.modal} // Apply styles to position it at the bottom
    >
      <View style={styles.menuContainer}>
        {/* Add a small handle indictor for swipe-down gesture */}
        <View style={styles.handle} />
        {actions.map((action, index) => (
          <TouchableOpacity
            key={index}
            style={styles.actionButton}
            onPress={() => {
              // We add a small delay to allow the modal to close smoothly before the action
              setTimeout(() => {
                action.onPress();
              }, 300);
              onClose();
            }}
          >
            <FontAwesome5
              name={action.icon}
              size={18}
              color={action.isDestructive ? Colors.error : Colors.primary}
              style={styles.icon}
            />
            <Text
              style={[
                styles.actionText,
                action.isDestructive && styles.destructiveText,
              ]}
            >
              {action.title}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  // The main style for the modal positions it at the bottom of the screen.
  modal: {
    justifyContent: "flex-end",
    margin: 0,
  },
  menuContainer: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 10,
    paddingBottom: 30, // Safe area for home bar
    alignItems: "center", // Center the handle
  },
  // Style for the little gray bar at the top
  handle: {
    width: 40,
    height: 5,
    borderRadius: 4,
    backgroundColor: Colors.lightGray,
    marginBottom: 15,
  },
  actionButton: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
    paddingHorizontal: 20,
  },
  icon: {
    width: 30,
  },
  actionText: {
    marginLeft: 15,
    fontSize: 18,
    color: Colors.text,
  },
  destructiveText: {
    color: Colors.error,
  },
});

export default ActionMenu;
