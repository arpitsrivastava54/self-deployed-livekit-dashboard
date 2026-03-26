import {
  assertAdminRequest,
  jsonError,
  jsonOk,
  serializeProto,
  serializeProtoList,
} from "@/lib/api-route";
import { getRoomServiceClient } from "@/lib/livekit-room-service";
import { createRoomSchema } from "@/lib/validators/livekit.schema";

export async function GET(request: Request) {
  const denied = assertAdminRequest(request);
  if (denied) return denied;
  try {
    const { searchParams } = new URL(request.url);
    const namesRaw = searchParams.get("names");
    const names = namesRaw
      ? namesRaw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : undefined;
    const client = getRoomServiceClient();
    const rooms = await client.listRooms(names && names.length > 0 ? names : undefined);
    return jsonOk(serializeProtoList(rooms));
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to list rooms";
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
  const parsed = createRoomSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed", 422, parsed.error.issues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
    })));
  }
  const { name, emptyTimeout, departureTimeout, maxParticipants, metadata } = parsed.data;
  try {
    const client = getRoomServiceClient();
    const room = await client.createRoom({
      name,
      emptyTimeout,
      departureTimeout,
      maxParticipants,
      metadata,
    });
    return jsonOk(serializeProto(room), "Room created", 201);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to create room";
    return jsonError(message, 500);
  }
}
