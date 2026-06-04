/**
 * Box Sharing Operations
 *
 * Provides shared link and collaborator management operations.
 */

import { getBoxClient } from "./client.js";
import type { BoxCollaborator, BoxSharedLinkOptions } from "./types.js";

/**
 * Create or get shared link for a file
 */
export async function createFileSharedLink(
  fileId: string,
  options?: BoxSharedLinkOptions,
): Promise<string> {
  const client = getBoxClient();

  // Try to get existing shared link first
  const file = await client.files.getFileById(fileId, {
    queryParams: {
      fields: ["shared_link"],
    },
  });

  if (file.sharedLink?.url) {
    return file.sharedLink.url;
  }

  // Create new shared link
  const sharedLinkOptions: {
    access: "open" | "company" | "collaborators";
    permissions: { canDownload: boolean; canPreview: boolean };
  } = {
    access: options?.access ?? "open",
    permissions: {
      canDownload: options?.permissions?.canDownload ?? true,
      canPreview: options?.permissions?.canPreview ?? true,
    },
  };

  const updated = await client.sharedLinksFiles.addShareLinkToFile(
    fileId,
    { sharedLink: sharedLinkOptions },
    { fields: "shared_link" },
  );

  return updated.sharedLink!.url!;
}

/**
 * Update shared link settings for a file
 */
export async function updateFileSharedLink(
  fileId: string,
  options: BoxSharedLinkOptions,
): Promise<{
  url: string;
  access?: string;
  unsharedAt?: string | null;
  permissions?: { canDownload?: boolean; canPreview?: boolean };
}> {
  const client = getBoxClient();

  const sharedLinkUpdate: {
    access?: "open" | "company" | "collaborators";
    permissions?: { canDownload: boolean; canPreview: boolean };
  } = {};

  if (options.access) {
    sharedLinkUpdate.access = options.access;
  }

  if (options.permissions) {
    sharedLinkUpdate.permissions = {
      canDownload: options.permissions.canDownload ?? true,
      canPreview: options.permissions.canPreview ?? true,
    };
  }

  const updated = await client.sharedLinksFiles.updateSharedLinkOnFile(
    fileId,
    { sharedLink: sharedLinkUpdate } as never,
    { fields: "shared_link" },
  );

  return {
    url: updated.sharedLink!.url!,
    access: updated.sharedLink?.access,
    unsharedAt:
      (
        updated.sharedLink as { unsharedAt?: { toString(): string } }
      )?.unsharedAt?.toString() ?? null,
    permissions: updated.sharedLink?.permissions
      ? {
          canDownload: updated.sharedLink.permissions.canDownload,
          canPreview: updated.sharedLink.permissions.canPreview,
        }
      : undefined,
  };
}

/**
 * Remove shared link from a file
 */
export async function removeFileSharedLink(fileId: string): Promise<void> {
  const client = getBoxClient();
  await client.sharedLinksFiles.removeSharedLinkFromFile(
    fileId,
    { sharedLink: null as unknown as undefined },
    { fields: "shared_link" },
  );
}

/**
 * Create or get shared link for a folder
 */
export async function createFolderSharedLink(
  folderId: string,
  options?: BoxSharedLinkOptions,
): Promise<string> {
  const client = getBoxClient();

  // Try to get existing shared link first
  const folder = await client.folders.getFolderById(folderId, {
    queryParams: {
      fields: ["shared_link"],
    },
  });

  if (folder.sharedLink?.url) {
    return folder.sharedLink.url;
  }

  // Create new shared link
  const sharedLinkOptions: {
    access: "open" | "company" | "collaborators";
  } = {
    access: options?.access ?? "open",
  };

  const updated = await client.sharedLinksFolders.addShareLinkToFolder(
    folderId,
    { sharedLink: sharedLinkOptions },
    { fields: "shared_link" },
  );

  return updated.sharedLink!.url!;
}

/**
 * Add a collaborator to a folder
 */
export async function addFolderCollaborator(
  folderId: string,
  email: string,
  role: "editor" | "viewer" | "co-owner" | "uploader" | "previewer" = "editor",
): Promise<BoxCollaborator> {
  const client = getBoxClient();

  const collaboration = await client.userCollaborations.createCollaboration({
    item: {
      type: "folder",
      id: folderId,
    },
    accessibleBy: {
      type: "user",
      login: email,
    },
    role: role as "editor" | "viewer" | "co-owner",
  });

  return {
    id: collaboration.id!,
    email:
      collaboration.accessibleBy?.type === "user"
        ? (collaboration.accessibleBy as { login?: string }).login
        : undefined,
    name: (collaboration.accessibleBy as { name?: string })?.name,
    role: collaboration.role as BoxCollaborator["role"],
    status: collaboration.status as BoxCollaborator["status"],
  };
}

/**
 * Get collaborators for a folder
 */
export async function getFolderCollaborators(
  folderId: string,
): Promise<BoxCollaborator[]> {
  const client = getBoxClient();

  const collaborations =
    await client.listCollaborations.getFolderCollaborations(folderId);

  return (collaborations.entries ?? []).map((collab) => ({
    id: collab.id!,
    email:
      collab.accessibleBy?.type === "user"
        ? (collab.accessibleBy as { login?: string }).login
        : undefined,
    name: (collab.accessibleBy as { name?: string })?.name,
    role: collab.role as BoxCollaborator["role"],
    status: collab.status as BoxCollaborator["status"],
  }));
}

/**
 * Remove a collaborator from a folder
 */
export async function removeCollaborator(
  collaborationId: string,
): Promise<void> {
  const client = getBoxClient();
  await client.userCollaborations.deleteCollaborationById(collaborationId);
}

/**
 * Update a collaboration's role
 */
export async function updateCollaboratorRole(
  collaborationId: string,
  role: "editor" | "viewer" | "co-owner" | "uploader" | "previewer",
): Promise<BoxCollaborator> {
  const client = getBoxClient();

  const updated = await client.userCollaborations.updateCollaborationById(
    collaborationId,
    {
      requestBody: {
        role: role as "editor" | "viewer" | "co-owner",
      },
    },
  );

  if (!updated) {
    throw new Error("Failed to update collaboration");
  }

  return {
    id: updated.id ?? collaborationId,
    email:
      updated.accessibleBy?.type === "user"
        ? (updated.accessibleBy as { login?: string }).login
        : undefined,
    name: (updated.accessibleBy as { name?: string })?.name,
    role: (updated.role ?? role) as BoxCollaborator["role"],
    status: (updated.status ?? "accepted") as BoxCollaborator["status"],
  };
}
