import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  AdminDetailSkeleton,
  AdminPageSkeleton,
  AdminTableSkeleton,
} from "../../../src/components/admin/admin-skeleton";

describe("admin loading states", () => {
  it("announces loading without rebuilding sidebar or navigation", () => {
    const html = renderToStaticMarkup(<AdminPageSkeleton />);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html).not.toContain("admin-sidebar");
    expect(html).not.toContain("<nav");
  });
  it("renders an independently labelled skeleton for API tables", () => {
    const html = renderToStaticMarkup(
      <AdminTableSkeleton rows={3} label="กำลังโหลดประวัติ" />,
    );
    expect(html).toContain('aria-label="กำลังโหลดประวัติ"');
    expect(html.match(/class="skeleton-table-row"/g)).toHaveLength(3);
  });
  it("provides a loading state for product details", () => {
    expect(renderToStaticMarkup(<AdminDetailSkeleton />)).toContain(
      "กำลังโหลดรายละเอียดสินค้า",
    );
  });
});
