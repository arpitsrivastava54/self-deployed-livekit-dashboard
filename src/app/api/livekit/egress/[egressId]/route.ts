import {
  assertAdminRequest,
  jsonError,
  jsonOk,
  serializeProto,
} from "@/lib/api-route";
import { getEgressClient } from "@/lib/livekit-egress-client";

type RouteParams = { params: Promise<{ egressId: string }> };

export async function DELETE(_request: Request, { params }: RouteParams) {
  const denied = assertAdminRequest(_request);
  if (denied) return denied;
  const { egressId } = await params;
  const id = egressId?.trim();
  if (!id) {
    return jsonError("Missing egressId", 400);
  }
  try {
    const client = getEgressClient();
    const info = await client.stopEgress(decodeURIComponent(id));
    return jsonOk(serializeProto(info), "Egress stopped");
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to stop egress";
    return jsonError(message, 500);
  }
}
