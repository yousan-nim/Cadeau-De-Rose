import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { getPublicEnvironment } from "@/lib/env/client";
import type { Database } from "@/lib/supabase/database.types";

function redirectWithCookies(destination: URL, source: NextResponse) {
  const response = NextResponse.redirect(destination);

  source.cookies.getAll().forEach((cookie) => response.cookies.set(cookie));
  return response;
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { supabaseUrl, supabasePublishableKey } = getPublicEnvironment();
  const supabase = createServerClient<Database>(
    supabaseUrl,
    supabasePublishableKey,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isLoginPage = request.nextUrl.pathname === "/admin/login";
  let isActiveStaff = false;

  if (user) {
    const { data: profile } = await supabase
      .from("staff_profiles")
      .select("status")
      .eq("user_id", user.id)
      .maybeSingle();

    isActiveStaff = profile?.status === "active";
  }

  if (isLoginPage) {
    return isActiveStaff
      ? redirectWithCookies(new URL("/admin", request.url), response)
      : response;
  }

  if (!isActiveStaff) {
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return redirectWithCookies(loginUrl, response);
  }

  return response;
}

export const config = { matcher: ["/admin/:path*"] };
