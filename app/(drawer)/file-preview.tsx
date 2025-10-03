import React, { useState, useEffect, useLayoutEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import {
  useLocalSearchParams,
  Stack,
  useRouter,
  useNavigation,
} from "expo-router";
import { getDownloadURL, ref } from "firebase/storage";
import { storage } from "../../firebaseConfig";
import { Colors } from "../../constants/Colors";
import { Image } from "expo-image";
import { WebView } from "react-native-webview";
import * as WebBrowser from "expo-web-browser";
import { FontAwesome5 } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { addToRecents } from "../../services/userDataService";

const getFileType = (fileName: string) => {
  const extension = fileName.split(".").pop()?.toLowerCase() || "";
  if (["jpg", "jpeg", "png", "gif", "bmp", "webp"].includes(extension)) {
    return "image";
  }
  if (["pdf", "mp4", "mov", "avi", "mkv", "webm"].includes(extension)) {
    return "browser";
  }
  if (
    ["doc", "docx", "ppt", "pptx", "xls", "xlsx", "txt", "rtf"].includes(
      extension,
    )
  ) {
    return "document";
  }
  return "other";
};

const getIconForFileType = (fileName: string): string => {
  const extension = fileName.split(".").pop()?.toLowerCase() || "";
  switch (extension) {
    case "pdf":
      return "file-pdf";
    case "doc":
    case "docx":
      return "file-word";
    case "xls":
    case "xlsx":
      return "file-excel";
    case "ppt":
    case "pptx":
      return "file-powerpoint";
    case "zip":
    case "rar":
    case "7z":
      return "file-archive";
    case "txt":
      return "file-alt";
    case "mp3":
    case "wav":
    case "m4a":
      return "file-audio";
    case "mp4":
    case "mov":
    case "avi":
    case "mkv":
      return "file-video";
    case "html":
    case "js":
    case "css":
    case "jsx":
    case "tsx":
      return "file-code";
    default:
      return "file";
  }
};

const FilePreviewScreen = () => {
  const { name, fullPath } = useLocalSearchParams<{
    name: string;
    fullPath: string;
  }>();
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const navigation = useNavigation();

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={() => router.navigate("/(drawer)/home")}
          style={{ marginRight: 15 }}
        >
          <FontAwesome5 name="home" size={20} color={Colors.textSecondary} />
        </TouchableOpacity>
      ),
    });
  }, [navigation, router]);

  useEffect(() => {
    if (!fullPath) {
      setError("File path is missing.");
      setIsLoading(false);
      return;
    }
    const fetchUrlAndTrack = async () => {
      try {
        const url = await getDownloadURL(ref(storage, fullPath));
        setFileUrl(url);
        try {
          await addToRecents({ name, fullPath, type: "file" });
        } catch (trackingError) {
          console.warn("Could not update Recents list:", trackingError);
        }
      } catch (err) {
        console.error("Error loading file:", err);
        setError("Could not load the file. It may have been moved or deleted.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchUrlAndTrack();
  }, [fullPath, name]);

  const renderContent = () => {
    if (isLoading) {
      return <ActivityIndicator size="large" color={Colors.primary} />;
    }
    if (error) {
      return <Text style={styles.errorText}>{error}</Text>;
    }
    if (!fileUrl) {
      return <Text style={styles.errorText}>File not available.</Text>;
    }

    switch (getFileType(name)) {
      case "image":
        return (
          <Image
            source={{ uri: fileUrl }}
            style={styles.image}
            contentFit="contain"
            transition={300}
          />
        );
      case "document":
        const googleDocsUrl = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(
          fileUrl,
        )}`;
        return (
          <WebView
            source={{ uri: googleDocsUrl }}
            style={styles.webview}
            startInLoadingState={true}
            renderLoading={() => (
              <ActivityIndicator
                size="large"
                color={Colors.primary}
                style={StyleSheet.absoluteFill}
              />
            )}
            onError={() => setError("Document preview is unavailable.")}
          />
        );
      case "browser":
      case "other":
        return (
          <View style={styles.otherFileContainer}>
            <FontAwesome5
              name={getIconForFileType(name)}
              size={80}
              color={Colors.mediumGray}
            />
            <Text style={styles.fileName}>{name}</Text>
            <Text style={styles.unsupportedText}>
              This file can be opened in your web browser.
            </Text>
            <TouchableOpacity
              style={styles.openButton}
              onPress={() => WebBrowser.openBrowserAsync(fileUrl)}
            >
              <Text style={styles.openButtonText}>Open in Browser</Text>
            </TouchableOpacity>
          </View>
        );
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <Stack.Screen
        options={{ title: name, headerTitleStyle: { fontSize: 16 } }}
      />
      <View style={styles.contentContainer}>{renderContent()}</View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  contentContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    fontSize: 16,
    color: Colors.error,
    backgroundColor: Colors.white,
    padding: 20,
    textAlign: "center",
  },
  image: {
    flex: 1,
    width: "100%",
    height: "100%",
    backgroundColor: Colors.text,
  },
  webview: {
    flex: 1,
    width: "100%",
  },
  otherFileContainer: {
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: Colors.background,
    flex: 1,
    width: "100%",
  },
  fileName: {
    fontSize: 20,
    fontWeight: "bold",
    color: Colors.text,
    marginTop: 20,
    textAlign: "center",
  },
  unsupportedText: {
    fontSize: 16,
    color: Colors.textSecondary,
    marginTop: 10,
    textAlign: "center",
    marginBottom: 30,
  },
  openButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 8,
  },
  openButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: "bold",
  },
});

export default FilePreviewScreen;
