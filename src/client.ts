/**
 * Box Client
 *
 * Handles Box client initialization with JWT authentication.
 * This is the single source of truth for Box client initialization
 * across all myLMS services.
 */

import { BoxClient, BoxJwtAuth, JwtConfig } from "box-node-sdk";
import type { BoxConfig } from "./types.js";

let boxClient: BoxClient | null = null;
let isInitialized = false;

/**
 * Get Box configuration from environment variables
 */
export function getBoxConfigFromEnv(): BoxConfig {
  const config: BoxConfig = {
    clientId: process.env.BOX_CLIENT_ID || "",
    clientSecret: process.env.BOX_CLIENT_SECRET || "",
    enterpriseId: process.env.BOX_ENTERPRISE_ID || "",
    jwtKeyId: process.env.BOX_JWT_KEY_ID || "",
    privateKey: process.env.BOX_JWT_PRIVATE_KEY || "",
    privateKeyPassphrase: process.env.BOX_JWT_PASSPHRASE || "",
  };

  return config;
}

/**
 * Validate Box configuration
 */
export function validateBoxConfig(config: BoxConfig): string[] {
  const missing: string[] = [];

  if (!config.clientId) missing.push("BOX_CLIENT_ID");
  if (!config.clientSecret) missing.push("BOX_CLIENT_SECRET");
  if (!config.enterpriseId) missing.push("BOX_ENTERPRISE_ID");
  if (!config.jwtKeyId) missing.push("BOX_JWT_KEY_ID");
  if (!config.privateKey) missing.push("BOX_JWT_PRIVATE_KEY");
  if (!config.privateKeyPassphrase) missing.push("BOX_JWT_PASSPHRASE");

  return missing;
}

/**
 * Check if Box is configured via environment variables
 */
export function isBoxConfigured(): boolean {
  const config = getBoxConfigFromEnv();
  return validateBoxConfig(config).length === 0;
}

/**
 * Create JWT configuration from BoxConfig
 */
function createJwtConfig(config: BoxConfig): JwtConfig {
  // Handle private key - it might be base64 encoded or already decoded PEM
  let privateKey = config.privateKey;

  // Only decode if it looks like base64 (doesn't start with -----BEGIN)
  if (!privateKey.startsWith("-----BEGIN")) {
    privateKey = Buffer.from(privateKey, "base64").toString("utf-8");
  }

  return new JwtConfig({
    clientId: config.clientId,
    clientSecret: config.clientSecret,
    jwtKeyId: config.jwtKeyId,
    privateKey: privateKey,
    privateKeyPassphrase: config.privateKeyPassphrase,
    enterpriseId: config.enterpriseId,
  });
}

/**
 * Initialize Box client with JWT authentication
 *
 * @param config - Optional Box configuration. If not provided, reads from environment variables.
 * @returns Initialized BoxClient instance
 * @throws Error if configuration is missing or invalid
 */
export async function initializeBoxClient(
  config?: BoxConfig
): Promise<BoxClient> {
  if (boxClient && isInitialized) {
    return boxClient;
  }

  const boxConfig = config || getBoxConfigFromEnv();
  const missing = validateBoxConfig(boxConfig);

  if (missing.length > 0) {
    throw new Error(`Missing Box configuration: ${missing.join(", ")}`);
  }

  const jwtConfig = createJwtConfig(boxConfig);
  const auth = new BoxJwtAuth({ config: jwtConfig });
  boxClient = new BoxClient({ auth });
  isInitialized = true;

  return boxClient;
}

/**
 * Get the Box client instance
 *
 * @returns BoxClient instance
 * @throws Error if client is not initialized
 */
export function getBoxClient(): BoxClient {
  if (!boxClient) {
    throw new Error(
      "Box client not initialized. Call initializeBoxClient() first."
    );
  }
  return boxClient;
}

/**
 * Reset the Box client (useful for testing)
 */
export function resetBoxClient(): void {
  boxClient = null;
  isInitialized = false;
}

/**
 * Check connection to Box by getting the current user
 */
export async function checkBoxConnection(): Promise<{
  connected: boolean;
  userId?: string;
  userName?: string;
  error?: string;
}> {
  try {
    const client = getBoxClient();
    const user = await client.users.getUserMe();

    return {
      connected: true,
      userId: user.id,
      userName: user.name || undefined,
    };
  } catch (error) {
    return {
      connected: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
