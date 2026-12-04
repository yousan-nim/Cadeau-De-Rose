import { z } from "zod";

export type OrderCommand = {
  url: string;
  method: "POST" | "PATCH";
  body: string;
  key?: string;
};
export class OrderCommandError extends Error {
  constructor(
    message: string,
    public readonly uncertain: boolean,
    public readonly status?: number,
  ) {
    super(message);
  }
}

export function prepareOrderCommand(
  url: string,
  method: "POST" | "PATCH",
  payload: unknown,
  key?: string,
): OrderCommand {
  return { url, method, body: JSON.stringify(payload), key };
}

export async function sendOrderCommand<T>(
  command: OrderCommand,
  schema: z.ZodType<T>,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(command.url, {
      method: command.method,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(command.key ? { "Idempotency-Key": command.key } : {}),
      },
      body: command.body,
    });
  } catch {
    throw new OrderCommandError("การเชื่อมต่อขัดข้อง ยังยืนยันผลรายการไม่ได้", true);
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const problem = z
      .object({
        detail: z.string().optional(),
        errors: z.array(z.object({ message: z.string() })).optional(),
      })
      .safeParse(body);
    const message =
      response.status === 409
        ? "ข้อมูลเปลี่ยนแปลงแล้ว กรุณาตรวจข้อมูลล่าสุดก่อนทำรายการใหม่"
        : response.status === 401
          ? "Session หมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง"
          : problem.success
            ? problem.data.errors?.map((e) => e.message).join(" • ") ||
              problem.data.detail
            : undefined;
    throw new OrderCommandError(
      message || `ทำรายการไม่สำเร็จ (${response.status})`,
      response.status >= 500,
      response.status,
    );
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success)
    throw new OrderCommandError("ได้รับผลตอบกลับไม่ครบ ยังยืนยันผลรายการไม่ได้", true);
  return parsed.data;
}
