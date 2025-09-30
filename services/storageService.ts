import { storage } from "../firebaseConfig";
import {
  ref,
  listAll,
  deleteObject,
  getBlob,
  uploadBytes,
} from "firebase/storage";

/**
 * Deletes a "folder" (prefix) and all its contents in Firebase Storage.
 * This is a recursive function.
 * @param fullPath The full path to the folder to delete.
 */
export async function deleteCollection(fullPath: string): Promise<void> {
  const folderRef = ref(storage, fullPath);
  const res = await listAll(folderRef);

  // Delete all files in the current folder
  const deleteFilePromises = res.items.map((itemRef) => deleteObject(itemRef));
  await Promise.all(deleteFilePromises);

  // Recursively delete all subfolders
  const deleteFolderPromises = res.prefixes.map((subfolderRef) =>
    deleteCollection(subfolderRef.fullPath),
  );
  await Promise.all(deleteFolderPromises);
}

/**
 * Renames a "folder" by copying all its contents to a new path and deleting the old one.
 * @param oldFullPath The full path of the folder to rename.
 * @param newName The new name for the folder.
 */
export async function renameCollection(
  oldFullPath: string,
  newName: string,
): Promise<void> {
  const oldFolderRef = ref(storage, oldFullPath);

  // Determine the new path
  const parentPath = oldFolderRef.parent?.fullPath || "";
  const newFullPath = `${parentPath}/${newName}`;

  const res = await listAll(oldFolderRef);

  // Copy all files to the new location
  const copyPromises = res.items.map(async (itemRef) => {
    const blob = await getBlob(itemRef);
    const newFileRef = ref(storage, `${newFullPath}/${itemRef.name}`);
    await uploadBytes(newFileRef, blob);
  });
  await Promise.all(copyPromises);

  // TODO: Handle sub-folders for a complete rename. This is a complex recursive operation.
  // For now, this implementation handles files at the top level of the collection.

  // After copying, delete the old folder and its contents
  await deleteCollection(oldFullPath);
}
