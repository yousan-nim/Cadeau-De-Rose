import { describe, expect, it } from "vitest";
import { formatInventoryTimestamp } from "../../../src/modules/inventory/format";

describe("inventory timestamps", () => {
  it("displays Bangkok time including seconds", () => {
    expect(formatInventoryTimestamp("2026-12-04T08:41:09Z")).toBe(
      "04/12/2026 -- 15:41:09",
    );
  });
  it("uses the Bangkok calendar date when UTC crosses midnight", () => {
    expect(formatInventoryTimestamp("2026-12-31T18:00:00Z")).toBe(
      "01/01/2027 -- 01:00:00",
    );
  });
});
