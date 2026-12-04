# Admin frontend cache

TanStack Query caches data in browser memory. The provider lives at the root layout so it survives client navigation. Server authentication still runs on admin pages; authenticated HTTP reads remain `no-store`. No localStorage persistence or shared server/CDN cache.

Protected pages live under `src/app/admin/(workspace)` with one shared `AdminShell` in its layout. URLs remain `/admin/...`; login stays outside this group. Sidebar and query scope remain mounted during client navigation. The group's loading/error boundaries replace only the workspace content. Tables, product detail and movement history have independent accessible skeletons; cached data remains visible while refetching. Product movement-history code is loaded on demand when opening its modal. Session checks use React `cache` only to deduplicate calls within one server render.

Keys start with `["admin", "<staff user ID>:<role>", resource]` and include product ID, list filters or the history URL. Other account scopes are removed when the admin shell mounts. Login and API read failures with 401 clear the cache; 401 also navigates to login.

| Resource                                     | Fresh for  |
| -------------------------------------------- | ---------- |
| Inventory                                    | 15 seconds |
| Movements                                    | 30 seconds |
| Product list / detail / inventory thumbnails | 15 seconds |
| Category names in product details            | 5 minutes  |
| Overview dashboard (date/demo query)         | 15 seconds |

Product detail includes inventory, so its freshness matches stock. Inactive queries are garbage collected after 5 minutes. Expiry marks data stale; it is not polling. Stale data refetches on mount or browser focus. Reads and mutations do not automatically retry. Adjustment retries retain the existing idempotency key/body.

After stock adjustment invalidate `inventory`, `movements`, `products`, `product` for the current scope. After product creation invalidate `products`, `product`, `inventory`; category saves invalidate `categories`. Active consumers refetch; inactive consumers are marked stale. Manual inventory refresh forces a fetch. Thumbnails lazily load on visibility and share the detail cache, including in-flight requests.

Order mutations, stock adjustments and product creation also invalidate `dashboard`. Overview keys include dates and includeDemo; financial fields obey the API permission flag. See `DASHBOARD_UI.md` for selected-period versus current-state semantics.

Category list/edit/create pages still obtain initial data on the server without caching; only the client category-name lookup uses this cache. Brand and size-guide APIs are not added by this change.

When adding mutations, call `useInvalidateAdminData()` with all affected resources after confirmed success. Other browsers/staff refresh on revisit/focus or manually; no realtime subscription is added.
