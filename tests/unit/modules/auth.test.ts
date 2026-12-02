import { describe, expect, it } from "vitest";

import { canManageProducts } from "../../../src/lib/auth/authorize";
import { staffLoginSchema } from "../../../src/modules/staff/schemas";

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
});
