import { z } from "zod";

export class AdminQueryError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function readAdminQuery<T>(
  url: string,
  parse: (value: unknown) => T,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(url, {
    credentials: "include",
    cache: "no-store",
    signal,
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const problem = z.object({ detail: z.string().optional() }).safeParse(body);
    throw new AdminQueryError(
      response.status,
      response.status === 401
        ? "Session หมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง"
        : response.status === 404
          ? "ไม่พบข้อมูล หรือข้อมูลถูกเก็บถาวรแล้ว"
          : problem.success && problem.data.detail
            ? problem.data.detail
            : "โหลดข้อมูลไม่สำเร็จ กรุณาลองอีกครั้ง",
    );
  }
  try {
    return parse(body);
  } catch {
    throw new Error("ข้อมูลที่ได้รับไม่ถูกต้อง กรุณาลองอีกครั้ง");
  }
}
