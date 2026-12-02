import "server-only";

import { cookies } from "next/headers";

export async function adminApiServerFetch(
  input: string,
  init: RequestInit = {},
) {
  const cookieStore = await cookies();
  const headers = new Headers(init.headers);
  headers.set("cookie", cookieStore.toString());

  return fetch(input, {
    ...init,
    cache: "no-store",
    headers,
  });
}
