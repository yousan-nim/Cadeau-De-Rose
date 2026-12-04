const supported = [
  "search",
  "orderStatus",
  "paymentStatus",
  "fulfillmentStatus",
  "sourceChannel",
  "placedFrom",
  "placedTo",
  "sortBy",
  "sortOrder",
  "page",
  "pageSize",
];
export function orderListQuery(
  params: Record<string, string | string[] | undefined>,
) {
  const query = new URLSearchParams({
    page: "1",
    pageSize: "20",
    sortBy: "createdAt",
    sortOrder: "desc",
  });
  for (const key of supported) {
    const value = params[key];
    if (typeof value === "string" && value.trim()) query.set(key, value.trim());
  }
  query.sort();
  return query.toString();
}
