import type { JsonValue } from "@bufbuild/protobuf";
import { SIPOutboundTrunkInfo } from "@livekit/protocol";

import {
  assertAdminRequest,
  jsonError,
  jsonOk,
  serializeProto,
} from "@/lib/api-route";
import { getSipClient } from "@/lib/livekit-sip-client";
import { updateOutboundTrunkSchema } from "@/lib/validators/livekit.schema";

type RouteParams = { params: Promise<{ sipTrunkId: string }> };

export async function PATCH(request: Request, { params }: RouteParams) {
  const denied = assertAdminRequest(request);
  if (denied) return denied;

  const { sipTrunkId } = await params;
  if (!sipTrunkId?.trim()) {
    return jsonError("Missing sipTrunkId", 400);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = updateOutboundTrunkSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed", 422, parsed.error.issues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
    })));
  }

  try {
    const client = getSipClient();
    const items = await client.listSipOutboundTrunk();
    const existing = items.find((t) => t.sipTrunkId === sipTrunkId);
    if (!existing) {
      return jsonError("Outbound trunk not found", 404);
    }

    const base = existing.toJson() as Record<string, unknown>;
    const { name, address, numbers, metadata, authUsername, authPassword } = parsed.data;

    const merged: Record<string, unknown> = {
      ...base,
      name,
      address,
      numbers,
    };

    if (metadata !== undefined) {
      merged.metadata = metadata;
    }
    if (authUsername !== undefined) {
      merged.authUsername = authUsername;
    }

    if (authPassword && authPassword.length > 0) {
      merged.authPassword = authPassword;
    } else if (typeof base.authPassword === "string" && base.authPassword.length > 0) {
      merged.authPassword = base.authPassword;
    }

    const trunk = SIPOutboundTrunkInfo.fromJson(merged as JsonValue, {
      ignoreUnknownFields: true,
    });
    const updated = await client.updateSipOutboundTrunk(sipTrunkId, trunk);
    return jsonOk(serializeProto(updated), "Outbound trunk updated");
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to update outbound trunk";
    return jsonError(message, 500);
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const denied = assertAdminRequest(_request);
  if (denied) return denied;

  const { sipTrunkId } = await params;
  if (!sipTrunkId?.trim()) {
    return jsonError("Missing sipTrunkId", 400);
  }

  try {
    const client = getSipClient();
    const deleted = await client.deleteSipTrunk(sipTrunkId);
    return jsonOk(serializeProto(deleted), "Outbound trunk deleted");
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to delete outbound trunk";
    return jsonError(message, 500);
  }
}
