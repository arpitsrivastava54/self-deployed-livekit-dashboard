import {
  assertAdminRequest,
  jsonError,
  jsonOk,
  serializeProtoList,
} from "@/lib/api-route";
import { getSipClient } from "@/lib/livekit-sip-client";
import { dispatchRuleSchema } from "@/lib/validators/livekit.schema";
import { RoomAgentDispatch, RoomConfiguration } from "livekit-server-sdk";

export async function GET(request: Request) {
  const denied = assertAdminRequest(request);
  if (denied) return denied;
  try {
    const client = getSipClient();
    const items = await client.listSipDispatchRule();
    return jsonOk(serializeProtoList(items));
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to list dispatch rules";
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
  const parsed = dispatchRuleSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed", 422, parsed.error.issues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
    })));
  }
  const d = parsed.data;
  try {
    const client = getSipClient();
    const rule = {
      type: "individual" as const,
      roomPrefix: d.roomPrefix!.trim(),
    };
    const created = await client.createSipDispatchRule(rule, {
      name: d.name,
      metadata: d.metadata,
      trunkIds: d.trunkIds,
      hidePhoneNumber: d.hidePhoneNumber,
      roomConfig: new RoomConfiguration({
        agents:[
          new RoomAgentDispatch({
            agentName:d.agentName
          })
        ]
      })
    });
    return jsonOk(serializeProtoList([created])[0], "Dispatch rule created", 201);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to create dispatch rule";
    return jsonError(message, 500);
  }
}
