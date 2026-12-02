import { NextResponse } from "next/server";

import { apiError } from "@/lib/http/response";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { staffLoginSchema } from "@/modules/staff/schemas";

const maximumRequestBytes = 4_096;

export async function POST(request: Request) {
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

  const result = staffLoginSchema.safeParse(payload);

  if (!result.success) {
    return apiError(
      422,
      "VALIDATION_ERROR",
      "กรุณาตรวจสอบอีเมลและรหัสผ่าน",
      result.error.flatten().fieldErrors,
    );
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword(result.data);

  if (error || !data.user) {
    return apiError(401, "UNAUTHENTICATED", "อีเมลหรือรหัสผ่านไม่ถูกต้อง");
  }

  const { data: profile, error: profileError } = await supabase
    .from("staff_profiles")
    .select("display_name, role, status")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (profileError || !profile || profile.status !== "active") {
    await supabase.auth.signOut();
    return apiError(403, "FORBIDDEN", "บัญชีนี้ไม่มีสิทธิ์เข้าหลังบ้าน");
  }

  return NextResponse.json({
    data: { displayName: profile.display_name, role: profile.role },
  });
}
