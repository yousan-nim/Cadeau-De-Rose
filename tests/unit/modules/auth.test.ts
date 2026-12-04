import { describe, expect, it } from "vitest";

import {
  canManageCategories,
  canManageProducts,
} from "../../../src/lib/auth/authorize";
import {
  staffLoginResponseSchema,
  staffLoginSchema,
} from "../../../src/modules/staff/schemas";

describe("staff authorization", () => {
  it.each(["owner", "admin"] as const)(
    "allows an active %s to manage products",
    (role) => {
      expect(canManageProducts({ role, status: "active" })).toBe(true);
    },
  );

  it("rejects inactive staff even when the role is privileged", () => {
    expect(canManageProducts({ role: "owner", status: "suspended" })).toBe(
      false,
    );
  });

  it.each(["operations", "support", "marketing", "viewer"] as const)(
    "does not allow %s to manage products",
    (role) => {
      expect(canManageProducts({ role, status: "active" })).toBe(false);
    },
  );

  it.each(["owner", "admin", "operations", "support", "marketing"] as const)(
    "allows an active %s to manage categories",
    (role) => {
      expect(canManageCategories({ role, status: "active" })).toBe(true);
    },
  );

  it("does not allow a viewer or inactive staff to manage categories", () => {
    expect(canManageCategories({ role: "viewer", status: "active" })).toBe(
      false,
    );
    expect(canManageCategories({ role: "owner", status: "suspended" })).toBe(
      false,
    );
  });
});

describe("staff login input", () => {
  it("accepts a normalized email and password", () => {
    const result = staffLoginSchema.parse({
      email: "  OWNER@EXAMPLE.COM ",
      password: "secure-password",
    });

    expect(result.email).toBe("owner@example.com");
  });

  it("rejects malformed credentials", () => {
    expect(
      staffLoginSchema.safeParse({ email: "not-an-email", password: "123" })
        .success,
    ).toBe(false);
  });

  it("rejects credentials outside the API limits", () => {
    expect(
      staffLoginSchema.safeParse({
        email: `${"a".repeat(243)}@example.com`,
        password: "password",
      }).success,
    ).toBe(false);
    expect(
      staffLoginSchema.safeParse({
        email: "owner@example.com",
        password: "a".repeat(129),
      }).success,
    ).toBe(false);
  });

  it("rejects unknown request fields", () => {
    expect(
      staffLoginSchema.safeParse({
        email: "owner@example.com",
        password: "password",
        role: "owner",
      }).success,
    ).toBe(false);
  });
});

describe("staff login response", () => {
  it("accepts the profile returned by the Admin API", () => {
    expect(
      staffLoginResponseSchema.parse({
        data: { displayName: "Store Owner", role: "owner" },
      }),
    ).toEqual({
      data: { displayName: "Store Owner", role: "owner" },
    });
  });

  it("rejects a response without a supported staff role", () => {
    expect(
      staffLoginResponseSchema.safeParse({
        data: { displayName: "Store Owner", role: "customer" },
      }).success,
    ).toBe(false);
  });
});
