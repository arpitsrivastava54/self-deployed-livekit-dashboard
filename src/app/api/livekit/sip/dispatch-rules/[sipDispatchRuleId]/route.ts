import { assertAdminRequest, jsonError, jsonOk, serializeProtoList } from "@/lib/api-route";
import { getSipClient } from "@/lib/livekit-sip-client";
import { updateDispatchRuleSchema } from "@/lib/validators/livekit.schema";

interface RouteContext {
  params: Promise<{ sipDispatchRuleId: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const denied = assertAdminRequest(request);
  if (denied) return denied;

  const { sipDispatchRuleId } = await context.params;
  if (!sipDispatchRuleId) {
    return jsonError("Missing sipDispatchRuleId", 400);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const parsed = updateDispatchRuleSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "Validation failed",
      422,
      parsed.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      })),
    );
  }

  try {
    const client = getSipClient();
    const items = await client.listSipDispatchRule({ dispatchRuleIds: [sipDispatchRuleId] });
    const existing = items[0];
    if (!existing) {
      return jsonError("Dispatch rule not found", 404);
    }

    if (parsed.data.name !== undefined) {
      existing.name = parsed.data.name.trim();
    }
    if (parsed.data.metadata !== undefined) {
      existing.metadata = parsed.data.metadata;
    }
    if (parsed.data.trunkIds !== undefined) {
      existing.trunkIds = parsed.data.trunkIds;
    }

    const updated = await client.updateSipDispatchRule(sipDispatchRuleId, existing);
    return jsonOk(serializeProtoList([updated])[0], "Dispatch rule updated");
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to update dispatch rule";
    return jsonError(message, 500);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const denied = assertAdminRequest(request);
  if (denied) return denied;

  const { sipDispatchRuleId } = await context.params;
  if (!sipDispatchRuleId) {
    return jsonError("Missing sipDispatchRuleId", 400);
  }

  try {
    const client = getSipClient();
    const deleted = await client.deleteSipDispatchRule(sipDispatchRuleId);
    return jsonOk(serializeProtoList([deleted])[0], "Dispatch rule deleted");
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to delete dispatch rule";
    return jsonError(message, 500);
  }
}
