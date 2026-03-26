import { RoomServiceClient } from "livekit-server-sdk";

import { getLiveKitServerConfig } from "@/config/env";

export function getRoomServiceClient(): RoomServiceClient {
  const { httpUrl, apiKey, apiSecret } = getLiveKitServerConfig();
  return new RoomServiceClient(httpUrl, apiKey, apiSecret);
}
