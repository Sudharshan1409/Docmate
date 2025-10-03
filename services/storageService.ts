import { storage } from "../firebaseConfig";
import {
  ref,
  listAll,
  deleteObject,
  getBlob,
  uploadBytes,
} from "firebase/storage";

interface ItemToTransfer {
  fullPath: string;
  type: "file" | "folder";
}

export async function deleteCollection(fullPath: string): Promise<void> {
  const folderRef = ref(storage, fullPath);
  const res = await listAll(folderRef);
  const deleteFilePromises = res.items.map((itemRef) => deleteObject(itemRef));
  await Promise.all(deleteFilePromises);
  const deleteFolderPromises = res.prefixes.map((subfolderRef) =>
    deleteCollection(subfolderRef.fullPath),
  );
  await Promise.all(deleteFolderPromises);
}

export async function renameFile(
  oldFullPath: string,
  newName: string,
): Promise<void> {
  const oldFileRef = ref(storage, oldFullPath);
  const parentPath = oldFileRef.parent?.fullPath || "";
  const newFullPath = `${parentPath}/${newName}`;
  const newFileRef = ref(storage, newFullPath);

  const blob = await getBlob(oldFileRef);
  await uploadBytes(newFileRef, blob);
  await deleteObject(oldFileRef);
}

async function transferItem(
  sourcePath: string,
  destinationFolderPath: string,
  isCopy: boolean,
): Promise<{ [oldPath: string]: string }> {
  const sourceRef = ref(storage, sourcePath);
  const itemName = sourceRef.name;
  const newDestinationPath = `${destinationFolderPath}/${itemName}`;
  let pathChanges: { [oldPath: string]: string } = {};

  try {
    const blob = await getBlob(sourceRef);
    const newFileRef = ref(storage, newDestinationPath);
    await uploadBytes(newFileRef, blob);
    pathChanges[sourcePath] = newDestinationPath;
    if (!isCopy) {
      await deleteObject(sourceRef);
    }
  } catch (error) {
    const listResult = await listAll(sourceRef);
    pathChanges[sourcePath] = newDestinationPath;
    const transferPromises = listResult.items.map(async (item) => {
      const subChanges = await transferItem(
        item.fullPath,
        newDestinationPath,
        isCopy,
      );
      pathChanges = { ...pathChanges, ...subChanges };
    });
    const folderPromises = listResult.prefixes.map(async (folder) => {
      const subChanges = await transferItem(
        folder.fullPath,
        newDestinationPath,
        isCopy,
      );
      pathChanges = { ...pathChanges, ...subChanges };
    });
    await Promise.all([...transferPromises, ...folderPromises]);
    if (!isCopy) {
      await deleteCollection(sourcePath);
    }
  }
  return pathChanges;
}

export async function moveItems(
  itemsToMove: ItemToTransfer[],
  destinationPath: string,
): Promise<{ [oldPath: string]: string }> {
  let allPathChanges: { [oldPath: string]: string } = {};
  const movePromises = itemsToMove.map(async (item) => {
    const changes = await transferItem(item.fullPath, destinationPath, false);
    allPathChanges = { ...allPathChanges, ...changes };
  });
  await Promise.all(movePromises);
  return allPathChanges;
}

export async function copyItems(
  itemsToCopy: ItemToTransfer[],
  destinationPath: string,
): Promise<void> {
  const copyPromises = itemsToCopy.map((item) =>
    transferItem(item.fullPath, destinationPath, true),
  );
  await Promise.all(copyPromises);
}

export async function renameCollection(
  oldFullPath: string,
  newName: string,
): Promise<void> {
  const oldFolderRef = ref(storage, oldFullPath);
  const parentPath = oldFolderRef.parent?.fullPath || "";
  await moveItems([{ fullPath: oldFullPath, type: "folder" }], parentPath);
  const destinationPath = `${parentPath}/${newName}`;
  await transferItem(oldFullPath, destinationPath, false);
}
