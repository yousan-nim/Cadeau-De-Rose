export function AdminTableSkeleton({
  rows = 6,
  label = "กำลังโหลดข้อมูล",
}: {
  rows?: number;
  label?: string;
}) {
  return (
    <section
      className="admin-skeleton"
      role="status"
      aria-label={label}
      aria-busy="true"
    >
      <span className="sr-only">{label}</span>
      <div className="skeleton-table" aria-hidden="true">
        <div className="skeleton-table-header">
          {[0, 1, 2, 3].map((column) => (
            <span className="skeleton-block" key={column} />
          ))}
        </div>
        {Array.from({ length: rows }, (_, row) => (
          <div className="skeleton-table-row" key={row}>
            {[0, 1, 2, 3].map((column) => (
              <span className="skeleton-block" key={column} />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

export function AdminDetailSkeleton() {
  return (
    <section
      className="admin-skeleton"
      role="status"
      aria-label="กำลังโหลดรายละเอียดสินค้า"
      aria-busy="true"
    >
      <span className="sr-only">กำลังโหลดรายละเอียดสินค้า</span>
      <div aria-hidden="true">
        <div className="skeleton-block skeleton-title" />
        <div className="skeleton-block skeleton-subtitle" />
        <div className="product-detail-layout">
          {[0, 1].map((item) => (
            <div className="skeleton-panel" key={item}>
              <div className="skeleton-block skeleton-panel-title" />
              {[0, 1, 2, 3, 4].map((line) => (
                <div className="skeleton-block skeleton-line" key={line} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AdminPageSkeleton() {
  return (
    <main className="admin-page">
      <div className="skeleton-page-heading" aria-hidden="true">
        <div className="skeleton-block skeleton-title" />
        <div className="skeleton-block skeleton-subtitle" />
      </div>
      <AdminTableSkeleton label="กำลังเปิดหน้าข้อมูล" />
    </main>
  );
}
