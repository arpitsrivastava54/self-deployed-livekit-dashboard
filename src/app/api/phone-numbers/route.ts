import { connectMongo } from "@/lib/mongodb";
import { PhoneNumberModel, type PhoneNumberLean } from "@/lib/models/PhoneNumber";
import {
  assertAdminRequest,
  jsonError,
  jsonOk,
} from "@/lib/api-route";
import { createPhoneNumberSchema } from "@/lib/validators/phone-number.schema";

export async function GET(request: Request) {
  const denied = assertAdminRequest(request);
  if (denied) return denied;
  try {
    await connectMongo();
    const items = await PhoneNumberModel.find().sort({ updatedAt: -1 }).lean<PhoneNumberLean[]>();
    const data = items.map((doc) => ({
      id: doc._id.toString(),
      number: doc.number,
      username: doc.username,
      password: doc.password,
      createdAt: doc.createdAt?.toISOString() ?? null,
      updatedAt: doc.updatedAt?.toISOString() ?? null,
    }));
    return jsonOk(data);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to list phone numbers";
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
  const parsed = createPhoneNumberSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed", 422, parsed.error.issues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
    })));
  }
  try {
    await connectMongo();
    const created = await PhoneNumberModel.create(parsed.data);
    const raw = Array.isArray(created) ? created[0] : created;
    const doc = raw as PhoneNumberLean;
    return jsonOk(
      {
        id: doc._id.toString(),
        number: doc.number,
        username: doc.username,
        password: doc.password,
        createdAt: doc.createdAt?.toISOString() ?? null,
        updatedAt: doc.updatedAt?.toISOString() ?? null,
      },
      "Phone number saved",
      201,
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to create phone number";
    return jsonError(message, 500);
  }
}
