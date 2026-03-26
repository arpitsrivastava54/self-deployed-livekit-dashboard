import { EgressClient } from "livekit-server-sdk";

import { getLiveKitServerConfig } from "@/config/env";

export function getEgressClient(): EgressClient {
  const { httpUrl, apiKey, apiSecret } = getLiveKitServerConfig();
  return new EgressClient(httpUrl, apiKey, apiSecret);
}
