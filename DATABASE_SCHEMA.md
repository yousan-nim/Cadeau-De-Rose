# Cadeau De Rose — Database Schema Design

> Status: Proposed v0.2 — partial implementation
>
> Updated: 2026-12-03
>
> Platform: Supabase Postgres
>
> Scope: Database design for customer storefront, LINE/LIFF identity, checkout, payment, order operations, inventory, CRM, content and back-office administration
>
> Implementation status: **The first migration now covers staff profiles, RLS helpers, products, translations, initial variants and audit logs. Remaining domains are still design-only.**

## 1. Design goals

- รองรับ storefront และ back office ในฐานข้อมูลเดียวโดยแยกสิทธิ์ชัดเจน
- รองรับภาษาไทยและอังกฤษตั้งแต่โครงสร้างข้อมูล ไม่เก็บคำแปลรวมใน field เดียว
- ระบุตัวลูกค้าจาก verified LINE identity โดยไม่ผูกระบบกับ LINE อย่างเดียว
- รองรับสินค้าเสื้อผ้าแบบ size/color variant และ stock แยก SKU
- ป้องกัน overselling ด้วย inventory reservation และ transaction
- แยก order, payment และ fulfillment state ออกจากกัน
- เก็บข้อมูลย้อนหลังของ order เป็น snapshot แม้ข้อมูลสินค้า/ที่อยู่เปลี่ยนภายหลัง
- รองรับ CRM, consent, LINE notification และ customer timeline
- ใช้ Supabase Row Level Security ป้องกัน public, customer และ staff access
- เริ่มจาก modular schema ที่พอสำหรับ MVP และต่อยอดได้โดยไม่สร้าง microservices

## 2. Authentication and access boundary

ระบบมี actor 4 กลุ่ม:

| Actor | Authentication | Database access |
| --- | --- | --- |
| Public visitor | ไม่ล็อกอิน | อ่านเฉพาะ catalog/content ที่ publish ผ่าน anon RLS |
| LINE customer | First-party session หลัง backend verify LINE token | อ่าน/แก้ข้อมูลตัวเองผ่าน Next.js trusted server boundary |
| Staff/admin | Supabase Auth | เข้าถึง back office ตาม `staff_profiles.role` และ RLS |
| Integration/job | Server-only Supabase secret | ใช้กับ LINE/payment webhooks, scheduled jobs และ reconciliation |

ข้อสำคัญ: customer session ไม่ใช้ `auth.users` ใน MVP เพราะ flow หลักมาจาก LIFF ID token ลูกค้าจึงไม่เรียกตารางส่วนตัวผ่าน Supabase Data API โดยตรง ทุก request ที่เกี่ยวกับ customer, cart, checkout และ order ต้องผ่าน Next.js server ซึ่งตรวจ first-party session และ ownership ก่อน

## 3. Database conventions

### 3.1 Naming and keys

- Table และ column ใช้ `snake_case`
- Primary key ใช้ `uuid` และ `gen_random_uuid()`
- Foreign key ระบุ `on delete` อย่างชัดเจนทุกจุด
- Public identifier เช่น `order_number` แยกจาก UUID primary key
- Provider identifier เช่น LINE user ID หรือ payment ID ต้องมี unique constraint

### 3.2 Common columns

ทุก mutable table ควรมี:

```text
id          uuid primary key
created_at  timestamptz not null default now()
updated_at  timestamptz not null default now()
```

ตารางที่แก้ผ่าน back office อาจมี:

```text
created_by  uuid null references staff_profiles(user_id)
updated_by  uuid null references staff_profiles(user_id)
deleted_at  timestamptz null
```

### 3.3 Data types

- เงินเก็บเป็น `bigint` หน่วยสตางค์ เช่น 1,290 บาท = `129000`
- สกุลเงินใช้ `char(3)` และ MVP กำหนด `THB`
- Quantity ใช้ integer พร้อม constraint `> 0` หรือ delta ที่ไม่เป็นศูนย์
- เวลาใช้ `timestamptz` และจัดเก็บ UTC
- Locale ใช้ `text` พร้อม constraint `in ('th', 'en')`
- Country ใช้ ISO code; MVP default `TH`
- Status ใช้ `text` + check constraint เพื่อแก้ state model ได้ง่ายกว่าการผูกกับ Postgres enum ตั้งแต่ต้น
- JSONB ใช้เฉพาะข้อมูลที่ shape ยืดหยุ่นหรือ payload integration ไม่ใช้แทน relational model หลัก

### 3.4 Deletion rules

- Product/content ใช้ archive หรือ soft delete
- Cart/reservation ที่หมดอายุลบได้ตาม retention policy
- Order, payment, refund, inventory movement และ audit log ห้าม hard delete จาก back office
- เมื่อลูกค้าขอลบข้อมูล ให้ anonymize profile/identity ตาม policy แต่เก็บ order snapshot เท่าที่กฎหมาย/บัญชีกำหนด

## 4. Domain map

| Domain | Storefront usage | Back-office usage |
| --- | --- | --- |
| Identity | Login, profile, address, consent | Customer lookup, block/unblock, consent review |
| Catalog | Shop, collection, PDP, localized content | Product, variant, image, category management |
| Inventory | Availability และ stock validation | Receipts, adjustments, reservations, stock ledger |
| Cart | Anonymous/customer cart | Abandoned cart support ในระยะถัดไป |
| Promotion | Coupon validation | Coupon setup และ redemption review |
| Orders | Checkout, order history, tracking | Payment review, fulfillment, cancellation, refund |
| CRM/LINE | Notification preferences | Timeline, tags, notes, message delivery |
| Content | Homepage, policies, navigation | Bilingual CMS/publishing |
| System | ไม่มี direct UI | Webhooks, jobs, idempotency, audit, feature flags |

## 5. High-level relationships

### 5.1 Customer and commerce

```mermaid
erDiagram
    CUSTOMERS ||--o{ CUSTOMER_IDENTITIES : has
    CUSTOMERS ||--o{ CUSTOMER_SESSIONS : has
    CUSTOMERS ||--o{ CUSTOMER_ADDRESSES : saves
    CUSTOMERS ||--o{ CUSTOMER_CONSENTS : grants
    CUSTOMERS ||--o{ CARTS : owns
    CUSTOMERS ||--o{ ORDERS : places
    CUSTOMERS ||--o{ CUSTOMER_EVENTS : generates

    CARTS ||--|{ CART_ITEMS : contains
    CARTS ||--o{ CHECKOUT_ATTEMPTS : starts
    ORDERS ||--|{ ORDER_ITEMS : contains
    ORDERS ||--|{ ORDER_ADDRESSES : snapshots
    ORDERS ||--o{ PAYMENTS : has
    ORDERS ||--o{ SHIPMENTS : fulfills
    PAYMENTS ||--o{ REFUNDS : refunds
```

### 5.2 Catalog and inventory

```mermaid
erDiagram
    PRODUCTS ||--|{ PRODUCT_TRANSLATIONS : translates
    PRODUCTS ||--o{ PRODUCT_MEDIA : displays
    PRODUCTS ||--o{ PRODUCT_OPTIONS : defines
    PRODUCT_OPTIONS ||--|{ PRODUCT_OPTION_VALUES : has
    PRODUCTS ||--|{ PRODUCT_VARIANTS : sells
    PRODUCT_VARIANTS }o--o{ PRODUCT_OPTION_VALUES : combines
    PRODUCT_VARIANTS ||--o{ INVENTORY_ITEMS : stocked_at
    INVENTORY_LOCATIONS ||--o{ INVENTORY_ITEMS : contains
    INVENTORY_ITEMS ||--o{ INVENTORY_MOVEMENTS : records
    INVENTORY_ITEMS ||--o{ INVENTORY_RESERVATIONS : reserves
    PRODUCTS }o--o{ CATEGORIES : classified_as
    PRODUCTS }o--o{ COLLECTIONS : curated_in
```

### 5.3 Staff and operations

```mermaid
erDiagram
    AUTH_USERS ||--|| STAFF_PROFILES : maps_to
    STAFF_PROFILES ||--o{ AUDIT_LOGS : performs
    CUSTOMERS ||--o{ CUSTOMER_NOTES : receives
    CUSTOMERS }o--o{ CUSTOMER_TAGS : tagged
    MESSAGE_TEMPLATES ||--|{ MESSAGE_TEMPLATE_TRANSLATIONS : translates
    MESSAGE_TEMPLATES ||--o{ MESSAGE_DELIVERIES : sends
    CUSTOMERS ||--o{ MESSAGE_DELIVERIES : receives
    WEBHOOK_EVENTS ||--o{ OUTBOX_EVENTS : produces
```

## 6. Identity and customer schema

### 6.1 `customers` — P0

Customer master record ไม่ผูกกับ login provider ใด provider หนึ่ง

| Column | Type | Rules/meaning |
| --- | --- | --- |
| `id` | uuid | PK |
| `status` | text | `active`, `blocked`, `anonymized` |
| `display_name` | text | ชื่อที่ใช้แสดงในร้าน/CRM |
| `email` | citext nullable | ไม่บังคับ unique เพราะอาจยังไม่ verified |
| `phone` | text nullable | เก็บ normalized E.164 เมื่อเป็นไปได้ |
| `preferred_locale` | text | `th` หรือ `en`, default `th` |
| `source` | text | `line_follow`, `line_login`, `checkout`, `admin` |
| `last_seen_at` | timestamptz nullable | Customer activity ล่าสุด |
| `anonymized_at` | timestamptz nullable | วันที่ anonymize |

Indexes:

- `(status, created_at desc)`
- `(phone)` partial index เมื่อ phone ไม่เป็น null
- `(lower(email))` partial index เมื่อ email ไม่เป็น null

### 6.2 `customer_identities` — P0

| Column | Type | Rules/meaning |
| --- | --- | --- |
| `id` | uuid | PK |
| `customer_id` | uuid | FK → `customers`, cascade |
| `provider` | text | เริ่มด้วย `line`; รองรับ `google`, `apple`, `email`, `phone` ภายหลัง |
| `provider_user_id` | text | LINE `sub` หรือ external subject |
| `display_name` | text nullable | Provider profile snapshot |
| `picture_url` | text nullable | Provider profile snapshot |
| `metadata` | jsonb | ข้อมูล provider ที่ไม่เป็น business source of truth |
| `verified_at` | timestamptz | เวลา verify identity สำเร็จ |
| `last_login_at` | timestamptz nullable | Login ล่าสุด |

Constraints:

- Unique `(provider, provider_user_id)`
- ห้ามใช้ display name เป็น identity key

### 6.3 `customer_sessions` — P0

| Column | Type | Rules/meaning |
| --- | --- | --- |
| `id` | uuid | PK |
| `customer_id` | uuid | FK → `customers`, cascade |
| `token_hash` | text | Unique; เก็บเฉพาะ hash ของ session token |
| `expires_at` | timestamptz | Session expiry |
| `last_seen_at` | timestamptz | Sliding/usage tracking |
| `revoked_at` | timestamptz nullable | Logout/revoke |
| `ip_hash` | text nullable | Fraud/security signal ไม่เก็บ raw IP ถ้าไม่จำเป็น |
| `user_agent_hash` | text nullable | Security signal |

Indexes:

- Unique `token_hash`
- `(customer_id, expires_at desc)`
- Partial `(expires_at)` where `revoked_at is null`

### 6.4 `customer_addresses` — P0

| Column | Type | Rules/meaning |
| --- | --- | --- |
| `customer_id` | uuid | FK → `customers`, cascade |
| `label` | text nullable | บ้าน, ที่ทำงาน |
| `recipient_name` | text | ผู้รับ |
| `phone` | text | เบอร์ติดต่อ |
| `address_line_1` | text | บ้านเลขที่/ถนน |
| `address_line_2` | text nullable | อาคาร/ชั้น/รายละเอียด |
| `subdistrict` | text | แขวง/ตำบล |
| `district` | text | เขต/อำเภอ |
| `province` | text | จังหวัด |
| `postal_code` | text | รหัสไปรษณีย์ |
| `country_code` | char(2) | Default `TH` |
| `is_default` | boolean | Default false |

Constraint: ลูกค้าหนึ่งคนมี default shipping address ได้ไม่เกินหนึ่งรายการด้วย partial unique index

### 6.5 `line_contacts` — P0

| Column | Type | Rules/meaning |
| --- | --- | --- |
| `customer_identity_id` | uuid | Unique FK → LINE identity |
| `friend_status` | text | `friend`, `unfollowed`, `unknown` |
| `followed_at` | timestamptz nullable | Follow ล่าสุด |
| `unfollowed_at` | timestamptz nullable | Unfollow ล่าสุด |
| `last_interaction_at` | timestamptz nullable | Message/postback ล่าสุด |
| `messaging_allowed` | boolean | Derived/maintained operational flag |

### 6.6 Consent tables — P0

`customer_consents` เก็บสถานะปัจจุบัน:

| Column | Type | Rules/meaning |
| --- | --- | --- |
| `customer_id` | uuid | FK → `customers` |
| `purpose` | text | เช่น `marketing_line`, `marketing_email`, `analytics` |
| `status` | text | `granted`, `withdrawn`, `not_asked` |
| `notice_version` | text | Version ของ privacy/consent copy |
| `source` | text | `checkout`, `account`, `admin_import` |
| `decided_at` | timestamptz | เวลาตัดสินใจล่าสุด |

Unique `(customer_id, purpose)`

`consent_events` เป็น append-only history ของ grant/withdraw พร้อม timestamp, source และ notice version

## 7. Staff and authorization schema

### 7.1 `staff_profiles` — P0

`user_id` อ้างอิง `auth.users(id)` ของ Supabase Auth

| Column | Type | Rules/meaning |
| --- | --- | --- |
| `user_id` | uuid | PK/FK → `auth.users` |
| `display_name` | text | ชื่อพนักงาน |
| `role` | text | `owner`, `admin`, `operations`, `support`, `marketing`, `viewer` |
| `status` | text | `invited`, `active`, `suspended` |
| `last_login_at` | timestamptz nullable | Login ล่าสุด |

MVP ใช้หนึ่ง role ต่อ staff และกำหนด permission matrix ในระบบ ก่อนขยายเป็น `roles`, `permissions`, `staff_roles` เมื่อมีทีมใหญ่ขึ้น

### 7.2 Initial role matrix

| Area | Owner/Admin | Operations | Support | Marketing | Viewer |
| --- | --- | --- | --- | --- | --- |
| Products/content | Manage | View | View | Manage content | View |
| Inventory | Manage | Manage | View | View | View |
| Orders/shipments | Manage | Manage | Support view | View | View |
| Payments/refunds | Manage | Limited | View | No | View |
| Customers/notes | Manage | View | Manage notes | Segments only | View |
| Staff/settings | Manage | No | No | No | No |

### 7.3 `audit_logs` — P0

Append-only log สำหรับ admin actions สำคัญ

```text
id, actor_user_id, action, entity_type, entity_id,
before_data jsonb, after_data jsonb, request_id,
ip_hash, created_at
```

ไม่บันทึก secrets, session token หรือ payment credentials ลง audit payload

## 8. Catalog schema

### 8.1 `products` — P0

| Column | Type | Rules/meaning |
| --- | --- | --- |
| `id` | uuid | PK |
| `product_code` | text | Unique internal code |
| `internal_name` | text | ชื่อใช้หลังบ้าน ไม่จำเป็นต้อง localized |
| `status` | text | `draft`, `active`, `archived` |
| `product_type` | text nullable | เช่น dress, top, accessory |
| `published_at` | timestamptz nullable | Publish time |
| `metadata` | jsonb | Limited extensible attributes |

### 8.2 `product_translations` — P0

```text
product_id, locale, name, short_description, description,
slug, seo_title, seo_description
```

Constraints:

- PK/unique `(product_id, locale)`
- Unique `(locale, slug)`
- Product publish ได้เมื่อ translation ที่บังคับของ `th` และ `en` ครบ

### 8.3 Product options and variants — P0

`product_options`

```text
id, product_id, code, sort_order
```

ตัวอย่าง code: `color`, `size`

`product_option_translations`

```text
option_id, locale, name
```

`product_option_values`

```text
id, option_id, code, color_hex nullable, sort_order
```

`product_option_value_translations`

```text
option_value_id, locale, name
```

`product_variants`

| Column | Type | Rules/meaning |
| --- | --- | --- |
| `id` | uuid | PK |
| `product_id` | uuid | FK → products |
| `sku` | text | Unique |
| `barcode` | text nullable | Unique when present |
| `status` | text | `active`, `inactive`, `archived` |
| `price_amount` | bigint | Selling price in satang |
| `compare_at_amount` | bigint nullable | Original/list price |
| `currency` | char(3) | Default THB |
| `weight_grams` | integer nullable | Shipping calculation |
| `requires_shipping` | boolean | Default true |

`variant_option_values`

```text
variant_id, option_value_id
```

Unique constraint ต้องป้องกัน variant combination ซ้ำภายใน product

`variant_costs`

```text
variant_id primary key, cost_amount, currency,
updated_by, updated_at
```

แยกต้นทุนออกจาก `product_variants` เพื่อไม่ให้ field ต้นทุนหลุดผ่าน public catalog query; ตารางนี้ให้ staff role ที่เกี่ยวข้องอ่านได้เท่านั้น

### 8.4 Product media — P0

`product_media`

```text
id, product_id, storage_bucket, storage_path,
media_type, width, height, sort_order, is_primary
```

`product_media_translations`

```text
media_id, locale, alt_text
```

`variant_media`

```text
variant_id, media_id, sort_order
```

Product images อยู่ใน Supabase Storage; database เก็บ path และ metadata ไม่เก็บ binary

### 8.5 Categories and collections — P0

Category คือ taxonomy; collection คือ curated merchandising group

- `categories(id, parent_id, code, status, sort_order)`
- `category_translations(category_id, locale, name, slug, description, seo_*)`
- `product_categories(product_id, category_id)`
- `collections(id, code, status, starts_at, ends_at, published_at)`
- `collection_translations(collection_id, locale, name, slug, description, seo_*)`
- `collection_products(collection_id, product_id, sort_order)`

Slug ต้อง unique ต่อ locale ภายใน entity type

## 9. Inventory schema

### 9.1 `inventory_locations` — P0

แม้ MVP มีคลังเดียว ก็ควรมี location table เพื่อไม่ผูก stock กับ variant โดยตรง

```text
id, code unique, name, status, is_default,
address jsonb nullable
```

### 9.2 `inventory_items` — P0

หนึ่ง row ต่อ variant/location

```text
id, variant_id, location_id,
on_hand, reserved, safety_stock, version,
created_at, updated_at
```

Rules:

- Unique `(variant_id, location_id)`
- `on_hand >= 0`
- `reserved >= 0`
- Available = `greatest(on_hand - reserved - safety_stock, 0)`
- `version` ใช้ optimistic concurrency control

### 9.3 `inventory_movements` — P0

Append-only stock ledger

```text
id, inventory_item_id, movement_type, quantity_delta,
reference_type, reference_id, note,
actor_user_id nullable, created_at
```

Movement types:

- `receipt`
- `adjustment`
- `sale`
- `cancellation`
- `return`
- `reservation_commit`
- `reservation_release`

### 9.4 `inventory_reservations` — P0

```text
id, inventory_item_id, cart_id nullable, order_id nullable,
quantity, status, expires_at, committed_at, released_at,
created_at
```

Status: `active`, `committed`, `released`, `expired`

Partial index สำคัญ: `(expires_at)` where `status = 'active'`

## 10. Cart and checkout schema

### 10.1 `carts` — P0

| Column | Type | Rules/meaning |
| --- | --- | --- |
| `id` | uuid | PK; cookie อ้างด้วย random token แยก |
| `customer_id` | uuid nullable | Anonymous cart เป็น null |
| `anonymous_token_hash` | text nullable | Unique hash ของ anonymous cart token |
| `status` | text | `active`, `converted`, `abandoned`, `expired` |
| `locale` | text | th/en |
| `currency` | char(3) | THB |
| `expires_at` | timestamptz | Cart expiry |
| `last_activity_at` | timestamptz | Abandonment logic |

Index: ลูกค้าหนึ่งคนมี active cart ต่อ currency ได้หนึ่งรายการด้วย partial unique index

### 10.2 `cart_items` — P0

```text
id, cart_id, variant_id, quantity,
unit_price_snapshot, added_at, updated_at
```

Unique `(cart_id, variant_id)`; ราคาจริงต้องคำนวณใหม่บน server ตอน checkout

### 10.3 `checkout_attempts` — P0

ช่วย trace retry และ idempotency โดยไม่สร้าง order ซ้ำ

```text
id, cart_id, customer_id, idempotency_key unique,
status, order_id nullable, failure_code nullable,
started_at, completed_at nullable
```

Status: `started`, `order_created`, `payment_created`, `completed`, `failed`

## 11. Promotion schema

### 11.1 `coupons` — P0/P1

| Column | Type | Rules/meaning |
| --- | --- | --- |
| `code` | citext | Unique, normalized |
| `status` | text | `draft`, `active`, `paused`, `expired` |
| `discount_type` | text | `percentage`, `fixed_amount`, `free_shipping` |
| `value` | bigint | Basis points for percentage or satang for fixed amount |
| `minimum_subtotal` | bigint nullable | Minimum spend |
| `maximum_discount` | bigint nullable | Percentage cap |
| `usage_limit` | integer nullable | Global cap |
| `per_customer_limit` | integer nullable | Customer cap |
| `starts_at` | timestamptz nullable | Activation |
| `ends_at` | timestamptz nullable | Expiry |

Related tables:

- `coupon_translations(coupon_id, locale, name, description)`
- `coupon_products(coupon_id, product_id)`
- `coupon_collections(coupon_id, collection_id)`
- `coupon_redemptions(coupon_id, customer_id, order_id, discount_amount, redeemed_at)`

Coupon validation และ redemption ต้องเกิดใน checkout transaction

## 12. Order schema

### 12.1 `orders` — P0

| Column | Type | Rules/meaning |
| --- | --- | --- |
| `id` | uuid | Internal PK |
| `order_number` | text | Unique public reference |
| `customer_id` | uuid | FK → customers; restrict delete |
| `cart_id` | uuid nullable | Source cart |
| `locale` | text | ภาษา ณ ตอนสั่ง |
| `currency` | char(3) | THB |
| `order_status` | text | `draft`, `pending_payment`, `confirmed`, `completed`, `cancelled` |
| `payment_status` | text | `unpaid`, `pending`, `paid`, `partially_refunded`, `refunded`, `failed`, `expired` |
| `fulfillment_status` | text | `unfulfilled`, `preparing`, `partially_shipped`, `shipped`, `delivered`, `cancelled` |
| `subtotal_amount` | bigint | Before discount/shipping |
| `discount_amount` | bigint | Total discount |
| `shipping_amount` | bigint | Shipping |
| `tax_amount` | bigint | Tax if applicable |
| `total_amount` | bigint | Final payable amount |
| `contact_email` | citext nullable | Snapshot |
| `contact_phone` | text | Snapshot |
| `source_channel` | text | `line`, `instagram`, `tiktok`, `direct`, `admin` |
| `placed_at` | timestamptz nullable | Order submission |
| `paid_at` | timestamptz nullable | Payment confirmation |
| `cancelled_at` | timestamptz nullable | Cancellation |

Core indexes:

- Unique `order_number`
- `(customer_id, created_at desc)`
- `(order_status, created_at desc)`
- `(payment_status, created_at desc)`
- `(fulfillment_status, created_at desc)`

### 12.2 `order_items` — P0

เก็บ snapshot เพื่อรักษาประวัติแม้ product/variant เปลี่ยน

```text
id, order_id, product_id nullable, variant_id nullable,
product_name, variant_name, sku,
option_snapshot jsonb,
unit_price_amount, quantity,
discount_amount, total_amount,
image_path nullable
```

### 12.3 `order_addresses` — P0

```text
id, order_id, address_type,
recipient_name, phone,
address_line_1, address_line_2,
subdistrict, district, province, postal_code, country_code
```

`address_type`: `shipping` หรือ `billing`; ห้าม update จาก customer address หลัง order ถูกสร้าง

### 12.4 Operational order tables — P0

- `order_discounts(order_id, coupon_id nullable, code_snapshot, type, amount, metadata)`
- `order_status_history(order_id, status_type, from_status, to_status, actor_type, actor_id, note, created_at)`
- `order_notes(order_id, author_user_id, visibility, body, created_at)`

`visibility` เริ่มด้วย `internal`; customer-visible note เพิ่มเมื่อมี requirement ชัดเจน

## 13. Payment and refund schema

### 13.1 `payments` — P0

หนึ่ง order มีหลาย payment attempts ได้

```text
id, order_id, provider, provider_payment_id,
method, status, amount, currency,
idempotency_key, expires_at,
authorized_at, paid_at, failed_at,
failure_code, provider_metadata jsonb,
created_at, updated_at
```

Constraints/indexes:

- Unique `(provider, provider_payment_id)` when present
- Unique `(provider, idempotency_key)`
- `(order_id, created_at desc)`
- ห้ามเก็บ card number, CVV หรือ secret provider credentials

### 13.2 `refunds` — P0/P1

```text
id, order_id, payment_id, provider_refund_id,
status, amount, reason_code, note,
requested_by, requested_at,
completed_at, failed_at
```

รองรับ partial refund โดยผลรวม successful refunds ต้องไม่เกิน payment amount

## 14. Shipping schema

### 14.1 `shipping_methods` — P0

```text
id, code unique, status, pricing_type,
flat_rate_amount, free_above_amount,
estimated_min_days, estimated_max_days
```

`shipping_method_translations(method_id, locale, name, description)`

MVP รองรับ flat rate/free threshold ก่อน; zone/rate matrix เพิ่มภายหลัง

### 14.2 `shipments` — P0

```text
id, order_id, status, carrier_code,
service_name, tracking_number,
tracking_url, label_storage_path,
shipped_at, delivered_at,
created_at, updated_at
```

Unique `(carrier_code, tracking_number)` when present

`shipment_items(shipment_id, order_item_id, quantity)` รองรับ partial shipment แม้ MVP จะ ship ทั้ง order พร้อมกัน

## 15. CRM and LINE schema

### 15.1 Customer timeline — P0

`customer_events`

```text
id, customer_id, event_type,
entity_type, entity_id,
source, metadata jsonb, occurred_at
```

Indexes: `(customer_id, occurred_at desc)` และ `(event_type, occurred_at desc)`

Event เริ่มต้น:

- `line_followed`
- `line_unfollowed`
- `customer_authenticated`
- `cart_updated`
- `checkout_started`
- `order_paid`
- `order_shipped`
- `order_completed`

### 15.2 Tags and notes — P1

- `customer_tags(id, code unique, name, color, is_system)`
- `customer_tag_assignments(customer_id, tag_id, assigned_by, assigned_at)`
- `customer_notes(id, customer_id, author_user_id, body, created_at, updated_at)`

System tags อาจ derive จาก query โดยไม่ต้อง persist ทุกกรณี เช่น repeat customer หรือ high value

### 15.3 Messaging — P0/P1

`message_templates`

```text
id, code unique, channel, category, status, variables_schema jsonb
```

Category: `transactional`, `marketing`, `support`

`message_template_translations(template_id, locale, title, body, payload jsonb)`

`message_deliveries`

```text
id, customer_id, template_id nullable,
channel, category, provider_message_id,
status, payload_snapshot jsonb,
scheduled_at, sent_at, delivered_at, failed_at,
failure_code, created_at
```

Marketing delivery ต้องตรวจ consent และ LINE friend status ก่อน enqueue

## 16. Content and localization schema

### 16.1 Pages — P0/P1

`pages`

```text
id, page_key unique, route_key, status, published_at
```

`page_translations`

```text
page_id, locale, title, body,
seo_title, seo_description,
open_graph_storage_path
```

ใช้กับ privacy, terms, shipping/returns และ editorial pages

### 16.2 Homepage/content blocks — P1

- `content_blocks(id, page_id, block_type, status, sort_order, config jsonb)`
- `content_block_translations(block_id, locale, content jsonb)`

Block types เช่น hero, editorial_image, product_grid, collection_grid, text_section

### 16.3 Navigation — P1

- `navigation_menus(id, code unique, status)`
- `navigation_items(id, menu_id, parent_id, link_type, link_target, sort_order, status)`
- `navigation_item_translations(item_id, locale, label)`

### 16.4 `site_settings` — P0

```text
key text primary key,
value jsonb,
is_public boolean,
updated_by uuid,
updated_at timestamptz
```

ห้ามเก็บ secrets ในตารางนี้; secret อยู่ใน environment/secret manager เท่านั้น

## 17. Attribution schema

### `attribution_touchpoints` — P1

```text
id, customer_id nullable, cart_id nullable, order_id nullable,
session_key_hash nullable,
source, medium, campaign, content, term,
referrer, landing_path,
occurred_at
```

ใช้ first-touch/last-touch analysis โดยหลีกเลี่ยงการเก็บ URL parameters ที่อาจมี PII

## 18. System and reliability schema

### 18.1 `webhook_events` — P0

```text
id, provider, external_event_id, event_type,
status, payload jsonb,
received_at, processing_started_at,
processed_at, retry_count, last_error
```

Constraints/indexes:

- Unique `(provider, external_event_id)`
- `(status, received_at)`
- Payload มี retention period และต้องไม่ log secret/token เพิ่มเติม

### 18.2 `idempotency_keys` — P0

```text
key, scope, customer_id nullable,
request_hash, response_code, response_body jsonb,
status, expires_at, created_at
```

Unique `(scope, key)`; ใช้กับ checkout, payment creation และ admin mutations ที่ retry ได้

### 18.3 `outbox_events` — P0/P1

ใช้ transactional outbox สำหรับ notification และ side effects

```text
id, topic, aggregate_type, aggregate_id,
payload jsonb, status,
available_at, processed_at,
attempts, last_error, created_at
```

### 18.4 `job_runs` — P1

```text
id, job_name, status, started_at, finished_at,
processed_count, error_count, error_summary
```

ใช้ตรวจ reservation cleanup, payment reconciliation และ scheduled campaigns

### 18.5 `feature_flags` — P1

```text
key text primary key, enabled boolean,
rules jsonb, updated_by, updated_at
```

## 19. Status models

### 19.1 Order

```text
draft → pending_payment → confirmed → completed
  │           │             │
  └───────────┴─────────────┴→ cancelled
```

`confirmed` หมายถึงรับออเดอร์แล้วหลัง payment success; payment/refund และ fulfillment ใช้ state ของตัวเอง ไม่ยัดรวมใน `order_status`

### 19.2 Payment

```text
pending → processing → succeeded
   ├→ failed
   └→ expired

succeeded → partially_refunded → refunded
```

### 19.3 Fulfillment

```text
unfulfilled → preparing → partially_shipped → shipped → delivered
           └→ cancelled
```

### 19.4 Product publication

```text
draft → active → archived
```

การเปลี่ยนสถานะสำคัญต้องผ่าน service/database function ที่ validate transition และเขียน `order_status_history`/`audit_logs`

## 20. RLS policy matrix

| Table group | Anon | Customer browser | Staff | Server integration |
| --- | --- | --- | --- | --- |
| Published catalog/content | Select published rows | Select published rows | Manage by role | Full as required |
| Draft catalog/content | No | No | View/manage by role | Full as required |
| Customer/profile/address | No | No direct Data API | View/manage by role | Ownership checked in Next.js |
| Cart/checkout/order | No | No direct Data API | Operational access by role | Trusted server only |
| Payment/refund | No | No | Restricted roles | Trusted server/webhook only |
| Inventory | Published availability view only | Published availability view only | Operations/admin | Trusted server only |
| CRM/consent/notes | No | No direct Data API | Restricted roles | Trusted server only |
| Audit/webhook/idempotency | No | No | Owner/admin read where needed | Trusted server only |

Required helper functions/policies:

- `is_staff()`
- `staff_role()`
- `staff_has_role(required_roles text[])`
- Public catalog policies require `status = 'active'` และ `published_at <= now()`
- Supabase Storage upload/update/delete จำกัด staff role; product-media public read เฉพาะ approved bucket/path

## 21. Required database functions

Functions เหล่านี้ควรทำเป็น PostgreSQL functions/RPC หรือ trusted transactions:

1. `create_or_get_line_customer(verified_identity)`
2. `merge_customer_cart(customer_id, anonymous_cart_id)`
3. `reserve_inventory(cart_id, order_id, expires_at)`
4. `release_expired_inventory_reservations()`
5. `create_checkout_order(cart_id, customer_id, idempotency_key)`
6. `mark_payment_succeeded(provider, provider_payment_id, amount, currency)`
7. `cancel_order(order_id, reason, actor)`
8. `request_refund(order_id, amount, reason, actor)`
9. `allocate_order_number()`
10. `set_updated_at()` trigger function

ข้อกำหนด:

- Functions ที่แตะ stock/order/payment ต้อง atomic
- Security-definer function ต้องกำหนด `search_path` แบบปลอดภัยและ grant เฉพาะ role ที่ต้องใช้
- ห้ามเชื่อ amount, customer ID หรือ ownership ที่ client ส่งมาโดยไม่ตรวจใน database/server

## 22. Critical indexes and constraints

อย่างน้อยต้องมี:

- Unique `customer_identities(provider, provider_user_id)`
- Unique `customer_sessions(token_hash)`
- Unique partial default address per customer
- Unique `product_translations(locale, slug)`
- Unique `product_variants(sku)`
- Unique `inventory_items(variant_id, location_id)`
- Partial reservation index on active `expires_at`
- Unique active cart per customer/currency
- Unique `checkout_attempts(idempotency_key)`
- Unique `orders(order_number)`
- Index orders by customer/status/date
- Unique `payments(provider, provider_payment_id)`
- Unique `webhook_events(provider, external_event_id)`
- Unique `coupon_redemptions(coupon_id, order_id)`
- Index customer events by customer/date
- Index outbox by status/available time

## 23. Derived values and views

ไม่ควร persist ค่าที่คำนวณได้ทุกอย่าง ตาราง/วิวที่เสนอ:

- `public_product_catalog_v` — published product + localized content + sellable variants
- `variant_availability_v` — on hand - reserved - safety stock
- `customer_order_summary_v` — order count, paid total, last order
- `order_financial_summary_v` — paid/refunded/outstanding
- `admin_inventory_overview_v` — SKU, on hand, reserved, available, low-stock flag

Materialized view ยังไม่จำเป็นใน MVP จนกว่าจะมีข้อมูล/โหลดที่พิสูจน์ว่าต้องใช้

## 24. Retention and privacy

ค่าจริงต้องยืนยันกับฝ่ายกฎหมาย/บัญชีก่อน production แต่ schema ต้องรองรับ:

- Customer session: ลบหลังหมดอายุและพ้น security window
- Abandoned cart: anonymize/delete ตาม retention ที่กำหนด
- Raw webhook payload: เก็บช่วงสั้นเพื่อ retry/debug แล้ว purge
- Customer events: เก็บเฉพาะ event/metadata ที่จำเป็น
- Audit logs: append-only และจำกัดผู้เข้าถึง
- Order/payment records: เก็บตามกฎหมาย/บัญชี
- Consent events: เก็บเป็นหลักฐานการเปลี่ยนสถานะ
- Data subject request: export, correct, withdraw consent และ anonymize

## 25. MVP table set

### P0 — ต้องมีเพื่อเปิดขาย

```text
customers
customer_identities
customer_sessions
customer_addresses
line_contacts
customer_consents
consent_events
staff_profiles
audit_logs

products
product_translations
product_media
product_media_translations
product_options
product_option_translations
product_option_values
product_option_value_translations
product_variants
variant_costs
variant_option_values
variant_media
categories
category_translations
product_categories
collections
collection_translations
collection_products

inventory_locations
inventory_items
inventory_movements
inventory_reservations

carts
cart_items
checkout_attempts

orders
order_items
order_addresses
order_discounts
order_status_history
order_notes
payments
refunds
shipping_methods
shipping_method_translations
shipments
shipment_items

customer_events
message_templates
message_template_translations
message_deliveries

pages
page_translations
site_settings

webhook_events
idempotency_keys
outbox_events
```

### P1 — เพิ่มหลัง core purchase flow เสถียร

```text
coupons
coupon_translations
coupon_products
coupon_collections
coupon_redemptions

customer_tags
customer_tag_assignments
customer_notes
attribution_touchpoints

content_blocks
content_block_translations
navigation_menus
navigation_items
navigation_item_translations

job_runs
feature_flags
```

## 26. Back-office screens mapped to schema

| Screen | Main tables |
| --- | --- |
| Dashboard | orders, payments, shipments, customer/order summary views |
| Products | products, translations, options, variants, media, categories, collections |
| Inventory | locations, items, movements, reservations |
| Orders | orders, items, addresses, status history, notes |
| Payments/refunds | payments, refunds, webhook events |
| Shipments | shipments, shipment items, shipping methods |
| Customers | customers, identities, LINE contacts, consents, events, tags, notes |
| Content | pages, translations, content blocks, navigation |
| Staff | auth.users, staff_profiles, audit logs |
| Settings | site_settings, feature_flags; secrets remain outside database |

## 27. Decisions to confirm before SQL migrations

1. Customer checkout ต้อง login LINE เสมอ หรืออนุญาต guest checkout
2. Customer email/phone ต้อง verify หรือเป็น shipping contact เท่านั้นใน MVP
3. Reservation timeout เช่น 15 หรือ 30 นาที
4. รูปแบบ `order_number`
5. PromptPay provider และ webhook payload retention
6. Refund รองรับ partial ตั้งแต่ MVP หรือหลัง launch
7. Flat shipping/free-shipping threshold และพื้นที่ที่ไม่รับส่ง
8. Product option จำกัด color/size หรือเปิด flexible options ตามแบบที่เสนอ
9. Content management ใช้ database ตั้งแต่ MVP หรือเก็บ homepage บางส่วนใน code ก่อน
10. Retention period ของ sessions, carts, webhook payloads, customer events และ audit logs

## 28. Recommended migration order

เมื่ออนุมัติ schema แล้ว ค่อยสร้าง migration ตามลำดับ:

1. Extensions, helpers, common triggers
2. Staff profiles and RLS helpers
3. Customers, identities, sessions, addresses, consent
4. Catalog, translations, options, variants, media
5. Inventory and reservation functions
6. Carts and checkout attempts
7. Orders, payments, refunds, shipments
8. CRM, LINE messaging and customer events
9. Content and settings
10. Webhooks, idempotency, outbox and jobs
11. Views, indexes, RLS and storage policies
12. Seed data and RLS/invariant tests

## 29. References

- [Supabase Database](https://supabase.com/docs/guides/database/overview)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase Storage access control](https://supabase.com/docs/guides/storage/security/access-control)
- [Supabase server-side auth](https://supabase.com/docs/guides/auth/server-side)
- [LINE: Using user data in LIFF apps and servers](https://developers.line.biz/en/docs/liff/using-user-profile/)
- [LINE: Get user IDs](https://developers.line.biz/en/docs/messaging-api/getting-user-ids/)
