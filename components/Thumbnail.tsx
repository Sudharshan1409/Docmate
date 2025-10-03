import React, { useState, useEffect } from "react";
import { View, StyleSheet, ActivityIndicator } from "react-native";
import { FontAwesome5 } from "@expo/vector-icons";
import { ref, getDownloadURL } from "firebase/storage";
import { storage } from "../firebaseConfig";
import { Colors } from "../constants/Colors";
import { Image } from "expo-image";

interface ThumbnailProps {
  fullPath: string;
  name: string;
  iconSize?: number;
}

const isImageType = (fileName: string): boolean => {
  const extension = fileName.split(".").pop()?.toLowerCase() || "";
  return ["jpg", "jpeg", "png", "gif", "bmp", "webp"].includes(extension);
};

const isPdfType = (fileName: string): boolean => {
  return fileName.split(".").pop()?.toLowerCase() === "pdf";
};

// This helper function remains useful for showing the correct static icon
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

const Thumbnail: React.FC<ThumbnailProps> = ({
  fullPath,
  name,
  iconSize = 24,
}) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRenderable, setIsRenderable] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    const checkFile = async () => {
      // --- MODIFICATION: Reverted logic to ignore video thumbnails ---
      if (isImageType(name)) {
        // For images, the preview URL is the file URL itself.
        setIsRenderable(true);
        try {
          const url = await getDownloadURL(ref(storage, fullPath));
          if (isMounted) setPreviewUrl(url);
        } catch (error) {
          console.error("Error fetching image URL:", error);
          if (isMounted) setPreviewUrl(null);
        }
      } else if (isPdfType(name)) {
        // For PDFs, we still check for a backend-generated thumbnail.
        const parentPath = ref(storage, fullPath).parent?.fullPath || "";
        const previewPath = `${parentPath}/.previews/${name}.png`;
        try {
          const url = await getDownloadURL(ref(storage, previewPath));
          if (isMounted) {
            setPreviewUrl(url);
            setIsRenderable(true); // A thumbnail was found
          }
        } catch (error) {
          // If no thumbnail, we fall back to the icon.
          if (isMounted) setIsRenderable(false);
        }
      } else {
        // For all other files (including videos), just use the static icon.
        if (isMounted) setIsRenderable(false);
      }
      // --- END MODIFICATION ---

      if (isMounted) setIsLoading(false);
    };

    checkFile();

    return () => {
      isMounted = false;
    };
  }, [fullPath, name]);

  if (isLoading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="small" color={Colors.primary} />
      </View>
    );
  }

  // If the file is an image OR has a found thumbnail (for PDF), render the image component
  if (isRenderable && previewUrl) {
    return (
      <Image
        source={{ uri: previewUrl }}
        style={styles.image}
        contentFit="cover"
        transition={300}
      />
    );
  }

  // Otherwise, fall back to the static icon based on file type
  return (
    <FontAwesome5
      name={getIconForFileType(name)}
      solid
      size={iconSize}
      color={Colors.primary}
    />
  );
};

const styles = StyleSheet.create({
  loaderContainer: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  image: {
    width: "100%",
    height: "100%",
  },
});

export default Thumbnail;
