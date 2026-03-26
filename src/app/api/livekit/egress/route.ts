import { EncodedFileOutput, EncodedFileType } from "@livekit/protocol";

import {
  assertAdminRequest,
  jsonError,
  jsonOk,
  serializeProto,
  serializeProtoList,
} from "@/lib/api-route";
import { getEgressClient } from "@/lib/livekit-egress-client";
import { startRoomCompositeEgressSchema } from "@/lib/validators/livekit.schema";

const fileTypeMap: Record<string, EncodedFileType> = {
  DEFAULT_FILETYPE: EncodedFileType.DEFAULT_FILETYPE,
  MP4: EncodedFileType.MP4,
  OGG: EncodedFileType.OGG,
  MP3: EncodedFileType.MP3,
};

function normalizeIntegerString(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value)) return String(Math.trunc(value));
  if (typeof value === "string" && value.trim()) return value.trim();
  return "";
}

function startedAtNsText(value: unknown): string {
  if (value === null || value === undefined) return "0";
  if (typeof value === "object") {
    const maybe = value as { seconds?: unknown; nanos?: unknown };
    const sec = normalizeIntegerString(maybe.seconds);
    const ns = normalizeIntegerString(maybe.nanos);
    if (!sec) return "0";
    const nsPadded = (ns || "0").replace(/^[-+]/, "").padStart(9, "0").slice(0, 9);
    return `${sec.replace(/^[-+]/, "")}${nsPadded}`;
  }

  const raw = normalizeIntegerString(value).replace(/^[-+]/, "");
  if (!raw) return "0";

  // Heuristic for epoch units on numeric timestamps.
  const absLen = raw.startsWith("-") ? raw.length - 1 : raw.length;
  if (absLen >= 18) return raw; // nanoseconds
  if (absLen >= 15) return `${raw}000`; // microseconds -> nanoseconds
  if (absLen >= 12) return `${raw}000000`; // milliseconds -> nanoseconds
  return `${raw}000000000`; // seconds -> nanoseconds
}

function compareNsTextDesc(a: string, b: string): number {
  if (a.length !== b.length) return b.length - a.length;
  if (a === b) return 0;
  return a > b ? -1 : 1;
}

export async function GET(request: Request) {
  const denied = assertAdminRequest(request);
  if (denied) return denied;
  try {
    const { searchParams } = new URL(request.url);
    const roomName = searchParams.get("roomName") ?? undefined;
    const egressId = searchParams.get("egressId") ?? undefined;
    const activeParam = searchParams.get("active");
    const active =
      activeParam === "true" ? true : activeParam === "false" ? false : undefined;
    const statusParam = searchParams.get("status");
    const status =
      statusParam !== null && statusParam.trim() !== "" && Number.isFinite(Number(statusParam))
        ? Number(statusParam)
        : undefined;
    const client = getEgressClient();
    const items = await client.listEgress({
      roomName,
      egressId,
      active      
    });
    const filteredItems =
      status === undefined
        ? items
        : items.filter((item) => {
            const raw = item.status;
            if (typeof raw === "number") return raw === status;
            const n = Number(raw);
            return Number.isFinite(n) && n === status;
          });
    const sortedItems = [...filteredItems].sort((a, b) => {
      const aNs = startedAtNsText((a as { startedAt?: unknown }).startedAt);
      const bNs = startedAtNsText((b as { startedAt?: unknown }).startedAt);
      return compareNsTextDesc(aNs, bNs);
    });
    return jsonOk(serializeProtoList(sortedItems));
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to list egress";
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
  const parsed = startRoomCompositeEgressSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed", 422, parsed.error.issues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
    })));
  }
  const { roomName, filepath, fileType: ft, layout, audioOnly, videoOnly } = parsed.data;
  try {
    const client = getEgressClient();
    const fileType = fileTypeMap[ft ?? "MP4"] ?? EncodedFileType.MP4;
    const output = new EncodedFileOutput({
      filepath,
      fileType,
    });
    const info = await client.startRoomCompositeEgress(roomName, output, {
      layout: layout ?? "",
      audioOnly: audioOnly ?? false,
      videoOnly: videoOnly ?? false,
    });
    return jsonOk(serializeProto(info), "Egress started", 201);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to start egress";
    return jsonError(message, 500);
  }
}
