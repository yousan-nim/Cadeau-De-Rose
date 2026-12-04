"use client";
import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type { z } from "zod";
import { useInvalidateAdminData } from "../admin-query-provider";
import {
  OrderCommandError,
  prepareOrderCommand,
  sendOrderCommand,
  type OrderCommand,
} from "@/modules/orders/commands";

export function useOrderCommand<T>({
  url,
  method = "POST",
  schema,
  onSaved,
  onReview,
  onLock,
  stock = false,
}: {
  url: string;
  method?: "POST" | "PATCH";
  schema: z.ZodType<T>;
  onSaved: (result: T) => void;
  onReview?: (message: string) => void;
  onLock?: (locked: boolean) => void;
  stock?: boolean;
}) {
  const invalidate = useInvalidateAdminData();
  const client = useQueryClient();
  const router = useRouter();
  const pending = useRef<OrderCommand | null>(null);
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [error, setError] = useState("");
  async function run(payload?: unknown) {
    if (sending.current) return;
    if (!pending.current) {
      if (payload === undefined) return;
      pending.current = prepareOrderCommand(
        url,
        method,
        payload,
        method === "POST" ? crypto.randomUUID() : undefined,
      );
    }
    sending.current = true;
    setBusy(true);
    onLock?.(true);
    setError("");
    try {
      const result = await sendOrderCommand(pending.current, schema);
      pending.current = null;
      setUncertain(false);
      await invalidate([
        "orders",
        "dashboard",
        "order",
        ...(stock ? ["inventory", "movements", "products", "product"] : []),
      ]);
      onLock?.(false);
      onSaved(result);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "ทำรายการไม่สำเร็จ";
      setError(message);
      const failure = error instanceof OrderCommandError ? error : null;
      if (failure?.status === 401) {
        client.clear();
        router.replace("/admin/login");
      }
      if (failure?.uncertain && method === "POST") {
        setUncertain(true);
      } else {
        pending.current = null;
        setUncertain(false);
        onLock?.(false);
        if (
          failure?.status === 409 ||
          (failure?.uncertain && method === "PATCH")
        ) {
          await invalidate(["orders", "order"]);
          onReview?.(`${message} · โหลดข้อมูลล่าสุดแล้ว กรุณาตรวจสอบก่อนทำรายการใหม่`);
        }
      }
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  return { run, retry: () => run(), busy, uncertain, error, setError };
}

export function OrderCommandFeedback({
  error,
  uncertain,
  retry,
  busy,
}: {
  error: string;
  uncertain: boolean;
  retry: () => Promise<void>;
  busy: boolean;
}) {
  return (
    <>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {uncertain ? (
        <div className="alert">
          <p>ผลรายการยังไม่แน่นอน การลองใหม่จะส่งข้อมูลและรหัสรายการเดิมเพื่อป้องกันทำซ้ำ</p>
          <button
            type="button"
            className="button button-secondary"
            disabled={busy}
            onClick={() => {
              void retry();
            }}
          >
            ยืนยันผลรายการเดิมอีกครั้ง
          </button>
        </div>
      ) : null}
    </>
  );
}
