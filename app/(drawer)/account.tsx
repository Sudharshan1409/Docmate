import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
} from "react-native";
import { Stack } from "expo-router";
import { Colors } from "../../constants/Colors";
import { FontAwesome5 } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { auth } from "../../firebaseConfig";
import {
  updateProfile,
  sendPasswordResetEmail,
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from "firebase/auth";
import StyledTextInput from "../../components/StyledTextInput";
import StyledButton from "../../components/StyledButton";
import DestructiveConfirmationModal from "../../components/DestructiveConfirmationModal";
import PasswordConfirmationModal from "../../components/PasswordConfirmationModal";
import { deleteCollection } from "../../services/storageService";

const AccountScreen = () => {
  const user = auth.currentUser;
  const [name, setName] = useState(user?.displayName || "");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleteModalVisible, setDeleteModalVisible] = useState(false);
  const [isPasswordModalVisible, setPasswordModalVisible] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleUpdateProfile = async () => {
    if (!user || name.trim() === "" || name.trim() === user.displayName) {
      return;
    }
    setIsSaving(true);
    try {
      await updateProfile(user, { displayName: name.trim() });
      Alert.alert("Success", "Your name has been updated.");
    } catch (error) {
      console.error("Profile update error:", error);
      Alert.alert("Error", "Could not update your profile.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = () => {
    if (user?.email) {
      sendPasswordResetEmail(auth, user.email)
        .then(() => {
          Alert.alert(
            "Password Reset",
            "A password reset link has been sent to your email address.",
          );
        })
        .catch((error) => {
          console.error("Password reset error:", error);
          Alert.alert("Error", "Could not send password reset email.");
        });
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      "Delete Account",
      "This action is permanent. Are you sure you want to proceed?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "I'm Sure",
          style: "destructive",
          onPress: () => setPasswordModalVisible(true),
        },
      ],
    );
  };

  const handleReauthenticateAndDelete = async (password: string) => {
    if (!user || !user.email) return;
    setIsDeleting(true);
    const credential = EmailAuthProvider.credential(user.email, password);
    try {
      await reauthenticateWithCredential(user, credential);
      setPasswordModalVisible(false);
      setDeleteModalVisible(true);
    } catch (error: any) {
      Alert.alert(
        "Authentication Failed",
        "The password you entered is incorrect. Please try again.",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const confirmDeleteAccount = async () => {
    if (!user) return;
    setIsDeleting(true);
    try {
      const userStorageRootPath = `users/${user.uid}`;
      await deleteCollection(userStorageRootPath);
      await deleteUser(user);
      setDeleteModalVisible(false);
      Alert.alert(
        "Success",
        "Your account and all associated data have been permanently deleted.",
      );
    } catch (error) {
      console.error("Account deletion error:", error);
      Alert.alert("Error", "Could not delete your account. Please try again.");
    } finally {
      setIsDeleting(false);
      setDeleteModalVisible(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <Stack.Screen options={{ title: "Account & Security" }} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Profile</Text>
          <StyledTextInput
            label="Full Name"
            value={name}
            onChangeText={setName}
            placeholder="Your full name"
          />
          <StyledTextInput
            label="Email Address"
            value={user?.email || ""}
            editable={false}
          />
          <StyledButton
            title="Save Changes"
            onPress={handleUpdateProfile}
            isLoading={isSaving}
            disabled={name === user?.displayName}
          />
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Security</Text>
          <TouchableOpacity
            style={styles.securityButton}
            onPress={handleChangePassword}
          >
            <FontAwesome5
              name="key"
              size={18}
              color={Colors.textSecondary}
              style={styles.icon}
            />
            <Text style={styles.securityButtonText}>Change Password</Text>
          </TouchableOpacity>
        </View>
        <View style={[styles.section, styles.dangerZone]}>
          <Text style={styles.sectionTitle}>Danger Zone</Text>
          <TouchableOpacity
            style={styles.securityButton}
            onPress={handleDeleteAccount}
          >
            <FontAwesome5
              name="trash"
              size={18}
              color={Colors.error}
              style={styles.icon}
            />
            <Text style={[styles.securityButtonText, { color: Colors.error }]}>
              Delete My Account
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      <PasswordConfirmationModal
        visible={isPasswordModalVisible}
        onClose={() => setPasswordModalVisible(false)}
        onConfirm={handleReauthenticateAndDelete}
        isLoading={isDeleting}
      />
      <DestructiveConfirmationModal
        visible={isDeleteModalVisible}
        onClose={() => setDeleteModalVisible(false)}
        onConfirm={confirmDeleteAccount}
        title="Final Confirmation"
        prompt="This will permanently delete your account and all of your data, including all collections and files. This action cannot be undone."
        confirmText="Permanently Delete"
        confirmButtonTitle="Delete Account"
        isLoading={isDeleting}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20 },
  section: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: Colors.text,
    marginBottom: 15,
  },
  securityButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
  },
  securityButtonText: {
    fontSize: 16,
    color: Colors.text,
  },
  icon: {
    width: 30,
    marginRight: 5,
  },
  dangerZone: {
    borderColor: Colors.error,
    borderWidth: 1,
  },
});

export default AccountScreen;
