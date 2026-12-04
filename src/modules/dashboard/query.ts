import { z } from "zod";

export const dashboardQuerySchema = z
  .object({
    dateFrom: z.iso.date().optional(),
    dateTo: z.iso.date().optional(),
    includeDemo: z.boolean().default(false),
  })
  .strict()
  .superRefine((query, context) => {
    const from = query.dateFrom ?? query.dateTo;
    const to = query.dateTo ?? query.dateFrom;
    if (!from || !to) return;
    const days = (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1;
    if (days < 1)
      context.addIssue({
        code: "custom",
        path: ["dateTo"],
        message: "วันเริ่มต้นต้องไม่มากกว่าวันสิ้นสุด",
      });
    if (days > 93)
      context.addIssue({
        code: "custom",
        path: ["dateTo"],
        message: "เลือกช่วงวันที่ได้สูงสุด 93 วัน",
      });
  });

export function dashboardQueryString(
  query: z.infer<typeof dashboardQuerySchema>,
) {
  const params = new URLSearchParams();
  if (query.dateFrom) params.set("dateFrom", query.dateFrom);
  if (query.dateTo) params.set("dateTo", query.dateTo);
  params.set("includeDemo", String(query.includeDemo));
  return params.toString();
}

export function dashboardQueryFromParams(
  params: Record<string, string | string[] | undefined>,
) {
  if ([params.dateFrom, params.dateTo, params.includeDemo].some(Array.isArray))
    return null;
  if (
    params.includeDemo !== undefined &&
    params.includeDemo !== "true" &&
    params.includeDemo !== "false"
  )
    return null;
  const parsed = dashboardQuerySchema.safeParse({
    dateFrom: params.dateFrom || undefined,
    dateTo: params.dateTo || undefined,
    includeDemo: params.includeDemo === "true",
  });
  return parsed.success ? dashboardQueryString(parsed.data) : null;
}
