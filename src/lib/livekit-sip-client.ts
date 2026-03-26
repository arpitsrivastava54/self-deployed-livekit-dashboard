import { SipClient } from "livekit-server-sdk";

import { getLiveKitServerConfig } from "@/config/env";

export function getSipClient(): SipClient {
  const { httpUrl, apiKey, apiSecret } = getLiveKitServerConfig();
  return new SipClient(httpUrl, apiKey, apiSecret);
}


