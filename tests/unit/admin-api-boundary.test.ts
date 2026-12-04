import { existsSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { adminApiRoutes, adminCategoryRoute } from "../../src/lib/http/routes";

describe("admin API boundary", () => {
  it("uses the Rust admin API on local port 4001", () => {
    expect(adminApiRoutes).toEqual({
      health: "http://localhost:4001/api/v1/health",
      session: "http://localhost:4001/api/v1/auth/staff/session",
      staffLogin: "http://localhost:4001/api/v1/auth/staff/login",
      staffSignout: "http://localhost:4001/api/v1/auth/staff/signout",
      products: "http://localhost:4001/api/v1/admin/products",
      categories: "http://localhost:4001/api/v1/admin/categories",
      productMedia: "http://localhost:4001/api/v1/admin/product-media",
      inventory: "http://localhost:4001/api/v1/admin/inventory",
      orders: "http://localhost:4001/api/v1/admin/orders",
      dashboard: "http://localhost:4001/api/v1/admin/dashboard/summary",
    });
  });

  it("builds a safe category detail route", () => {
    expect(adminCategoryRoute("category/id")).toBe(
      "http://localhost:4001/api/v1/admin/categories/category%2Fid",
    );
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
