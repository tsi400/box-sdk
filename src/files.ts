/**
 * Box File Operations
 *
 * Provides file upload, download, delete, and info operations.
 */

import { Readable } from "stream";
import { getBoxClient } from "./client.js";
import type {
  BoxFileInfo,
  BoxUploadResult,
  BoxSearchOptions,
} from "./types.js";

// Box simple upload limit is 50MB; use chunked upload above this threshold
const CHUNKED_UPLOAD_THRESHOLD = 20 * 1024 * 1024; // 20MB (Box recommendation)

/**
 * Upload a file to Box
 */
export async function uploadFile(
  folderId: string,
  fileName: string,
  fileContent: Buffer | Readable
): Promise<BoxUploadResult> {
  const client = getBoxClient();

  // Accept both Buffer and Readable stream (streams needed for files >2GB)
  let fileStream: Readable;
  if (Buffer.isBuffer(fileContent)) {
    fileStream = new Readable();
    fileStream.push(fileContent);
    fileStream.push(null);
  } else {
    fileStream = fileContent;
  }

  try {
    const result = await client.uploads.uploadFile({
      attributes: {
        name: fileName,
        parent: { id: folderId },
      },
      file: fileStream,
      fileFileName: fileName,
    });

    const entry = result.entries?.[0];
    if (!entry) {
      throw new Error("Failed to upload file - no entry returned");
    }

    return {
      id: entry.id,
      name: entry.name ?? fileName,
      size: entry.size ?? 0,
    };
  } catch (error: unknown) {
    // Handle 409 Conflict (file with same name already exists in folder)
    const boxError = error as {
      status?: number;
      context_info?: { conflicts?: { id: string }[] };
    };
    if (boxError.status === 409) {
      const existingId = boxError.context_info?.conflicts?.[0]?.id;
      console.warn(
        `[Box] File "${fileName}" already exists in folder ${folderId}${
          existingId ? ` (id: ${existingId})` : ""
        }, skipping upload`
      );
      return {
        id: existingId ?? "conflict-existing",
        name: fileName,
        size: 0,
      };
    }
    throw error;
  }
}

/**
 * Upload a large file using Box chunked upload API.
 * Handles files of any size by splitting into parts automatically.
 * Use for files > 20MB; for smaller files use uploadFile().
 */
export async function uploadLargeFile(
  folderId: string,
  fileName: string,
  fileStream: Readable,
  fileSize: number
): Promise<BoxUploadResult> {
  const client = getBoxClient();

  const uploaded = await client.chunkedUploads.uploadBigFile(
    fileStream,
    fileName,
    fileSize,
    folderId
  );

  return {
    id: uploaded.id,
    name: uploaded.name ?? fileName,
    size: uploaded.size ?? fileSize,
  };
}

/**
 * Upload a file, automatically choosing simple or chunked upload based on size.
 * If fileSize is provided and exceeds 20MB, uses chunked upload.
 */
export async function uploadFileAuto(
  folderId: string,
  fileName: string,
  fileContent: Buffer | Readable,
  fileSize?: number
): Promise<BoxUploadResult> {
  const size =
    fileSize ?? (Buffer.isBuffer(fileContent) ? fileContent.length : undefined);

  if (size && size > CHUNKED_UPLOAD_THRESHOLD) {
    let stream: Readable;
    if (Buffer.isBuffer(fileContent)) {
      stream = new Readable();
      stream.push(fileContent);
      stream.push(null);
    } else {
      stream = fileContent;
    }
    return uploadLargeFile(folderId, fileName, stream, size);
  }

  return uploadFile(folderId, fileName, fileContent);
}

/**
 * Upload a new version of an existing file
 */
export async function uploadFileVersion(
  fileId: string,
  fileName: string,
  fileContent: Buffer
): Promise<BoxUploadResult> {
  const client = getBoxClient();

  const fileStream = new Readable();
  fileStream.push(fileContent);
  fileStream.push(null);

  const result = await client.uploads.uploadFileVersion(fileId, {
    attributes: {
      name: fileName,
    },
    file: fileStream,
    fileFileName: fileName,
  });

  const entry = result.entries?.[0];
  if (!entry) {
    throw new Error("Failed to upload file version - no entry returned");
  }

  return {
    id: entry.id,
    name: entry.name ?? fileName,
    size: entry.size ?? fileContent.length,
  };
}

/**
 * Get file information
 */
export async function getFileInfo(fileId: string): Promise<BoxFileInfo> {
  const client = getBoxClient();

  const file = await client.files.getFileById(fileId, {
    queryParams: {
      fields: [
        "id",
        "name",
        "type",
        "size",
        "created_at",
        "modified_at",
        "parent",
        "shared_link",
      ],
    },
  });

  return {
    id: file.id,
    name: file.name ?? "",
    size: file.size,
    type: file.type ?? "file",
    createdAt: file.createdAt?.toString(),
    modifiedAt: file.modifiedAt?.toString(),
    parentId: file.parent?.id,
    sharedLink: file.sharedLink
      ? {
          url: file.sharedLink.url ?? "",
          downloadUrl: file.sharedLink.downloadUrl ?? undefined,
          access: file.sharedLink.access,
          permissions: file.sharedLink.permissions
            ? {
                canDownload: file.sharedLink.permissions.canDownload,
                canPreview: file.sharedLink.permissions.canPreview,
              }
            : undefined,
        }
      : null,
  };
}

/**
 * Download file content
 */
export async function downloadFile(fileId: string): Promise<Buffer> {
  const client = getBoxClient();

  const stream = await client.downloads.downloadFile(fileId);

  // Collect all chunks from the stream
  const chunks: Buffer[] = [];
  for await (const chunk of stream as AsyncIterable<Buffer>) {
    chunks.push(chunk);
  }

  return Buffer.concat(chunks);
}

/**
 * Get download URL for a file
 */
export function getDownloadUrl(fileId: string): string {
  return `https://api.box.com/2.0/files/${fileId}/content`;
}

/**
 * Delete a file
 */
export async function deleteFile(fileId: string): Promise<void> {
  const client = getBoxClient();
  await client.files.deleteFileById(fileId);
}

/**
 * Copy a file to another folder
 */
export async function copyFile(
  fileId: string,
  destinationFolderId: string,
  newName?: string
): Promise<BoxFileInfo> {
  const client = getBoxClient();

  const copiedFile = await client.files.copyFile(fileId, {
    parent: { id: destinationFolderId },
    name: newName,
  });

  return {
    id: copiedFile.id,
    name: copiedFile.name ?? "",
    size: copiedFile.size,
    type: copiedFile.type ?? "file",
    createdAt: copiedFile.createdAt?.toString(),
    modifiedAt: copiedFile.modifiedAt?.toString(),
    parentId: copiedFile.parent?.id,
  };
}

/**
 * Move a file to another folder
 */
export async function moveFile(
  fileId: string,
  destinationFolderId: string,
  newName?: string
): Promise<BoxFileInfo> {
  const client = getBoxClient();

  const movedFile = await client.files.updateFileById(fileId, {
    requestBody: {
      parent: { id: destinationFolderId },
      name: newName,
    },
  });

  return {
    id: movedFile.id,
    name: movedFile.name ?? "",
    size: movedFile.size,
    type: movedFile.type ?? "file",
    createdAt: movedFile.createdAt?.toString(),
    modifiedAt: movedFile.modifiedAt?.toString(),
    parentId: movedFile.parent?.id,
  };
}

/**
 * Rename a file
 */
export async function renameFile(
  fileId: string,
  newName: string
): Promise<BoxFileInfo> {
  const client = getBoxClient();

  const renamedFile = await client.files.updateFileById(fileId, {
    requestBody: {
      name: newName,
    },
  });

  return {
    id: renamedFile.id,
    name: renamedFile.name ?? "",
    size: renamedFile.size,
    type: renamedFile.type ?? "file",
    createdAt: renamedFile.createdAt?.toString(),
    modifiedAt: renamedFile.modifiedAt?.toString(),
    parentId: renamedFile.parent?.id,
  };
}

/**
 * Search for files
 */
export async function searchFiles(
  options: BoxSearchOptions
): Promise<BoxFileInfo[]> {
  const client = getBoxClient();

  const results = await client.search.searchForContent({
    query: options.query,
    fields: [
      "id",
      "name",
      "type",
      "size",
      "created_at",
      "modified_at",
      "parent",
      "shared_link",
    ],
    limit: options.limit ?? 50,
    offset: options.offset ?? 0,
    fileExtensions: options.fileExtensions,
    ancestorFolderIds: options.ancestorFolderIds,
  });

  return (results.entries ?? [])
    .filter((item) => "type" in item && item.type === "file")
    .map((file) => {
      const fileData = file as unknown as {
        id: string;
        name?: string;
        size?: number;
        type?: string;
        created_at?: { toString(): string };
        modified_at?: { toString(): string };
        parent?: { id: string };
      };
      return {
        id: fileData.id,
        name: fileData.name ?? "",
        size: fileData.size,
        type: fileData.type ?? "file",
        createdAt: fileData.created_at?.toString(),
        modifiedAt: fileData.modified_at?.toString(),
        parentId: fileData.parent?.id,
      };
    });
}

/**
 * Check if a file exists by name in a folder
 */
export async function fileExistsInFolder(
  folderId: string,
  fileName: string
): Promise<string | null> {
  const client = getBoxClient();

  const items = await client.folders.getFolderItems(folderId, {
    queryParams: {
      fields: ["id", "name", "type"],
      limit: 1000,
    },
  });

  const existingFile = items.entries?.find(
    (item) => item.type === "file" && item.name === fileName
  );

  return existingFile?.id || null;
}
