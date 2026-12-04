"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  dashboardQuerySchema,
  dashboardQueryString,
} from "@/modules/dashboard/query";
import { useDashboard } from "@/modules/dashboard/queries";
import { AdminTableSkeleton } from "../admin-skeleton";
import { DashboardView } from "./dashboard-view";

function DashboardFilters({ query }: { query: string | null }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const params = new URLSearchParams(query ?? "");
  return (
    <form
      className="dashboard-filters"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const parsed = dashboardQuerySchema.safeParse({
          dateFrom: form.get("dateFrom") || undefined,
          dateTo: form.get("dateTo") || undefined,
          includeDemo: form.get("includeDemo") === "on",
        });
        if (!parsed.success) {
          setError(
            parsed.error.issues.map((issue) => issue.message).join(" • "),
          );
          return;
        }
        setError("");
        router.push(`/admin?${dashboardQueryString(parsed.data)}`);
      }}
    >
      <div className="form-field">
        <label htmlFor="dashboard-from">วันเริ่มต้น</label>
        <input
          id="dashboard-from"
          type="date"
          name="dateFrom"
          defaultValue={params.get("dateFrom") ?? ""}
        />
        <small>ไม่ระบุวันที่ = วันนี้ตามเวลาไทย</small>
      </div>
      <div className="form-field">
        <label htmlFor="dashboard-to">วันสิ้นสุด (รวมวันนี้)</label>
        <input
          id="dashboard-to"
          type="date"
          name="dateTo"
          defaultValue={params.get("dateTo") ?? ""}
        />
        <small>เลือกได้สูงสุด 93 วัน</small>
      </div>
      <label className="order-checkbox dashboard-demo-toggle">
        <input
          type="checkbox"
          name="includeDemo"
          defaultChecked={params.get("includeDemo") === "true"}
        />
        รวมข้อมูลจำลอง (Seed)
      </label>
      <div className="product-filter-actions">
        <button className="button button-primary">แสดงข้อมูล</button>
        <Link className="button button-secondary" href="/admin">
          วันนี้
        </Link>
      </div>
      {error ? (
        <p className="form-error dashboard-filter-error" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}

export function DashboardContent({
  query,
  displayName,
}: {
  query: string | null;
  displayName: string;
}) {
  const result = useDashboard(query ?? "", query !== null);
  return (
    <main className="admin-page">
      <header className="admin-page-header">
        <div>
          <p className="eyebrow">Overview</p>
          <h1>ภาพรวม</h1>
          <p>สวัสดี {displayName} · สรุปคำสั่งซื้อ การรับเงิน และสต็อก</p>
        </div>
        <button
          type="button"
          className="button button-secondary"
          disabled={query === null || result.isFetching}
          onClick={() => {
            void result.refetch();
          }}
        >
          {result.isFetching && result.data ? "กำลังอัปเดต…" : "โหลดข้อมูลล่าสุด"}
        </button>
      </header>
      <DashboardFilters key={query ?? "invalid"} query={query} />
      {query === null ? (
        <div className="alert alert-error" role="alert">
          ตัวกรองวันที่ไม่ถูกต้อง กรุณาเลือกช่วงใหม่ หรือกดวันนี้
        </div>
      ) : (
        <>
          {result.error ? (
            <div className="alert alert-error" role="alert">
              {result.error.message}
              {result.data ? (
                <span>กำลังแสดงข้อมูลจากการโหลดครั้งก่อน โปรดตรวจเวลาที่สร้างข้อมูล</span>
              ) : null}
              <button
                className="text-button"
                onClick={() => {
                  void result.refetch();
                }}
              >
                ลองใหม่
              </button>
            </div>
          ) : null}
          {result.isPending ? (
            <AdminTableSkeleton label="กำลังโหลดภาพรวม" />
          ) : result.data ? (
            <DashboardView data={result.data} />
          ) : null}
        </>
      )}
    </main>
  );
}
