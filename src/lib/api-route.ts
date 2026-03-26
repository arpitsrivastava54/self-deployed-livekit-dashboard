import { NextResponse } from "next/server";

import type { ApiResponse } from "@/types/api.types";
import { getAdminDashboardSecret } from "@/config/env";

export function assertAdminRequest(request: Request): NextResponse | null {
  const secret = getAdminDashboardSecret();
  if (!secret) return null;
  const header = request.headers.get("x-admin-secret");
  if (header !== secret) {
    return NextResponse.json(
      {
        success: false,
        statusCode: 401,
        message: "Unauthorized: set x-admin-secret to match ADMIN_DASHBOARD_SECRET",
      },
      { status: 401 },
    );
  }
  return null;
}

export function jsonOk<T>(data: T, message = "OK", status = 200): NextResponse {
  const body: ApiResponse<T> = {
    success: true,
    statusCode: status,
    message,
    data,
  };
  return NextResponse.json(body, { status });
}

export function jsonError(
  message: string,
  status: number,
  errors?: { field: string; message: string }[],
): NextResponse {
  return NextResponse.json(
    {
      success: false,
      statusCode: status,
      message,
      errors,
    },
    { status },
  );
}

export function serializeProto<T>(item: T): unknown {
  if (
    item !== null &&
    typeof item === "object" &&
    "toJson" in item &&
    typeof (item as { toJson: () => unknown }).toJson === "function"
  ) {
    return (item as { toJson: () => unknown }).toJson();
  }
  return item as unknown;
}

export function serializeProtoList<T>(items: T[]): unknown[] {
  return items.map((i) => serializeProto(i));
}
