import { SIPTransport } from "@livekit/protocol";

import {
  assertAdminRequest,
  jsonError,
  jsonOk,
  serializeProtoList,
} from "@/lib/api-route";
import { getSipClient } from "@/lib/livekit-sip-client";
import { createOutboundTrunkSchema } from "@/lib/validators/livekit.schema";

export async function GET(request: Request) {
  const denied = assertAdminRequest(request);
  if (denied) return denied;
  try {
    const client = getSipClient();
    const items = await client.listSipOutboundTrunk();
    return jsonOk(serializeProtoList(items));
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to list outbound trunks";
    return jsonError(message, 500);
  }
}

export async function POST(request: Request) {
  const denied = assertAdminRequest(request);
  if (denied) return denied;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }
  const parsed = createOutboundTrunkSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed", 422, parsed.error.issues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
    })));
  }
  const { name, address, numbers, metadata, authUsername, authPassword } = parsed.data;
  try {
    const client = getSipClient();
    const trunk = await client.createSipOutboundTrunk(name, address, numbers, {
      transport: SIPTransport.SIP_TRANSPORT_AUTO,
      metadata,
      authUsername,
      authPassword,
    });
    return jsonOk(serializeProtoList([trunk])[0], "Outbound trunk created", 201);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to create outbound trunk";
    return jsonError(message, 500);
  }
}
