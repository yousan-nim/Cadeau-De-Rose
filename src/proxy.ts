import { NextResponse, type NextRequest } from "next/server";

import { adminApiRoutes } from "@/lib/http/routes";

function setCookiesFromAdminApi(source: Response, target: NextResponse) {
  const headers = source.headers as Headers & {
    getSetCookie?: () => string[];
  };
  const cookies =
    headers.getSetCookie?.() ??
    (headers.get("set-cookie")?.split(/,(?=[^;,]+=)/) ?? []);
  cookies.forEach((cookie) => target.headers.append("set-cookie", cookie));
}

function redirectedResponse(destination: URL, source: Response) {
  const response = NextResponse.redirect(destination);
  setCookiesFromAdminApi(source, response);
  return response;
}

export async function proxy(request: NextRequest) {
  const isLoginPage = request.nextUrl.pathname === "/admin/login";
  let sessionResponse: Response;

  try {
    sessionResponse = await fetch(adminApiRoutes.session, {
      cache: "no-store",
      headers: { cookie: request.headers.get("cookie") ?? "" },
    });
  } catch {
    if (isLoginPage) return NextResponse.next();
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isLoginPage && sessionResponse.ok) {
    return redirectedResponse(new URL("/admin", request.url), sessionResponse);
  }

  if (!isLoginPage && !sessionResponse.ok) {
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return redirectedResponse(loginUrl, sessionResponse);
  }

  const response = NextResponse.next({ request });
  setCookiesFromAdminApi(sessionResponse, response);
  return response;
}

export const config = { matcher: ["/admin/:path*"] };
