import { existsSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { apiRoutes } from "../../src/lib/http/routes";

const versionedRouteHandlers = [
  "admin/products",
  "auth/line/exchange",
  "auth/logout",
  "auth/staff/callback",
  "auth/staff/login",
  "auth/staff/signout",
  "cart",
  "cart/items",
  "cart/items/[itemId]",
  "checkout",
  "content/revalidate",
  "cron/reconcile-payments",
  "cron/release-reservations",
  "health",
  "me",
  "orders/[orderNumber]",
  "webhooks/line",
  "webhooks/payments",
] as const;

describe("API versioning", () => {
  it("exposes application API paths under /api/v1", () => {
    expect(apiRoutes).toEqual({
      adminProducts: "/api/v1/admin/products",
      staffLogin: "/api/v1/auth/staff/login",
      staffSignout: "/api/v1/auth/staff/signout",
    });
  });

  it.each(versionedRouteHandlers)(
    "places %s under the v1 route group",
    (route) => {
      expect(
        existsSync(
          resolve(process.cwd(), "src", "app", "api", "v1", route, "route.ts"),
        ),
      ).toBe(true);
    },
  );

  it.each(versionedRouteHandlers)(
    "does not keep an unversioned %s route",
    (route) => {
      expect(
        existsSync(
          resolve(process.cwd(), "src", "app", "api", route, "route.ts"),
        ),
      ).toBe(false);
    },
  );
});
