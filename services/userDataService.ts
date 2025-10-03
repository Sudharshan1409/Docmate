import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";
import { db, auth } from "../firebaseConfig";

interface UserDataItem {
  name: string;
  fullPath: string;
  type: "file" | "folder";
}

// Fetches the user's data document (recents and favorites)
export const getUserData = async () => {
  const user = auth.currentUser;
  if (!user) return null;

  const userDocRef = doc(db, "userData", user.uid);
  const docSnap = await getDoc(userDocRef);

  if (docSnap.exists()) {
    return docSnap.data();
  } else {
    // If the document doesn't exist, create it with empty arrays
    await setDoc(userDocRef, { recents: [], favorites: [] });
    return { recents: [], favorites: [] };
  }
};

// Adds a file to the user's recents list
export const addToRecents = async (item: UserDataItem) => {
  const user = auth.currentUser;
  if (!user || item.type !== "file") return;

  const userDocRef = doc(db, "userData", user.uid);
  const newRecentItem = {
    ...item,
    viewedAt: new Date(),
  };

  const docSnap = await getDoc(userDocRef);
  if (docSnap.exists()) {
    let recents = docSnap.data().recents || [];
    recents = recents.filter((r: any) => r.fullPath !== item.fullPath);
    recents.unshift(newRecentItem);
    if (recents.length > 20) {
      recents = recents.slice(0, 20);
    }
    await updateDoc(userDocRef, { recents });
  } else {
    await setDoc(userDocRef, { recents: [newRecentItem], favorites: [] });
  }
};

// Adds or removes an item from the user's favorites list
export const toggleFavorite = async (item: UserDataItem) => {
  const user = auth.currentUser;
  if (!user) return;

  const userDocRef = doc(db, "userData", user.uid);
  const docSnap = await getDoc(userDocRef);

  const favoriteItem = {
    name: item.name,
    fullPath: item.fullPath,
    type: item.type,
  };

  if (docSnap.exists()) {
    const favorites = docSnap.data().favorites || [];
    const isFavorited = favorites.some(
      (fav: any) => fav.fullPath === item.fullPath,
    );

    if (isFavorited) {
      const itemToRemove = favorites.find(
        (fav: any) => fav.fullPath === item.fullPath,
      );
      await updateDoc(userDocRef, {
        favorites: arrayRemove(itemToRemove),
      });
    } else {
      await updateDoc(userDocRef, {
        favorites: arrayUnion(favoriteItem),
      });
    }
  } else {
    await setDoc(userDocRef, { recents: [], favorites: [favoriteItem] });
  }
};

// Clears all items from the user's recents list
export const clearRecents = async () => {
  const user = auth.currentUser;
  if (!user) return;

  const userDocRef = doc(db, "userData", user.uid);
  try {
    await updateDoc(userDocRef, {
      recents: [],
    });
  } catch (error) {
    console.error("Error clearing recents:", error);
    throw error;
  }
};

/**
 * Removes any references to a list of paths from recents and favorites.
 * Used when items are deleted.
 * @param pathsToDelete - An array of full paths to remove.
 */
export const deleteUserDataPaths = async (pathsToDelete: string[]) => {
  const user = auth.currentUser;
  if (!user || pathsToDelete.length === 0) return;

  const userDocRef = doc(db, "userData", user.uid);
  const docSnap = await getDoc(userDocRef);

  if (docSnap.exists()) {
    const data = docSnap.data();
    const updatedRecents = (data.recents || []).filter(
      (item: any) =>
        !pathsToDelete.some((path) => item.fullPath.startsWith(path)),
    );
    const updatedFavorites = (data.favorites || []).filter(
      (item: any) =>
        !pathsToDelete.some((path) => item.fullPath.startsWith(path)),
    );

    await updateDoc(userDocRef, {
      recents: updatedRecents,
      favorites: updatedFavorites,
    });
  }
};

/**
 * Updates paths in recents and favorites after a move operation.
 * @param pathUpdateMap - An object mapping old paths to new paths.
 */
export const updateUserDataPaths = async (pathUpdateMap: {
  [oldPath: string]: string;
}) => {
  const user = auth.currentUser;
  if (!user || Object.keys(pathUpdateMap).length === 0) return;

  const userDocRef = doc(db, "userData", user.uid);
  const docSnap = await getDoc(userDocRef);

  if (docSnap.exists()) {
    const data = docSnap.data();
    const update = (items: any[]) => {
      return items.map((item) => {
        for (const oldPath in pathUpdateMap) {
          if (item.fullPath.startsWith(oldPath)) {
            const newPath = item.fullPath.replace(
              oldPath,
              pathUpdateMap[oldPath],
            );
            return {
              ...item,
              fullPath: newPath,
              name: newPath.split("/").pop() || item.name,
            };
          }
        }
        return item;
      });
    };

    const updatedRecents = update(data.recents || []);
    const updatedFavorites = update(data.favorites || []);

    await updateDoc(userDocRef, {
      recents: updatedRecents,
      favorites: updatedFavorites,
    });
  }
};
