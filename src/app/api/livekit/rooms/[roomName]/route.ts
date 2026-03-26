import {
  assertAdminRequest,
  jsonError,
  jsonOk,
  serializeProto,
} from "@/lib/api-route";
import { getRoomServiceClient } from "@/lib/livekit-room-service";
import { updateRoomMetadataSchema } from "@/lib/validators/livekit.schema";

type RouteParams = { params: Promise<{ roomName: string }> };

function decodeRoomName(encoded: string): string {
  try {
    return decodeURIComponent(encoded);
  } catch {
    return encoded;
  }
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const denied = assertAdminRequest(request);
  if (denied) return denied;
  const { roomName: encoded } = await params;
  const roomName = decodeRoomName(encoded);
  if (!roomName) {
    return jsonError("Missing room name", 400);
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }
  const parsed = updateRoomMetadataSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed", 422, parsed.error.issues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
    })));
  }
  try {
    const client = getRoomServiceClient();
    const room = await client.updateRoomMetadata(roomName, parsed.data.metadata);
    return jsonOk(serializeProto(room), "Room metadata updated");
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to update room";
    return jsonError(message, 500);
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const denied = assertAdminRequest(_request);
  if (denied) return denied;
  const { roomName: encoded } = await params;
  const roomName = decodeRoomName(encoded);
  if (!roomName) {
    return jsonError("Missing room name", 400);
  }
  try {
    const client = getRoomServiceClient();
    await client.deleteRoom(roomName);
    return jsonOk({ room: roomName }, "Room deleted");
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to delete room";
    return jsonError(message, 500);
  }
}
