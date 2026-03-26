import { Types } from "mongoose";

import { connectMongo } from "@/lib/mongodb";
import { PhoneNumberModel, type PhoneNumberLean } from "@/lib/models/PhoneNumber";
import {
  assertAdminRequest,
  jsonError,
  jsonOk,
} from "@/lib/api-route";
import { updatePhoneNumberSchema } from "@/lib/validators/phone-number.schema";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const denied = assertAdminRequest(request);
  if (denied) return denied;
  const { id } = await context.params;
  if (!Types.ObjectId.isValid(id)) {
    return jsonError("Invalid id", 400);
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }
  const parsed = updatePhoneNumberSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed", 422, parsed.error.issues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
    })));
  }
  try {
    await connectMongo();
    const updated = await PhoneNumberModel.findByIdAndUpdate(id, parsed.data, {
      new: true,
      runValidators: true,
    }).lean<PhoneNumberLean | null>();
    if (!updated) {
      return jsonError("Not found", 404);
    }
    return jsonOk({
      id: updated._id.toString(),
      number: updated.number,
      username: updated.username,
      password: updated.password,
      createdAt: updated.createdAt?.toISOString() ?? null,
      updatedAt: updated.updatedAt?.toISOString() ?? null,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to update phone number";
    return jsonError(message, 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const denied = assertAdminRequest(_request);
  if (denied) return denied;
  const { id } = await context.params;
  if (!Types.ObjectId.isValid(id)) {
    return jsonError("Invalid id", 400);
  }
  try {
    await connectMongo();
    const deleted = await PhoneNumberModel.findByIdAndDelete(id).lean<PhoneNumberLean | null>();
    if (!deleted) {
      return jsonError("Not found", 404);
    }
    return jsonOk({ id: deleted._id.toString() }, "Deleted");
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to delete phone number";
    return jsonError(message, 500);
  }
}
