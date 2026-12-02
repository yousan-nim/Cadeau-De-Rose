import { NextResponse } from "next/server";

import { canManageProducts } from "@/lib/auth/authorize";
import { getCurrentStaff } from "@/lib/auth/staff-session";
import { apiError } from "@/lib/http/response";
import { CatalogRepositoryError } from "@/modules/catalog/repository";
import { createProductSchema } from "@/modules/catalog/schemas";
import { createProduct } from "@/modules/catalog/service";

const maximumRequestBytes = 65_536;

export async function POST(request: Request) {
  const staff = await getCurrentStaff();

  if (!staff) {
    return apiError(401, "UNAUTHENTICATED", "กรุณาเข้าสู่ระบบอีกครั้ง");
  }

  if (!canManageProducts(staff)) {
    return apiError(403, "FORBIDDEN", "บัญชีนี้ไม่มีสิทธิ์เพิ่มสินค้า");
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > maximumRequestBytes) {
    return apiError(413, "BAD_REQUEST", "Request is too large");
  }

  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return apiError(400, "BAD_REQUEST", "Invalid JSON request");
  }

  const result = createProductSchema.safeParse(payload);

  if (!result.success) {
    return apiError(
      422,
      "VALIDATION_ERROR",
      "กรุณาตรวจสอบข้อมูลสินค้า",
      result.error.flatten().fieldErrors,
    );
  }

  try {
    const productId = await createProduct(result.data);
    return NextResponse.json({ data: { productId } }, { status: 201 });
  } catch (error) {
    if (
      error instanceof CatalogRepositoryError &&
      error.databaseCode === "23505"
    ) {
      return apiError(
        409,
        "CONFLICT",
        "รหัสสินค้า, SKU หรือ slug นี้ถูกใช้งานแล้ว",
      );
    }

    return apiError(500, "INTERNAL_ERROR", "ไม่สามารถบันทึกสินค้าได้");
  }
}
