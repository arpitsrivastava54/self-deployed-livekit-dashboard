import { livekitUrlToHttpBase } from "@/lib/livekit-server-url";

function optionalEnv(key: string): string | undefined {
  const v = process.env[key];
  return v && v.length > 0 ? v : undefined;
}

/**
 * Server-only LiveKit credentials. Call from Route Handlers / Server Actions only.
 */
export function getLiveKitServerConfig(): {
  apiKey: string;
  apiSecret: string;
  httpUrl: string;
  rawUrl: string;
} {
  const apiKey = optionalEnv("LIVEKIT_API_KEY");
  const apiSecret = optionalEnv("LIVEKIT_API_SECRET");
  const rawUrl = optionalEnv("LIVEKIT_URL");
  if (!apiKey || !apiSecret || !rawUrl) {
    throw new Error(
      "Missing LIVEKIT_API_KEY, LIVEKIT_API_SECRET, or LIVEKIT_URL. Set them in .env (see .env.example).",
    );
  }
  return {
    apiKey,
    apiSecret,
    rawUrl,
    httpUrl: livekitUrlToHttpBase(rawUrl),
  };
}

/** Optional shared secret: when set, `/api/livekit/*` requires matching `x-admin-secret` header. */
export function getAdminDashboardSecret(): string | undefined {
  return optionalEnv("ADMIN_DASHBOARD_SECRET");
}

/** MongoDB connection string (server-only). Used by Mongoose for phone numbers and other app data. */
export function getMongoUri(): string {
  const uri = optionalEnv("MONGODB_URI");
  if (!uri) {
    throw new Error("Missing MONGODB_URI. Set it in .env (see .env.example).");
  }
  return uri;
}
