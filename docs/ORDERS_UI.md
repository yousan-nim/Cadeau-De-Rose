# Admin order screens

Contract: backend `docs/ORDERS_API.md`. Routes: `/admin/orders`, `/admin/orders/new`, `/admin/orders/{UUID}`. Displayed order numbers are labels; API paths always use the UUID.

## Implemented endpoints

- GET orders: URL-based search, all documented status/channel/date filters, sorting, page size and pagination. Piece counts and pagination order counts remain distinct.
- GET order detail: API totals in satang converted to baht; items, shipment quantities, addresses, discounts, taxes, notes, history, payments/transactions, refunds/items, shipments/events and cancellation records.
- POST orders: select inventory SKUs from one warehouse, quantities, contacts, locale, optional shipping method, full shipping/billing address and customer note. Backend owns snapshots, money, tax and initial states. Creating draft does not reserve inventory.
- PATCH order: contacts in draft/pending payment; full replacement addresses and customer note in draft. Explicit null clears email/note. Use frozen form-opening version to avoid overwriting concurrent changes.
- POST transitions: next state only; payment/COD and completion eligibility checked in UI, stock/address checks remain backend-authoritative.
- POST cancellations: whole-order cancellation, version and reason required. Block completed/cancelled/fulfilled/active-shipment/unresolved-cancellation cases. Show refund-required follow-up without claiming a refund was executed.
- POST notes: optional customer visibility, session-owned author. Client always supplies an idempotency key.

## Auth and cache

All staff can read. Owner/admin/operations can create, transition and cancel; support can patch and add notes. Server pages check active staff, API enforces roles again. Reads use session cookies, `no-store` HTTP and user-scoped TanStack Query cache (`orders`/`order`, 15-second stale time). Skeletons only replace API content within the persistent admin layout.

All confirmed mutations invalidate order list/detail. Transitions and cancellation also invalidate inventory, movement history and product stock queries. Replayed responses never replace current cached order detail: invalidate and GET fresh state instead.

POST commands keep one immutable serialized body and UUID for manual retry on network failure, malformed success response or server failure. Disable form edits and modal dismissal until resolved. PATCH is never blindly retried after an uncertain outcome: refetch for review. HTTP 409 also refetches and closes the old form for review. No live business mutations are performed by unit tests.

Payment/refund/shipping records are read-only. Their separate mutation APIs remain out of scope while mock. Empty financial arrays indicate no records visible under current permissions, not proof of no payment. Product image storage paths resolve against the public `product-media` bucket.
