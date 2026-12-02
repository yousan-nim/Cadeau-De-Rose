import "server-only";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { StaffProfile } from "@/modules/staff/types";

export async function getCurrentStaff(): Promise<StaffProfile | null> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("staff_profiles")
    .select("user_id, display_name, role, status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileError || !profile || profile.status !== "active") return null;

  return {
    userId: profile.user_id,
    displayName: profile.display_name,
    role: profile.role,
    status: profile.status,
  };
}
