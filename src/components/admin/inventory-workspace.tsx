"use client";

import Link from "next/link";
import { InventoryModal } from "./inventory-modal";
import { InventoryProductImage } from "./inventory-product-image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import { adminApiRoutes } from "@/lib/http/routes";
import {
  adjustmentSchema,
  adjustmentResponseSchema,
  inventoryListSchema,
  movementListSchema,
  movementTypes,
  type InventoryItem,
  type Adjustment,
} from "@/modules/inventory/schemas";

const movementLabels: Record<string, string> = {
  receive: "รับเข้า",
  adjustment: "ปรับยอด",
  reservation: "จอง",
  release: "คืนยอดจอง",
  sale: "ขาย",
  return: "รับคืน",
};
const quantity = (value: number | null) =>
  value === null ? "ไม่ติดตามสต็อก" : value.toLocaleString("th-TH");
const date = (value: string) =>
  new Intl.DateTimeFormat("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Bangkok",
  }).format(new Date(value));
const problemSchema = z.object({
  detail: z.string().optional(),
  errors: z.array(z.object({ message: z.string() })).optional(),
});

async function errorMessage(response: Response) {
  const parsed = problemSchema.safeParse(
    await response.json().catch(() => null),
  );
  return response.status === 401
    ? "Session หมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง"
    : parsed.success
      ? parsed.data.errors?.map((e) => e.message).join(" • ") ||
        parsed.data.detail ||
        `ทำรายการไม่สำเร็จ (${response.status})`
      : `ทำรายการไม่สำเร็จ (${response.status})`;
}

function useApiList<T>(url: string, schema: z.ZodType<T>, revision: number) {
  const [state, setState] = useState<{
    data?: T;
    error?: string;
    loading: boolean;
    url?: string;
    revision?: number;
  }>({ loading: true });
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(url, {
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(await errorMessage(response));
        const parsed = schema.safeParse(await response.json());
        if (!parsed.success) throw new Error("ข้อมูลที่ได้รับไม่ถูกต้อง กรุณาลองอีกครั้ง");
        if (!controller.signal.aborted)
          setState({ data: parsed.data, loading: false, url, revision });
      } catch (error) {
        if (!controller.signal.aborted)
          setState({
            error: error instanceof Error ? error.message : "เชื่อมต่อระบบไม่สำเร็จ",
            loading: false,
            url,
            revision,
          });
      }
    }
    void load();
    return () => controller.abort();
  }, [url, schema, revision]);
  return state.url === url && state.revision === revision
    ? state
    : { loading: true, data: undefined, error: undefined };
}

function queryFromForm(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  const query = new URLSearchParams({ page: "1", pageSize: "20" });
  for (const [key, value] of new FormData(event.currentTarget)) {
    if (typeof value === "string" && value.trim()) query.set(key, value.trim());
  }
  return query.toString();
}

function Pagination({
  pagination,
  query,
  onChange,
}: {
  pagination: { page: number; totalPages: number; totalItems: number };
  query: string;
  onChange: (query: string) => void;
}) {
  const move = (page: number) => {
    const next = new URLSearchParams(query);
    next.set("page", String(page));
    onChange(next.toString());
  };
  return (
    <nav className="product-pagination" aria-label="เปลี่ยนหน้ารายการ">
      <span>
        {pagination.totalItems.toLocaleString("th-TH")} รายการ · หน้า{" "}
        {pagination.totalPages ? pagination.page : 0} / {pagination.totalPages}
      </span>
      <button
        className="button button-secondary"
        disabled={pagination.page <= 1}
        onClick={() => move(pagination.page - 1)}
      >
        ก่อนหน้า
      </button>
      <button
        className="button button-secondary"
        disabled={pagination.page >= pagination.totalPages}
        onClick={() => move(pagination.page + 1)}
      >
        ถัดไป
      </button>
    </nav>
  );
}

function AdjustmentForm({
  item,
  onSaved,
  onBusy,
}: {
  item: InventoryItem;
  onSaved: () => void;
  onBusy: (busy: boolean) => void;
}) {
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [retry, setRetry] = useState(false);
  const pending = useRef<{ key: string; body: Adjustment } | null>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    if (!pending.current) {
      const fields = new FormData(form);
      const parsed = adjustmentSchema.safeParse({
        locationId: item.locationId,
        quantityDelta: Number(fields.get("quantityDelta")),
        reason: fields.get("reason"),
        reference: fields.get("reference") || null,
      });
      if (!parsed.success) {
        setError(parsed.error.issues.map((e) => e.message).join(" • "));
        return;
      }
      pending.current = { key: crypto.randomUUID(), body: parsed.data };
    }
    const operation = pending.current;
    setSending(true);
    onBusy(true);
    setError("");
    try {
      const response = await fetch(
        `${adminApiRoutes.inventory}/${encodeURIComponent(item.variantId)}/adjustments`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": operation.key,
          },
          body: JSON.stringify(operation.body),
        },
      );
      if (!response.ok) {
        const message = await errorMessage(response);
        if (response.status < 500) {
          pending.current = null;
          setRetry(false);
          onBusy(false);
        }
        throw new Error(message);
      }
      const parsed = adjustmentResponseSchema.safeParse(await response.json());
      if (!parsed.success)
        throw new Error("ยังยืนยันผลไม่ได้ กรุณาลองส่งรายการเดิมอีกครั้ง");
      pending.current = null;
      setRetry(false);
      onBusy(false);
      form.reset();
      onSaved();
    } catch (error) {
      setRetry(pending.current !== null);
      setError(
        error instanceof Error
          ? error.message
          : "การเชื่อมต่อขัดข้อง กรุณาลองส่งรายการเดิมอีกครั้ง",
      );
    } finally {
      setSending(false);
    }
  }
  return (
    <form className="inventory-adjustment" onSubmit={submit}>
      <h3>ปรับสต็อก · {item.locationName}</h3>
      <p className="product-detail-note">
        บวกเพื่อเพิ่ม ลบเพื่อลด เป็นจำนวนชิ้นที่จะเปลี่ยนแปลงจากยอดปัจจุบัน
      </p>
      <fieldset disabled={sending || retry} className="product-form-fieldset">
        <div className="form-grid form-grid-two">
          <div className="form-field">
            <label htmlFor="quantityDelta">จำนวนที่ปรับ *</label>
            <input
              id="quantityDelta"
              name="quantityDelta"
              type="number"
              step="1"
              min="-2147483648"
              max="2147483647"
              placeholder="เช่น 10 หรือ -2"
              required
            />
          </div>
          <div className="form-field">
            <label htmlFor="reference">เลขอ้างอิง</label>
            <input id="reference" name="reference" maxLength={500} />
          </div>
          <div className="form-field form-field-wide">
            <label htmlFor="reason">เหตุผล *</label>
            <textarea
              id="reason"
              name="reason"
              maxLength={500}
              rows={2}
              required
            />
          </div>
        </div>
      </fieldset>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {retry ? (
        <p>ผลยังไม่แน่นอน ปุ่มด้านล่างจะส่งรายการเดิมเพื่อยืนยันโดยไม่ปรับยอดซ้ำ</p>
      ) : null}
      <button
        className="button button-primary"
        disabled={sending}
        type="submit"
      >
        {sending
          ? "กำลังบันทึก…"
          : retry
            ? "ลองส่งรายการเดิมอีกครั้ง"
            : "บันทึกการปรับสต็อก"}
      </button>
    </form>
  );
}

export function MovementHistory({
  item,
  revision,
}: {
  item: { variantId: string; locationId?: string; sku: string };
  revision: number;
}) {
  const [query, setQuery] = useState(
    `page=1&pageSize=20${item.locationId ? `&locationId=${encodeURIComponent(item.locationId)}` : ""}`,
  );
  const state = useApiList(
    `${adminApiRoutes.inventory}/${encodeURIComponent(item.variantId)}/movements?${query}`,
    movementListSchema,
    revision,
  );
  return (
    <section>
      <h3>ประวัติความเคลื่อนไหว</h3>
      <form
        className="inventory-filters"
        onSubmit={(e) => setQuery(queryFromForm(e))}
      >
        {item.locationId ? (
          <input type="hidden" name="locationId" value={item.locationId} />
        ) : null}
        <div className="form-field">
          <label htmlFor="movement-search">เหตุผล / อ้างอิง</label>
          <input id="movement-search" name="search" maxLength={200} />
        </div>
        <div className="form-field">
          <label htmlFor="movement-type">ประเภท</label>
          <select id="movement-type" name="type">
            <option value="">ทั้งหมด</option>
            {movementTypes.map((type) => (
              <option key={type} value={type}>
                {movementLabels[type]}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="movement-from">ตั้งแต่ (RFC3339)</label>
          <input
            id="movement-from"
            name="createdFrom"
            placeholder="2026-12-01T00:00:00+07:00"
          />
        </div>
        <div className="form-field">
          <label htmlFor="movement-to">ถึง (RFC3339)</label>
          <input
            id="movement-to"
            name="createdTo"
            placeholder="2026-12-31T23:59:59+07:00"
          />
        </div>
        <div className="form-field">
          <label htmlFor="movement-sort">เรียงตาม</label>
          <select id="movement-sort" name="sortBy">
            <option value="createdAt">วันเวลา</option>
            <option value="quantityDelta">จำนวน</option>
            <option value="type">ประเภท</option>
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="movement-order">ลำดับ</label>
          <select id="movement-order" name="sortOrder">
            <option value="desc">มากไปน้อย</option>
            <option value="asc">น้อยไปมาก</option>
          </select>
        </div>
        <button className="button button-secondary">กรองประวัติ</button>
      </form>
      {state.loading ? (
        <p role="status">กำลังโหลดประวัติ…</p>
      ) : state.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : state.data ? (
        <>
          {state.data.data.length ? (
            <div className="table-frame">
              <table>
                <caption className="sr-only">ประวัติสต็อก {item.sku}</caption>
                <thead>
                  <tr>
                    <th>วันเวลา</th>
                    <th>ประเภท</th>
                    <th>เพิ่ม / ลด</th>
                    <th>เหตุผล</th>
                    <th>อ้างอิง</th>
                  </tr>
                </thead>
                <tbody>
                  {state.data.data.map((movement) => (
                    <tr key={movement.id}>
                      <td>{date(movement.createdAt)}</td>
                      <td>{movementLabels[movement.type]}</td>
                      <td>
                        {movement.quantityDelta > 0 ? "+" : ""}
                        {movement.quantityDelta.toLocaleString("th-TH")}
                      </td>
                      <td>{movement.reason}</td>
                      <td>{movement.reference || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>ไม่พบประวัติที่ตรงกับตัวกรอง</p>
          )}
          <Pagination
            pagination={state.data.meta.pagination}
            query={query}
            onChange={setQuery}
          />
        </>
      ) : null}
    </section>
  );
}

export function InventoryWorkspace({
  canAdjust,
  storageBaseUrl,
}: {
  canAdjust: boolean;
  storageBaseUrl?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("page=1&pageSize=20");
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState<InventoryItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState("");
  const state = useApiList(
    `${adminApiRoutes.inventory}?${query}`,
    inventoryListSchema,
    revision,
  );
  function saved() {
    setSuccess("ปรับสต็อกเรียบร้อยแล้ว");
    setRevision((v) => v + 1);
    router.refresh();
  }
  return (
    <>
      {success ? (
        <div className="alert alert-success" role="status">
          {success}
        </div>
      ) : null}
      <form
        className="inventory-filters"
        onSubmit={(event) => setQuery(queryFromForm(event))}
      >
        <div className="form-field">
          <label htmlFor="inventory-search">ค้นหา SKU / สินค้า</label>
          <input
            id="inventory-search"
            type="search"
            name="search"
            maxLength={200}
          />
        </div>
        <div className="form-field">
          <label htmlFor="inventory-low">ระดับสต็อก</label>
          <select id="inventory-low" name="isLowStock">
            <option value="">ทั้งหมด</option>
            <option value="true">สต็อกต่ำ</option>
            <option value="false">ไม่ต่ำ</option>
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="inventory-product">รหัสสินค้า (UUID)</label>
          <input
            id="inventory-product"
            name="productId"
            pattern="[0-9a-fA-F-]{36}"
          />
        </div>
        <div className="form-field">
          <label htmlFor="inventory-location">รหัสคลัง (UUID)</label>
          <input
            id="inventory-location"
            name="locationId"
            pattern="[0-9a-fA-F-]{36}"
          />
        </div>
        <div className="form-field">
          <label htmlFor="inventory-sort">เรียงตาม</label>
          <select id="inventory-sort" name="sortBy">
            <option value="sku">SKU</option>
            <option value="quantityAvailable">พร้อมขาย</option>
            <option value="updatedAt">แก้ไขการตั้งค่าล่าสุด</option>
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="inventory-order">ลำดับ</label>
          <select id="inventory-order" name="sortOrder">
            <option value="desc">มากไปน้อย</option>
            <option value="asc">น้อยไปมาก</option>
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="inventory-page-size">รายการต่อหน้า</label>
          <select id="inventory-page-size" name="pageSize" defaultValue="20">
            <option>20</option>
            <option>50</option>
            <option>100</option>
          </select>
        </div>
        <div className="product-filter-actions">
          <button className="button button-primary">ค้นหา</button>
          <button
            className="button button-secondary"
            type="reset"
            onClick={() => setQuery("page=1&pageSize=20")}
          >
            ล้างตัวกรอง
          </button>
        </div>
      </form>
      <div className="product-list-summary">
        <span>แต่ละรายการคือ 1 SKU ใน 1 คลัง · จำนวนเป็นชิ้น</span>
        <button
          className="text-button"
          onClick={() => setRevision((v) => v + 1)}
        >
          โหลดข้อมูลใหม่
        </button>
      </div>
      {state.loading ? (
        <p role="status">กำลังโหลดสต็อก…</p>
      ) : state.error ? (
        <div className="alert alert-error" role="alert">
          {state.error}
          <Link className="text-link" href="/admin/login">
            เข้าสู่ระบบ
          </Link>
        </div>
      ) : state.data ? (
        <>
          {state.data.data.length ? (
            <div className="table-frame">
              <table>
                <caption className="sr-only">ยอดสต็อกแยก SKU และคลัง</caption>
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>คลัง</th>
                    <th>ในคลัง</th>
                    <th>ถูกจอง</th>
                    <th>พร้อมขาย</th>
                    <th>สถานะ</th>
                    <th>การทำงาน</th>
                  </tr>
                </thead>
                <tbody>
                  {state.data.data.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="inventory-product-cell">
                          <InventoryProductImage
                            productId={item.productId}
                            variantId={item.variantId}
                            sku={item.sku}
                            storageBaseUrl={storageBaseUrl}
                            revision={revision}
                          />
                          <Link
                            className="text-link"
                            href={`/admin/products/${item.productId}`}
                          >
                            {item.sku}
                          </Link>
                        </div>
                      </td>
                      <td>{item.locationName}</td>
                      <td>{quantity(item.quantityOnHand)}</td>
                      <td>{quantity(item.quantityReserved)}</td>
                      <td>
                        <strong>{quantity(item.quantityAvailable)}</strong>
                      </td>
                      <td>
                        {!item.trackInventory
                          ? "ไม่ติดตามสต็อก"
                          : item.isLowStock
                            ? "สต็อกต่ำ"
                            : "ปกติ"}
                        <small>
                          เกณฑ์ต่ำ: {item.lowStockThreshold} ·{" "}
                          {item.allowBackorder
                            ? "รับ Backorder"
                            : "ไม่รับ Backorder"}
                        </small>
                      </td>
                      <td>
                        <button
                          className="button button-secondary button-compact"
                          disabled={busy}
                          onClick={() => {
                            setSelected(item);
                            setSuccess("");
                          }}
                        >
                          ประวัติ
                          {canAdjust && item.trackInventory ? " / ปรับสต็อก" : ""}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <section className="empty-state">
              <h2>ไม่พบรายการสต็อก</h2>
              <p>ลองเปลี่ยนคำค้นหาหรือตัวกรอง</p>
            </section>
          )}
          <Pagination
            pagination={state.data.meta.pagination}
            query={query}
            onChange={setQuery}
          />
        </>
      ) : null}
      {selected ? (
        <InventoryModal busy={busy} onClose={() => setSelected(null)}>
          <div className="inventory-selection-heading">
            <div>
              <h2 id="inventory-modal-title">{selected.sku}</h2>
              <p>{selected.locationName}</p>
            </div>
            <button
              className="text-button"
              disabled={busy}
              onClick={() => setSelected(null)}
            >
              ปิด
            </button>
          </div>
          {success ? (
            <div className="alert alert-success" role="status">
              {success}
            </div>
          ) : null}
          {canAdjust && selected.trackInventory ? (
            <AdjustmentForm
              key={selected.id}
              item={selected}
              onSaved={saved}
              onBusy={setBusy}
            />
          ) : null}
          <MovementHistory
            key={selected.id}
            item={selected}
            revision={revision}
          />
        </InventoryModal>
      ) : null}
    </>
  );
}
