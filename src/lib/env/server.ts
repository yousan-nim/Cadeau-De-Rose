import "server-only";

import { getPublicEnvironment } from "./client";

export function getServerEnvironment() {
  return {
    ...getPublicEnvironment(),
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:4000",
  };
}
