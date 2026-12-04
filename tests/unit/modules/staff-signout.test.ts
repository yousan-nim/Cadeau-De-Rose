import { afterEach, describe, expect, it, vi } from "vitest";
import { signOutStaff } from "../../../src/lib/auth/staff-signout";

afterEach(() => vi.unstubAllGlobals());

describe("staff signout", () => {
  it("logs out using cookies without following the API's remote redirect", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ type: "opaqueredirect", status: 0, ok: false });
    vi.stubGlobal("fetch", fetchMock);
    await expect(signOutStaff()).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:4001/api/v1/auth/staff/signout",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        redirect: "manual",
        cache: "no-store",
      }),
    );
  });
  it("accepts an already expired session", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 401 })),
    );
    await expect(signOutStaff()).resolves.toBeUndefined();
  });
  it("does not report success when the API rejects logout", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 403 })),
    );
    await expect(signOutStaff()).rejects.toThrow("ออกจากระบบไม่สำเร็จ");
  });
});
