/**
 * Box Folder Operations
 *
 * Provides folder creation, listing, and management operations.
 */

import { getBoxClient } from "./client.js";
import type { BoxFolderInfo, BoxItem, BoxFolderListOptions } from "./types.js";

/**
 * Create a folder
 */
export async function createFolder(
  parentFolderId: string,
  name: string,
): Promise<BoxFolderInfo> {
  const client = getBoxClient();

  const folder = await client.folders.createFolder({
    name,
    parent: { id: parentFolderId },
  });

  return {
    id: folder.id,
    name: folder.name ?? name,
    type: folder.type ?? "folder",
    parentId: folder.parent?.id,
    itemCount: folder.itemCollection?.totalCount,
  };
}

/**
 * Get folder information
 */
export async function getFolderInfo(folderId: string): Promise<BoxFolderInfo> {
  const client = getBoxClient();

  const folder = await client.folders.getFolderById(folderId, {
    queryParams: {
      fields: [
        "id",
        "name",
        "type",
        "parent",
        "item_collection",
        "created_at",
        "modified_at",
        "owned_by",
      ],
    },
  });

  return {
    id: folder.id,
    name: folder.name ?? "",
    type: folder.type ?? "folder",
    parentId: folder.parent?.id,
    itemCount: folder.itemCollection?.totalCount,
    createdAt: folder.createdAt?.toString(),
    modifiedAt: folder.modifiedAt?.toString(),
    ownedBy: folder.ownedBy
      ? {
          id: folder.ownedBy.id,
          name: folder.ownedBy.name ?? "",
          login: folder.ownedBy.login ?? "",
        }
      : undefined,
  };
}

/**
 * Get folder contents
 */
export async function getFolderContents(
  folderId: string,
  options?: BoxFolderListOptions,
): Promise<{
  items: BoxItem[];
  totalCount: number;
  offset: number;
  limit: number;
}> {
  const client = getBoxClient();

  const defaultFields = [
    "id",
    "name",
    "type",
    "size",
    "created_at",
    "modified_at",
    "parent",
  ];
  const fields = options?.fields || defaultFields;

  const items = await client.folders.getFolderItems(folderId, {
    queryParams: {
      fields,
      limit: options?.limit ?? 100,
      offset: options?.offset ?? 0,
    },
  });

  return {
    items: (items.entries ?? []).map((item) => ({
      id: item.id,
      name: item.name ?? "",
      type: item.type as "file" | "folder",
      size: (item as { size?: number }).size,
      createdAt: (item as { created_at?: string }).created_at,
      modifiedAt: (item as { modified_at?: string }).modified_at,
    })),
    totalCount: items.totalCount ?? 0,
    offset: items.offset ?? 0,
    limit: items.limit ?? 100,
  };
}

/**
 * Delete a folder
 */
export async function deleteFolder(
  folderId: string,
  recursive = true,
): Promise<void> {
  const client = getBoxClient();
  await client.folders.deleteFolderById(folderId, {
    queryParams: { recursive },
  });
}

/**
 * Copy a folder to another location
 */
export async function copyFolder(
  folderId: string,
  destinationFolderId: string,
  newName?: string,
): Promise<BoxFolderInfo> {
  const client = getBoxClient();

  const copiedFolder = await client.folders.copyFolder(folderId, {
    parent: { id: destinationFolderId },
    name: newName,
  });

  return {
    id: copiedFolder.id,
    name: copiedFolder.name ?? "",
    type: copiedFolder.type ?? "folder",
    parentId: copiedFolder.parent?.id,
    itemCount: copiedFolder.itemCollection?.totalCount,
  };
}

/**
 * Move a folder to another location
 */
export async function moveFolder(
  folderId: string,
  destinationFolderId: string,
  newName?: string,
): Promise<BoxFolderInfo> {
  const client = getBoxClient();

  const movedFolder = await client.folders.updateFolderById(folderId, {
    requestBody: {
      parent: { id: destinationFolderId },
      name: newName,
    },
  });

  return {
    id: movedFolder.id,
    name: movedFolder.name ?? "",
    type: movedFolder.type ?? "folder",
    parentId: movedFolder.parent?.id,
  };
}

/**
 * Rename a folder
 */
export async function renameFolder(
  folderId: string,
  newName: string,
): Promise<BoxFolderInfo> {
  const client = getBoxClient();

  const renamedFolder = await client.folders.updateFolderById(folderId, {
    requestBody: {
      name: newName,
    },
  });

  return {
    id: renamedFolder.id,
    name: renamedFolder.name ?? "",
    type: renamedFolder.type ?? "folder",
    parentId: renamedFolder.parent?.id,
  };
}

/**
 * Find or create a folder by name within a parent folder
 */
export async function findOrCreateFolder(
  parentFolderId: string,
  folderName: string,
): Promise<{ id: string; name: string; created: boolean }> {
  const client = getBoxClient();

  // Check if folder already exists
  const items = await client.folders.getFolderItems(parentFolderId, {
    queryParams: {
      fields: ["id", "name", "type"],
      limit: 1000,
    },
  });

  const existingFolder = items.entries?.find(
    (item) => item.type === "folder" && item.name === folderName,
  );

  if (existingFolder) {
    return {
      id: existingFolder.id,
      name: existingFolder.name ?? folderName,
      created: false,
    };
  }

  // Create the folder
  try {
    const newFolder = await client.folders.createFolder({
      name: folderName,
      parent: { id: parentFolderId },
    });

    return {
      id: newFolder.id,
      name: newFolder.name ?? folderName,
      created: true,
    };
  } catch (error: unknown) {
    // Handle race condition where folder was created between check and create
    const errorObj = error as { status?: number };
    if (errorObj.status === 409) {
      // Conflict - folder already exists, fetch it again
      const retryItems = await client.folders.getFolderItems(parentFolderId, {
        queryParams: {
          fields: ["id", "name", "type"],
          limit: 1000,
        },
      });

      const folder = retryItems.entries?.find(
        (item) => item.type === "folder" && item.name === folderName,
      );

      if (folder) {
        return {
          id: folder.id,
          name: folder.name ?? folderName,
          created: false,
        };
      }
    }
    throw error;
  }
}

/**
 * Ensure a folder path exists, creating any missing folders
 * Returns the ID of the final folder in the path
 */
export async function ensureFolderPath(
  rootFolderId: string,
  pathSegments: string[],
): Promise<string> {
  let currentFolderId = rootFolderId;

  for (const segment of pathSegments) {
    const result = await findOrCreateFolder(currentFolderId, segment);
    currentFolderId = result.id;
  }

  return currentFolderId;
}

/**
 * Get folder path as breadcrumbs
 */
export async function getFolderPath(
  folderId: string,
): Promise<Array<{ id: string; name: string }>> {
  const client = getBoxClient();
  const path: Array<{ id: string; name: string }> = [];

  let currentFolderId = folderId;

  // Walk up the tree to build the path
  while (currentFolderId && currentFolderId !== "0") {
    const folder = await client.folders.getFolderById(currentFolderId, {
      queryParams: {
        fields: ["id", "name", "parent"],
      },
    });

    path.unshift({
      id: folder.id,
      name: folder.name ?? "",
    });

    currentFolderId = folder.parent?.id || "";
  }

  return path;
}
