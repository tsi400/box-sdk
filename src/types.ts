/**
 * Box SDK Types
 *
 * Shared type definitions for Box API operations
 */

export interface BoxConfig {
  clientId: string;
  clientSecret: string;
  enterpriseId: string;
  jwtKeyId: string;
  privateKey: string;
  privateKeyPassphrase: string;
}

export interface BoxFileInfo {
  id: string;
  name: string;
  size?: number;
  type: string;
  createdAt?: string;
  modifiedAt?: string;
  parentId?: string;
  sharedLink?: {
    url: string;
    downloadUrl?: string;
    access?: string;
    permissions?: {
      canDownload?: boolean;
      canPreview?: boolean;
    };
  } | null;
}

export interface BoxFolderInfo {
  id: string;
  name: string;
  type: string;
  parentId?: string;
  itemCount?: number;
  createdAt?: string;
  modifiedAt?: string;
  ownedBy?: {
    id: string;
    name: string;
    login: string;
  };
}

export interface BoxItem {
  id: string;
  name: string;
  type: "file" | "folder";
  size?: number;
  createdAt?: string;
  modifiedAt?: string;
}

export interface BoxCollaborator {
  id: string;
  email?: string;
  name?: string;
  role: "editor" | "viewer" | "co-owner" | "uploader" | "previewer";
  status: "accepted" | "pending" | "rejected";
}

export interface BoxUploadResult {
  id: string;
  name: string;
  size: number;
}

export interface BoxSharedLinkOptions {
  access?: "open" | "company" | "collaborators";
  unsharedAt?: string | null;
  permissions?: {
    canDownload?: boolean;
    canPreview?: boolean;
  };
}

export interface BoxSearchOptions {
  query: string;
  fileExtensions?: string[];
  ancestorFolderIds?: string[];
  limit?: number;
  offset?: number;
}

export interface BoxFolderListOptions {
  limit?: number;
  offset?: number;
  fields?: string[];
}
