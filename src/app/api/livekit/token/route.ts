import { AccessToken } from "livekit-server-sdk";

import { assertAdminRequest, jsonError, jsonOk } from "@/lib/api-route";
import { getLiveKitServerConfig } from "@/config/env";
import { mintTokenSchema } from "@/lib/validators/livekit.schema";

export async function POST(request: Request) {
  const denied = assertAdminRequest(request);
  if (denied) return denied;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }
  const parsed = mintTokenSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed", 422, parsed.error.issues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
    })));
  }
  const { identity, room, canPublish, canSubscribe, ttl } = parsed.data;
  try {
    const { apiKey, apiSecret } = getLiveKitServerConfig();
    const tokenOpts: { identity: string; ttl?: number | string } = { identity };
    if (ttl !== undefined) tokenOpts.ttl = ttl;
    const at = new AccessToken(apiKey, apiSecret, tokenOpts);
    at.addGrant({
      roomJoin: true,
      room,
      canPublish,
      canSubscribe,
    });
    const jwt = await at.toJwt();
    return jsonOk({ token: jwt, identity, room });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to mint token";
    return jsonError(message, 500);
  }
}
