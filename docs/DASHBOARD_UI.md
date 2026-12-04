# Overview / dashboard

`/admin` uses `GET /api/v1/admin/dashboard/summary`. Contract: backend `DASHBOARD_API.md`. No body or idempotency header; credentials included and HTTP cache remains `no-store`. TanStack cache is isolated by staff scope and date/demo query, fresh for 15 seconds with manual refresh and stale refetch on focus/mount.

URL filters: optional `dateFrom`, `dateTo` (inclusive YYYY-MM-DD), `includeDemo` (default false). Calendar validation, ordered dates and maximum 93 inclusive days run before submission. Omitted dates use Bangkok today on the backend; a single date stays a single-day request. No backend service is restarted by this frontend change.

The view displays selected-period order totals, financial totals if authorized, daily line charts with an accessible daily table, current work queue, current inventory and low-stock rows, recent orders, top products and generatedAt in Bangkok time. Money is satang, converted to baht only for display. Negative net receipts are supported and never labelled profit.

`permissions.canViewFinancials` is authoritative. Financial cards, chart, daily columns and recent-order amount columns are absent when false. The response parser also strips financial amounts to null for denied access. Legacy today aliases and newCustomersToday are not used as selected-period metrics.

Work-queue groups may overlap and are not summed. Stock/current queue do not change meaning with date filters. Null inventory quantities display untracked, never zero. Low-stock quantities remain SKU/warehouse balances and do not imply no stock in other warehouses.

Confirmed order mutations, inventory adjustments and product creation invalidate `dashboard` as well as existing resources. Overview refresh never changes business records. Tests use local fixtures and cover permission hiding, null stock, empty data, negative receipts, date validation and navigation links.
