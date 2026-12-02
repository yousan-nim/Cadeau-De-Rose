import { existsSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { adminApiRoutes } from "../../src/lib/http/routes";

describe("admin API boundary", () => {
  it("uses the Rust admin API on local port 4001", () => {
    expect(adminApiRoutes).toEqual({
      health: "http://localhost:4001/api/v1/health",
      session: "http://localhost:4001/api/v1/auth/staff/session",
      staffLogin: "http://localhost:4001/api/v1/auth/staff/login",
      staffSignout: "http://localhost:4001/api/v1/auth/staff/signout",
      products: "http://localhost:4001/api/v1/admin/products",
      productMedia: "http://localhost:4001/api/v1/admin/product-media",
    });
  });

  it("has a standalone Rust service", () => {
    expect(
      existsSync(resolve(process.cwd(), "services", "admin-api", "Cargo.toml")),
    ).toBe(true);
  });

  it("does not expose API route handlers from Next.js", () => {
    expect(existsSync(resolve(process.cwd(), "src", "app", "api"))).toBe(false);
  });
});
