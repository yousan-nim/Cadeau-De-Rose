# Cadeau De Rose — Admin API Contract

> Status: Proposed contract, version 0.1
>
> Updated: 2026-12-03
>
> Base URL (local): `http://localhost:4001/api/v1`
>
> Scope: Rust Admin API used by the Next.js admin application on `http://localhost:4000`

## 1. Summary

The complete admin roadmap contains **64 API operations**. An operation means one HTTP method plus one path; for example, `GET /products` and `POST /products` count as two operations.

| Domain                       | Operations | Status            |
| ---------------------------- | ---------: | ----------------- |
| System, auth and dashboard   |          5 | 4 implemented     |
| Products, media and variants |         12 | 4 implemented     |
| Inventory                    |          3 | Planned           |
| Orders and fulfillment       |          7 | Planned           |
| Payments and refunds         |          3 | Planned           |
| Shipments                    |          3 | Planned           |
| Customers and CRM            |          8 | Planned           |
| Coupons                      |          5 | Planned           |
| Staff and audit              |          5 | Planned           |
| Settings and integrations    |          5 | Planned           |
| Content                      |          4 | Planned           |
| Campaigns                    |          4 | Planned           |
| **Total**                    |     **64** | **8 implemented** |

Legend:

- `✅` implemented in the Rust service
- `⬜` planned; contract must be reviewed before implementation
- `P0` required for the operational admin MVP
- `P1` implemented after the core sales flow is stable

## 2. Global contract

### 2.1 Authentication

- Authentication uses the HTTP-only cookies issued by the Rust API.
- Browser requests must use `credentials: "include"`.
- Mutating requests (`POST`, `PATCH`, `DELETE`) must include an exact allowed `Origin` header.
- The API must never return Supabase access or refresh tokens in JSON.
- Every protected endpoint requires an active `staff_profiles` row.

### 2.2 Headers

```http
Content-Type: application/json
Origin: http://localhost:4000
Idempotency-Key: <uuid>          # required for payment, refund and irreversible commands
X-Request-Id: <uuid>             # optional; API generates one if absent
```

Image upload is the exception and uses `Content-Type: image/jpeg`, `image/png` or `image/webp` with the raw file as the request body.

### 2.3 Data conventions

| Type            | Contract                                                                     |
| --------------- | ---------------------------------------------------------------------------- |
| IDs             | UUID strings                                                                 |
| Money           | Integer minor units; THB uses satang, e.g. `129000` = ฿1,290.00              |
| Date/time       | ISO 8601 UTC, e.g. `2026-12-03T10:30:00Z`                                    |
| JSON fields     | `camelCase`                                                                  |
| Enum values     | lowercase `snake_case`                                                       |
| Optional values | explicit `null` in responses; omitted fields in `PATCH` mean “do not change” |
| Delete          | normally soft-delete/archive; successful requests return `204 No Content`    |

### 2.4 Success envelopes

Single resource:

```json
{
  "data": {}
}
```

Paginated list:

```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 0,
    "totalPages": 0
  }
}
```

Command result:

```json
{
  "data": {
    "id": "uuid",
    "status": "completed"
  }
}
```

### 2.5 Error envelope

Every JSON error uses one shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "กรุณาตรวจสอบข้อมูล",
    "details": {
      "fieldName": ["ข้อความอธิบายข้อผิดพลาด"]
    },
    "requestId": "uuid"
  }
}
```

`details` is optional. Internal database messages, stack traces, tokens and secrets must never be returned.

| HTTP | Code                | Meaning                                                          |
| ---: | ------------------- | ---------------------------------------------------------------- |
|  400 | `BAD_REQUEST`       | Invalid JSON, query or command                                   |
|  401 | `UNAUTHENTICATED`   | No valid staff session                                           |
|  403 | `FORBIDDEN`         | Authenticated but role is not allowed                            |
|  404 | `NOT_FOUND`         | Resource does not exist or is not visible                        |
|  409 | `CONFLICT`          | Duplicate value, state conflict or version conflict              |
|  413 | `PAYLOAD_TOO_LARGE` | Request or image is too large                                    |
|  422 | `VALIDATION_ERROR`  | Payload is structurally valid JSON but fails business validation |
|  429 | `RATE_LIMITED`      | Too many requests                                                |
|  500 | `INTERNAL_ERROR`    | Unexpected internal error                                        |
|  502 | `UPSTREAM_ERROR`    | Supabase, LINE, payment or shipping provider failed              |

### 2.6 List query contract

All list endpoints accept these common query parameters unless stated otherwise:

```text
page=1
pageSize=20                  # min 1, max 100
search=
sortBy=createdAt
sortOrder=desc              # asc | desc
```

Filters are additional query parameters such as `status`, `createdFrom` and `createdTo`. Unknown query parameters must be rejected with `400 BAD_REQUEST`.

## 3. Shared payload schemas

The schemas below are referenced by the endpoint tables. They describe the minimum stable contract; later fields should be additive and optional.

### 3.1 Staff session

```ts
type StaffRole =
  "owner" | "admin" | "operations" | "support" | "marketing" | "viewer";

type StaffStatus = "invited" | "active" | "suspended";

type StaffProfile = {
  userId: string;
  displayName: string;
  email?: string;
  role: StaffRole;
  status: StaffStatus;
  lastLoginAt?: string | null;
};
```

### 3.2 Pagination

```ts
type Pagination = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
};
```

### 3.3 Catalog

```ts
type ProductStatus = "draft" | "active" | "archived";
type VariantStatus = "active" | "inactive" | "archived";

type LocalizedProduct = {
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
};

type ProductMedia = {
  id: string;
  storagePath: string;
  publicUrl?: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  fileSize: number;
  width: number;
  height: number;
  sortOrder: number;
  isPrimary: boolean;
  thaiAltText: string;
  englishAltText: string;
};

type ProductVariant = {
  id: string;
  productId: string;
  sku: string;
  barcode: string | null;
  status: VariantStatus;
  optionValues: Record<string, string>;
  priceAmount: number;
  compareAtAmount: number | null;
  currency: "THB";
  weightGrams: number | null;
  requiresShipping: boolean;
  updatedAt: string;
};

type ProductSummary = {
  id: string;
  productCode: string;
  internalName: string;
  status: ProductStatus;
  primaryImageUrl: string | null;
  variantCount: number;
  firstSku: string | null;
  minimumPriceAmount: number | null;
  currency: "THB";
  updatedAt: string;
};

type ProductDetail = ProductSummary & {
  productType: string | null;
  publishedAt: string | null;
  thai: LocalizedProduct;
  english: LocalizedProduct;
  media: ProductMedia[];
  variants: ProductVariant[];
  createdAt: string;
  createdBy: string | null;
  updatedBy: string | null;
};
```

### 3.4 Inventory

```ts
type InventoryItem = {
  variantId: string;
  sku: string;
  productName: string;
  locationId: string;
  locationName: string;
  onHand: number;
  reserved: number;
  available: number;
  lowStockThreshold: number;
  isLowStock: boolean;
  updatedAt: string;
};

type InventoryMovement = {
  id: string;
  variantId: string;
  locationId: string;
  type:
    "receive" | "adjustment" | "reservation" | "release" | "sale" | "return";
  quantityDelta: number;
  reason: string;
  referenceType: string | null;
  referenceId: string | null;
  createdBy: string | null;
  createdAt: string;
};
```

### 3.5 Orders, payments and shipping

```ts
type OrderStatus =
  "draft" | "pending_payment" | "confirmed" | "completed" | "cancelled";
type PaymentStatus =
  | "unpaid"
  | "pending"
  | "paid"
  | "partially_refunded"
  | "refunded"
  | "failed"
  | "expired";
type FulfillmentStatus =
  | "unfulfilled"
  | "preparing"
  | "partially_shipped"
  | "shipped"
  | "delivered"
  | "cancelled";

type OrderSummary = {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  totalAmount: number;
  currency: "THB";
  sourceChannel: "line" | "instagram" | "tiktok" | "direct" | "admin";
  placedAt: string | null;
  updatedAt: string;
};

type OrderDetail = OrderSummary & {
  items: Array<{
    id: string;
    variantId: string;
    sku: string;
    name: string;
    quantity: number;
    unitPriceAmount: number;
    lineTotalAmount: number;
  }>;
  shippingAddress: AddressSnapshot;
  billingAddress: AddressSnapshot | null;
  subtotalAmount: number;
  discountAmount: number;
  shippingAmount: number;
  taxAmount: number;
  contactEmail: string | null;
  contactPhone: string;
  payments: Payment[];
  fulfillments: Fulfillment[];
  shipments: Shipment[];
  notes: OrderNote[];
  createdAt: string;
};

type AddressSnapshot = {
  recipientName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  subdistrict: string;
  district: string;
  province: string;
  postalCode: string;
  countryCode: "TH";
};

type Fulfillment = {
  id: string;
  orderId: string;
  status: FulfillmentStatus;
  items: Array<{ orderItemId: string; quantity: number }>;
  note: string | null;
  createdAt: string;
  updatedAt: string;
};

type Payment = {
  id: string;
  orderId: string;
  provider: string;
  providerReference: string | null;
  status: PaymentStatus;
  amount: number;
  refundedAmount: number;
  currency: "THB";
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
};

type Refund = {
  id: string;
  paymentId: string;
  amount: number;
  reason: string;
  status: "pending" | "succeeded" | "failed";
  providerReference: string | null;
  createdAt: string;
};

type Shipment = {
  id: string;
  orderId: string;
  fulfillmentId: string | null;
  carrier: string;
  serviceName: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  status: "pending" | "ready" | "shipped" | "delivered" | "cancelled";
  shippedAt: string | null;
  deliveredAt: string | null;
  updatedAt: string;
};

type OrderNote = {
  id: string;
  orderId: string;
  body: string;
  isCustomerVisible: boolean;
  createdBy: string;
  createdAt: string;
};
```

### 3.6 Customers and CRM

```ts
type CustomerStatus = "active" | "blocked" | "anonymized";

type CustomerSummary = {
  id: string;
  status: CustomerStatus;
  displayName: string;
  email: string | null;
  phone: string | null;
  preferredLocale: "th" | "en";
  source: string;
  lineFriendStatus: "friend" | "unfollowed" | "unknown";
  orderCount: number;
  totalSpentAmount: number;
  lastSeenAt: string | null;
  createdAt: string;
};

type CustomerDetail = CustomerSummary & {
  identities: Array<{
    provider: string;
    providerUserIdMasked: string;
    displayName: string | null;
    pictureUrl: string | null;
    verifiedAt: string;
  }>;
  addresses: AddressSnapshot[];
  tags: CustomerTag[];
  notes: CustomerNote[];
  consents: Array<{
    purpose: string;
    status: "granted" | "withdrawn" | "not_asked";
    decidedAt: string;
  }>;
};

type CustomerNote = {
  id: string;
  customerId: string;
  body: string;
  createdBy: string;
  createdAt: string;
};

type CustomerTag = {
  id: string;
  name: string;
  color: string | null;
};

type TimelineEvent = {
  id: string;
  type: string;
  title: string;
  description: string | null;
  occurredAt: string;
  metadata: Record<string, unknown>;
};
```

### 3.7 Coupons, staff and settings

```ts
type Coupon = {
  id: string;
  code: string;
  status: "draft" | "active" | "paused" | "expired";
  discountType: "percentage" | "fixed_amount" | "free_shipping";
  value: number;
  minimumSubtotal: number | null;
  maximumDiscount: number | null;
  usageLimit: number | null;
  perCustomerLimit: number | null;
  usageCount: number;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
  updatedAt: string;
};

type AuditLog = {
  id: string;
  actorUserId: string | null;
  actorDisplayName: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  requestId: string | null;
  createdAt: string;
};

type AdminSettings = {
  line: {
    isConfigured: boolean;
    channelIdMasked: string | null;
    updatedAt: string | null;
  };
  payments: {
    isConfigured: boolean;
    provider: string | null;
    mode: "test" | "live";
    updatedAt: string | null;
  };
  shipping: {
    freeShippingThreshold: number | null;
    defaultMethodId: string | null;
    updatedAt: string | null;
  };
};
```

### 3.8 Content and campaigns

```ts
type ContentPage = {
  id: string;
  key: string;
  status: "draft" | "published" | "archived";
  thai: {
    title: string;
    slug: string;
    body: string;
    seoTitle: string;
    seoDescription: string;
  };
  english: {
    title: string;
    slug: string;
    body: string;
    seoTitle: string;
    seoDescription: string;
  };
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

type Campaign = {
  id: string;
  name: string;
  channel: "line";
  status: "draft" | "scheduled" | "sending" | "sent" | "cancelled";
  audience: { tagIds: string[]; locale?: "th" | "en" };
  message: { type: "text"; text: string };
  scheduledAt: string | null;
  sentCount: number;
  failedCount: number;
  createdAt: string;
  updatedAt: string;
};
```

## 4. Endpoint contracts

### 4.1 System, authentication and dashboard — 5 operations

|   # | Status | Method and path                | Request                                     | Success response                                                                                                                                             |
| --: | ------ | ------------------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
|   1 | ✅ P0  | `GET /health`                  | No payload                                  | `200 { data: { status: "ok", service: "admin-api" } }` — current implementation returns the same fields without the outer `data`; normalize before v1 freeze |
|   2 | ✅ P0  | `POST /auth/staff/login`       | Body `{ email: string, password: string }`  | `200 { data: StaffProfile }` plus HTTP-only access/refresh cookies                                                                                           |
|   3 | ✅ P0  | `GET /auth/staff/session`      | No payload; cookies required                | `200 { data: StaffProfile }`; may rotate cookies                                                                                                             |
|   4 | ✅ P0  | `POST /auth/staff/signout`     | No JSON body; cookies and `Origin` required | `303` redirect to `/admin/login` and clear cookies                                                                                                           |
|   5 | ⬜ P0  | `GET /admin/dashboard/summary` | Query `from?: date`, `to?: date`            | `200 { data: DashboardSummary }`                                                                                                                             |

```ts
type DashboardSummary = {
  ordersToday: number;
  revenueTodayAmount: number;
  pendingPaymentOrders: number;
  unfulfilledOrders: number;
  lowStockVariants: number;
  newCustomersToday: number;
  recentOrders: OrderSummary[];
};
```

Login validation:

- `email`: valid email, maximum 254 characters
- `password`: 6–128 characters
- repeated failed attempts must be rate-limited
- failure always returns a generic authentication message

### 4.2 Products, media and variants — 12 operations

|   # | Status | Method and path                                   | Request                                                                      | Success response                                                                                                               |
| --: | ------ | ------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
|   6 | ✅ P0  | `GET /admin/products`                             | Query: common list + `status?`, `productType?`, `updatedFrom?`, `updatedTo?` | `200 { data: ProductSummary[], pagination: Pagination }`; current implementation omits pagination and should add it compatibly |
|   7 | ✅ P0  | `POST /admin/products`                            | Body: `CreateProductRequest`                                                 | `201 { data: { productId: string } }`                                                                                          |
|   8 | ⬜ P0  | `GET /admin/products/{productId}`                 | Path UUID                                                                    | `200 { data: ProductDetail }`                                                                                                  |
|   9 | ⬜ P0  | `PATCH /admin/products/{productId}`               | Body: `UpdateProductRequest`                                                 | `200 { data: ProductDetail }`                                                                                                  |
|  10 | ⬜ P0  | `DELETE /admin/products/{productId}`              | Query `mode=archive` only                                                    | `204 No Content`; active products become archived, never hard-deleted                                                          |
|  11 | ⬜ P1  | `POST /admin/products/{productId}/duplicate`      | Body `{ productCode: string, internalName: string, copyMedia: boolean }`     | `201 { data: { productId: string } }`                                                                                          |
|  12 | ✅ P0  | `POST /admin/product-media/{productId}/{mediaId}` | Raw image bytes; image `Content-Type`; max 8 MB                              | `201 { data: UploadedMedia }`                                                                                                  |
|  13 | ✅ P0  | `DELETE /admin/product-media`                     | Body `{ storagePaths: string[] }`, max 10                                    | `204 No Content`                                                                                                               |
|  14 | ⬜ P0  | `PATCH /admin/products/{productId}/media`         | Body `{ media: MediaUpdate[] }`                                              | `200 { data: ProductMedia[] }`                                                                                                 |
|  15 | ⬜ P0  | `POST /admin/products/{productId}/variants`       | Body: `CreateVariantRequest`                                                 | `201 { data: ProductVariant }`                                                                                                 |
|  16 | ⬜ P0  | `PATCH /admin/variants/{variantId}`               | Body: `UpdateVariantRequest`                                                 | `200 { data: ProductVariant }`                                                                                                 |
|  17 | ⬜ P0  | `DELETE /admin/variants/{variantId}`              | No body                                                                      | `204 No Content`; variant becomes archived if referenced by an order                                                           |

```ts
type CreateProductRequest = {
  productId: string;
  productCode: string;
  internalName: string;
  productType: string;
  status: "draft" | "active";
  sku: string;
  priceBaht: string; // existing browser contract, e.g. "1290.50"
  thai: LocalizedProduct;
  english: LocalizedProduct;
  media: Array<{
    id: string;
    storagePath: string;
    mimeType: "image/jpeg" | "image/png" | "image/webp";
    fileSize: number;
    width: number;
    height: number;
    thaiAltText: string;
    englishAltText: string;
  }>;
};

type UpdateProductRequest = Partial<{
  productCode: string;
  internalName: string;
  productType: string | null;
  status: ProductStatus;
  thai: Partial<LocalizedProduct>;
  english: Partial<LocalizedProduct>;
}> & { expectedUpdatedAt: string };

type UploadedMedia = {
  id: string;
  storagePath: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  fileSize: number;
  width: number;
  height: number;
};

type MediaUpdate = {
  id: string;
  sortOrder: number;
  isPrimary: boolean;
  thaiAltText: string;
  englishAltText: string;
};

type CreateVariantRequest = {
  sku: string;
  barcode?: string | null;
  status: VariantStatus;
  optionValues: Record<string, string>;
  priceAmount: number;
  compareAtAmount?: number | null;
  weightGrams?: number | null;
  requiresShipping: boolean;
};

type UpdateVariantRequest = Partial<CreateVariantRequest> & {
  expectedUpdatedAt: string;
};
```

### 4.3 Inventory — 3 operations

|   # | Status | Method and path                                 | Request                                                                   | Success response                                                          |
| --: | ------ | ----------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
|  18 | ⬜ P0  | `GET /admin/inventory`                          | Query: common list + `locationId?`, `isLowStock?`, `productId?`           | `200 { data: InventoryItem[], pagination: Pagination }`                   |
|  19 | ⬜ P0  | `GET /admin/inventory/{variantId}/movements`    | Query: common list + `locationId?`, `type?`, `createdFrom?`, `createdTo?` | `200 { data: InventoryMovement[], pagination: Pagination }`               |
|  20 | ⬜ P0  | `POST /admin/inventory/{variantId}/adjustments` | Body: `InventoryAdjustmentRequest`; `Idempotency-Key` required            | `201 { data: { movement: InventoryMovement, inventory: InventoryItem } }` |

```ts
type InventoryAdjustmentRequest = {
  locationId: string;
  quantityDelta: number; // non-zero signed integer
  reason: string; // 1–500 characters
  reference?: string | null;
};
```

Inventory is append-only: the API writes a movement and derives the balance; it must not overwrite stock without a movement record.

### 4.4 Orders and fulfillment — 7 operations

|   # | Status | Method and path                              | Request                                                                                                                   | Success response                                                                   |
| --: | ------ | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
|  21 | ⬜ P0  | `GET /admin/orders`                          | Query: common list + `orderStatus?`, `paymentStatus?`, `fulfillmentStatus?`, `sourceChannel?`, `placedFrom?`, `placedTo?` | `200 { data: OrderSummary[], pagination: Pagination }`                             |
|  22 | ⬜ P0  | `GET /admin/orders/{orderId}`                | Path UUID                                                                                                                 | `200 { data: OrderDetail }`                                                        |
|  23 | ⬜ P0  | `PATCH /admin/orders/{orderId}`              | Body `UpdateOrderRequest`                                                                                                 | `200 { data: OrderDetail }`                                                        |
|  24 | ⬜ P0  | `POST /admin/orders/{orderId}/cancellations` | Body `{ reason: string, releaseInventory: true }`; `Idempotency-Key` required                                             | `201 { data: { orderId: string, orderStatus: "cancelled", cancelledAt: string } }` |
|  25 | ⬜ P0  | `POST /admin/orders/{orderId}/fulfillments`  | Body `CreateFulfillmentRequest`; `Idempotency-Key` required                                                               | `201 { data: Fulfillment }`                                                        |
|  26 | ⬜ P0  | `PATCH /admin/fulfillments/{fulfillmentId}`  | Body `{ status?: FulfillmentStatus, note?: string                                                                         | null, expectedUpdatedAt: string }`                                                 | `200 { data: Fulfillment }` |
|  27 | ⬜ P0  | `POST /admin/orders/{orderId}/notes`         | Body `{ body: string, isCustomerVisible: boolean }`                                                                       | `201 { data: OrderNote }`                                                          |

```ts
type UpdateOrderRequest = Partial<{
  contactEmail: string | null;
  contactPhone: string;
  shippingAddress: AddressSnapshot;
}> & { expectedUpdatedAt: string };

type CreateFulfillmentRequest = {
  items: Array<{ orderItemId: string; quantity: number }>;
  note?: string | null;
};
```

Totals, prices and payment status cannot be changed through `PATCH /orders/{orderId}`. Those fields are controlled by checkout and payment workflows.

### 4.5 Payments and refunds — 3 operations

|   # | Status | Method and path                            | Request                                                                   | Success response                                                                        |
| --: | ------ | ------------------------------------------ | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
|  28 | ⬜ P0  | `GET /admin/payments`                      | Query: common list + `status?`, `provider?`, `createdFrom?`, `createdTo?` | `200 { data: Payment[], pagination: Pagination }`                                       |
|  29 | ⬜ P0  | `GET /admin/payments/{paymentId}`          | Path UUID                                                                 | `200 { data: Payment & { refunds: Refund[], providerEvents: ProviderEventSummary[] } }` |
|  30 | ⬜ P0  | `POST /admin/payments/{paymentId}/refunds` | Body `{ amount: number, reason: string }`; `Idempotency-Key` required     | `202 { data: Refund }`                                                                  |

```ts
type ProviderEventSummary = {
  id: string;
  type: string;
  status: "received" | "processed" | "failed";
  occurredAt: string;
};
```

The API must verify that `amount > 0` and that cumulative refunds do not exceed the captured amount. Admin users cannot manually set a payment to `paid`.

### 4.6 Shipments — 3 operations

|   # | Status | Method and path                          | Request                                                                  | Success response                                   |
| --: | ------ | ---------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------- |
|  31 | ⬜ P0  | `GET /admin/shipments`                   | Query: common list + `status?`, `carrier?`, `createdFrom?`, `createdTo?` | `200 { data: Shipment[], pagination: Pagination }` |
|  32 | ⬜ P0  | `POST /admin/orders/{orderId}/shipments` | Body `CreateShipmentRequest`; `Idempotency-Key` required                 | `201 { data: Shipment }`                           |
|  33 | ⬜ P0  | `PATCH /admin/shipments/{shipmentId}`    | Body `UpdateShipmentRequest`                                             | `200 { data: Shipment }`                           |

```ts
type CreateShipmentRequest = {
  fulfillmentId?: string | null;
  carrier: string;
  serviceName?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
};

type UpdateShipmentRequest = Partial<{
  carrier: string;
  serviceName: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  status: Shipment["status"];
}> & { expectedUpdatedAt: string };
```

Changing shipment status must update the order fulfillment state in the same database transaction and enqueue any LINE notification through the outbox.

### 4.7 Customers and CRM — 8 operations

|   # | Status | Method and path                                     | Request                                                                           | Success response                                          |
| --: | ------ | --------------------------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------- |
|  34 | ⬜ P0  | `GET /admin/customers`                              | Query: common list + `status?`, `preferredLocale?`, `lineFriendStatus?`, `tagId?` | `200 { data: CustomerSummary[], pagination: Pagination }` |
|  35 | ⬜ P0  | `GET /admin/customers/{customerId}`                 | Path UUID                                                                         | `200 { data: CustomerDetail }`                            |
|  36 | ⬜ P0  | `PATCH /admin/customers/{customerId}`               | Body `UpdateCustomerRequest`                                                      | `200 { data: CustomerDetail }`                            |
|  37 | ⬜ P0  | `GET /admin/customers/{customerId}/timeline`        | Query: common list + `type?`, `occurredFrom?`, `occurredTo?`                      | `200 { data: TimelineEvent[], pagination: Pagination }`   |
|  38 | ⬜ P1  | `POST /admin/customers/{customerId}/notes`          | Body `{ body: string }`                                                           | `201 { data: CustomerNote }`                              |
|  39 | ⬜ P1  | `DELETE /admin/customer-notes/{noteId}`             | No body                                                                           | `204 No Content`                                          |
|  40 | ⬜ P1  | `POST /admin/customers/{customerId}/tags`           | Body `{ tagId: string }`                                                          | `201 { data: CustomerTag }`                               |
|  41 | ⬜ P1  | `DELETE /admin/customers/{customerId}/tags/{tagId}` | No body                                                                           | `204 No Content`                                          |

```ts
type UpdateCustomerRequest = Partial<{
  status: CustomerStatus;
  displayName: string;
  email: string | null;
  phone: string | null;
  preferredLocale: "th" | "en";
}>;
```

Provider identifiers must be masked in admin responses. Customer anonymization is a separate privacy workflow and must not be implemented as an ordinary `PATCH status` operation.

### 4.8 Coupons — 5 operations

|   # | Status | Method and path                    | Request                                                      | Success response                                                                |
| --: | ------ | ---------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------- |
|  42 | ⬜ P1  | `GET /admin/coupons`               | Query: common list + `status?`, `discountType?`, `activeAt?` | `200 { data: Coupon[], pagination: Pagination }`                                |
|  43 | ⬜ P1  | `POST /admin/coupons`              | Body `CreateCouponRequest`                                   | `201 { data: Coupon }`                                                          |
|  44 | ⬜ P1  | `GET /admin/coupons/{couponId}`    | Path UUID                                                    | `200 { data: Coupon }`                                                          |
|  45 | ⬜ P1  | `PATCH /admin/coupons/{couponId}`  | Body `UpdateCouponRequest`                                   | `200 { data: Coupon }`                                                          |
|  46 | ⬜ P1  | `DELETE /admin/coupons/{couponId}` | No body                                                      | `204 No Content`; coupon is paused/archived, not removed from historical orders |

```ts
type CreateCouponRequest = {
  code: string;
  status: Coupon["status"];
  discountType: Coupon["discountType"];
  value: number;
  minimumSubtotal?: number | null;
  maximumDiscount?: number | null;
  usageLimit?: number | null;
  perCustomerLimit?: number | null;
  startsAt?: string | null;
  endsAt?: string | null;
};

type UpdateCouponRequest = Partial<CreateCouponRequest> & {
  expectedUpdatedAt: string;
};
```

Percentage values use basis points: `1500` means 15%. Fixed discounts use satang.

### 4.9 Staff and audit — 5 operations

|   # | Status | Method and path                 | Request                                                                                                  | Success response                                            |
| --: | ------ | ------------------------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
|  47 | ⬜ P0  | `GET /admin/staff`              | Query: common list + `role?`, `status?`                                                                  | `200 { data: StaffProfile[], pagination: Pagination }`      |
|  48 | ⬜ P0  | `POST /admin/staff/invitations` | Body `{ email: string, displayName: string, role: StaffRole }`                                           | `201 { data: StaffProfile & { invitationStatus: "sent" } }` |
|  49 | ⬜ P0  | `GET /admin/staff/{staffId}`    | Path UUID                                                                                                | `200 { data: StaffProfile }`                                |
|  50 | ⬜ P0  | `PATCH /admin/staff/{staffId}`  | Body `{ displayName?: string, role?: StaffRole, status?: StaffStatus }`                                  | `200 { data: StaffProfile }`                                |
|  51 | ⬜ P0  | `GET /admin/audit-logs`         | Query: common list + `actorUserId?`, `action?`, `entityType?`, `entityId?`, `createdFrom?`, `createdTo?` | `200 { data: AuditLog[], pagination: Pagination }`          |

Only `owner` can invite staff, change another staff member’s role or change an owner account. The final active owner account cannot be suspended.

### 4.10 Settings and integrations — 5 operations

|   # | Status | Method and path                          | Request                        | Success response                          |
| --: | ------ | ---------------------------------------- | ------------------------------ | ----------------------------------------- |
|  52 | ⬜ P0  | `GET /admin/settings`                    | No payload                     | `200 { data: AdminSettings }`             |
|  53 | ⬜ P0  | `PATCH /admin/settings/line`             | Body `LineSettingsRequest`     | `200 { data: AdminSettings["line"] }`     |
|  54 | ⬜ P0  | `PATCH /admin/settings/payments`         | Body `PaymentSettingsRequest`  | `200 { data: AdminSettings["payments"] }` |
|  55 | ⬜ P0  | `PATCH /admin/settings/shipping`         | Body `ShippingSettingsRequest` | `200 { data: AdminSettings["shipping"] }` |
|  56 | ⬜ P0  | `POST /admin/settings/integration-tests` | Body `{ provider: "line"       | "payments", testType: string }`           | `200 { data: { provider: string, isSuccessful: boolean, checkedAt: string, message: string } }` |

```ts
type LineSettingsRequest = {
  channelId?: string;
  channelSecret?: string;
  messagingAccessToken?: string;
};

type PaymentSettingsRequest = {
  provider: string;
  mode: "test" | "live";
  publicKey?: string;
  secretKey?: string;
  webhookSecret?: string;
};

type ShippingSettingsRequest = {
  freeShippingThreshold?: number | null;
  defaultMethodId?: string | null;
};
```

Secret fields are write-only: responses return only `isConfigured`, provider metadata and masked identifiers. Secrets must be encrypted at rest and excluded from logs and audit payloads.

### 4.11 Content — 4 operations

|   # | Status | Method and path                       | Request                                   | Success response                                      |
| --: | ------ | ------------------------------------- | ----------------------------------------- | ----------------------------------------------------- |
|  57 | ⬜ P1  | `GET /admin/content/pages`            | Query: common list + `status?`, `locale?` | `200 { data: ContentPage[], pagination: Pagination }` |
|  58 | ⬜ P1  | `POST /admin/content/pages`           | Body `CreateContentPageRequest`           | `201 { data: ContentPage }`                           |
|  59 | ⬜ P1  | `GET /admin/content/pages/{pageId}`   | Path UUID                                 | `200 { data: ContentPage }`                           |
|  60 | ⬜ P1  | `PATCH /admin/content/pages/{pageId}` | Body `UpdateContentPageRequest`           | `200 { data: ContentPage }`                           |

```ts
type LocalizedPage = {
  title: string;
  slug: string;
  body: string;
  seoTitle: string;
  seoDescription: string;
};

type CreateContentPageRequest = {
  key: string;
  status: ContentPage["status"];
  thai: LocalizedPage;
  english: LocalizedPage;
};

type UpdateContentPageRequest = Partial<CreateContentPageRequest> & {
  expectedUpdatedAt: string;
};
```

Archiving is performed with `PATCH status: "archived"`; published pages are never hard-deleted.

### 4.12 Campaigns — 4 operations

|   # | Status | Method and path                                 | Request                                                                                                | Success response                                   |
| --: | ------ | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------- |
|  61 | ⬜ P1  | `GET /admin/campaigns`                          | Query: common list + `status?`, `channel?`, `scheduledFrom?`, `scheduledTo?`                           | `200 { data: Campaign[], pagination: Pagination }` |
|  62 | ⬜ P1  | `POST /admin/campaigns`                         | Body `CreateCampaignRequest`                                                                           | `201 { data: Campaign }`                           |
|  63 | ⬜ P1  | `PATCH /admin/campaigns/{campaignId}`           | Body `UpdateCampaignRequest`; only draft/scheduled campaigns can change                                | `200 { data: Campaign }`                           |
|  64 | ⬜ P1  | `POST /admin/campaigns/{campaignId}/deliveries` | Body `{ mode: "send_now" }` or `{ mode: "schedule", scheduledAt: string }`; `Idempotency-Key` required | `202 { data: Campaign }`                           |

```ts
type CreateCampaignRequest = {
  name: string;
  channel: "line";
  audience: { tagIds: string[]; locale?: "th" | "en" };
  message: { type: "text"; text: string };
};

type UpdateCampaignRequest = Partial<CreateCampaignRequest> & {
  expectedUpdatedAt: string;
};
```

The delivery endpoint creates an asynchronous job. It must not send messages inside the HTTP request. The API returns `202 Accepted`; workers update campaign counts and write per-recipient delivery records.

## 5. Authorization matrix

`owner` and `admin` do not automatically bypass database RLS. Every request must pass both API authorization and database policy checks.

| Domain                  | owner | admin   | operations | support              | marketing              | viewer       |
| ----------------------- | ----- | ------- | ---------- | -------------------- | ---------------------- | ------------ |
| Dashboard               | full  | full    | read       | read                 | read                   | read         |
| Products/media/variants | full  | full    | read       | read                 | full                   | read         |
| Inventory               | full  | full    | full       | read                 | read                   | read         |
| Orders/fulfillment      | full  | full    | full       | update notes/contact | read                   | read         |
| Payments/refunds        | full  | full    | read       | read                 | no access              | read summary |
| Shipments               | full  | full    | full       | read                 | no access              | read         |
| Customers/CRM           | full  | full    | read       | notes/tags           | campaign audience only | read         |
| Coupons                 | full  | full    | read       | read                 | full                   | read         |
| Staff/roles             | full  | limited | no access  | no access            | no access              | no access    |
| Settings/secrets        | full  | limited | no access  | no access            | no access              | no access    |
| Content/campaigns       | full  | full    | read       | read                 | full                   | read         |
| Audit logs              | full  | read    | no access  | no access            | no access              | no access    |

## 6. Implementation order

### Phase A — Existing foundation (8 complete)

- Health and staff authentication
- Product list/create
- Product image upload/cleanup

### Phase B — Complete catalog (operations 5, 8–11 and 14–17)

- Dashboard summary
- Product detail, edit, archive and duplicate
- Media ordering/primary image/alt text
- Variant create, update and archive

Checkpoint: product management works without direct database edits.

### Phase C — Operational MVP (operations 18–33)

- Inventory ledger and adjustments
- Order queue, details, cancellations and fulfillment
- Payment read model and refunds
- Shipments and tracking

Checkpoint: operations can process a paid order through shipment.

### Phase D — CRM and administration (operations 34–56)

- Customers, timeline, notes and tags
- Coupons
- Staff management and audit logs
- Integration configuration and health checks

Checkpoint: sales and support teams can work entirely from admin.

### Phase E — Content and campaigns (operations 57–64)

- Bilingual content pages
- LINE campaign drafts and asynchronous deliveries

Checkpoint: marketing can publish content and run controlled campaigns.

## 7. Definition of done for every endpoint

- Request and response types are implemented and validated at the HTTP boundary.
- Authentication and role checks have positive and negative tests.
- List endpoints implement pagination, filtering and deterministic ordering.
- Mutations create an audit log and use a database transaction where multiple writes are involved.
- Irreversible/retryable commands support `Idempotency-Key`.
- API errors use the common envelope and never expose secrets or database internals.
- OpenAPI documentation and frontend client types are generated from the same contract.
- Rust unit/integration tests, Next typecheck and production build pass.

## 8. Decisions to confirm before implementation

1. Payment provider and its refund behavior.
2. Whether one or multiple inventory locations are required for MVP.
3. Shipping carrier integration or manual tracking entry for MVP.
4. Whether admin can edit customer email/phone or only add notes/tags.
5. Coupon stacking rules and product/category restrictions.
6. Which secrets are stored in this system versus deployment environment variables.
7. LINE campaign audience limits, consent rules and daily send limits.
