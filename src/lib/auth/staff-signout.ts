import { adminApiRoutes } from "@/lib/http/routes";

export async function signOutStaff() {
  // Process the API's expired cookies without following its configured site redirect.
  const response = await fetch(adminApiRoutes.staffSignout, {
    method: "POST",
    credentials: "include",
    cache: "no-store",
    redirect: "manual",
  });
  if (
    response.type !== "opaqueredirect" &&
    !response.ok &&
    response.status !== 401
  ) {
    throw new Error("ออกจากระบบไม่สำเร็จ กรุณาลองอีกครั้ง");
  }
}
