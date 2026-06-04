/**
 * @tsi400/box-sdk
 *
 * Shared Box SDK wrapper for TSI products (myLMS, myJarvis, etc.).
 * Provides a unified interface for Box API operations with retry-aware
 * uploads, folder hierarchy helpers, and typed responses.
 *
 * @example
 * ```ts
 * import { initializeBoxClient, uploadFile, createFolder } from '@tsi400/box-sdk';
 *
 * // Initialize the client (usually once at app startup)
 * await initializeBoxClient();
 *
 * // Upload a file
 * const file = await uploadFile('folder123', 'example.pdf', buffer);
 *
 * // Create a folder
 * const folder = await createFolder('parent123', 'New Folder');
 * ```
 */

// Client exports
export {
  initializeBoxClient,
  getBoxClient,
  resetBoxClient,
  isBoxConfigured,
  checkBoxConnection,
  getBoxConfigFromEnv,
  validateBoxConfig,
} from "./client.js";

// File operations
export {
  uploadFile,
  uploadLargeFile,
  uploadFileAuto,
  uploadFileVersion,
  getFileInfo,
  downloadFile,
  getDownloadUrl,
  deleteFile,
  copyFile,
  moveFile,
  renameFile,
  searchFiles,
  fileExistsInFolder,
} from "./files.js";

// Folder operations
export {
  createFolder,
  getFolderInfo,
  getFolderContents,
  deleteFolder,
  copyFolder,
  moveFolder,
  renameFolder,
  findOrCreateFolder,
  ensureFolderPath,
  getFolderPath,
} from "./folders.js";

// Sharing operations
export {
  createFileSharedLink,
  updateFileSharedLink,
  removeFileSharedLink,
  createFolderSharedLink,
  addFolderCollaborator,
  getFolderCollaborators,
  removeCollaborator,
  updateCollaboratorRole,
} from "./sharing.js";

// Type exports
export type {
  BoxConfig,
  BoxFileInfo,
  BoxFolderInfo,
  BoxItem,
  BoxCollaborator,
  BoxUploadResult,
  BoxSharedLinkOptions,
  BoxSearchOptions,
  BoxFolderListOptions,
} from "./types.js";
