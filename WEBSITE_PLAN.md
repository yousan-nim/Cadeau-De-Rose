# Cadeau De Rose — Website Development Plan

> Status: Proposed
>
> Updated: 2026-12-03
>
> Scope: แผนพัฒนาเว็บไซต์ e-commerce และการเชื่อม LINE OA/LIFF สำหรับแบรนด์เสื้อผ้า Cadeau De Rose
>
> Project phase: **Admin authentication and initial product creation implemented**

> Architecture update (2026-12-03): Next.js is frontend-only. All Next.js Route Handlers were removed. The implemented admin boundary is a standalone Rust API at `http://localhost:4001/api/v1/*`; it owns staff auth, product management and product media upload while continuing to use Supabase Auth, Postgres, Storage and RLS. Customer/cart/checkout APIs in later phases must be added to a trusted backend service, not recreated inside Next.js.

> Detailed database design: [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md)

## 0. Confirmed direction

| Area              | Confirmed decision                                                                                                                                          |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Application       | Next.js App Router + TypeScript (frontend only)                                                                                                             |
| Admin API         | Rust service on local port 4001 under `/api/v1/*`                                                                                                           |
| Backend platform  | Rust API + Supabase                                                                                                                                         |
| Database          | Supabase Postgres                                                                                                                                           |
| File storage      | Supabase Storage                                                                                                                                            |
| Customer identity | LINE LIFF/LINE Login verified by the Next.js backend                                                                                                        |
| Staff identity    | Supabase Auth with role-based access                                                                                                                        |
| Languages         | Thai and English from the first release                                                                                                                     |
| Visual direction  | White, minimal, luxurious and premium                                                                                                                       |
| Current status    | Admin Auth, protected back office, initial product migration and bilingual product creation are implemented; storefront and purchase flow remain scaffolded |

## 1. Executive summary

Cadeau De Rose ควรใช้เว็บไซต์เป็นศูนย์กลางของ catalog, cart, checkout, payment, order และข้อมูลลูกค้า โดยใช้ LINE OA เป็นหน้าร้านย่อม ช่องทางสนทนา CRM และ support

Customer journey หลัก:

```text
TikTok / Instagram
        ↓
      LINE OA
        ↓
Rich Menu / Chat / Product recommendation
        ↓
  LIFF / LINE Login
        ↓
Website catalog → Product → Cart → Checkout
        ↓
Payment gateway
        ↓
Order → Fulfillment → Shipping
        ↓
LINE notification + CRM
```

ข้อเสนอทางเทคนิคที่ยืนยันแล้วคือ **Next.js modular monolith + Supabase** โดยใช้ Supabase Postgres เป็นฐานข้อมูล, Supabase Storage สำหรับรูปสินค้า และ Supabase Auth สำหรับ staff/admin ส่วน LINE customer identity ให้ Next.js backend ตรวจ token และออก session ของร้านเอง Integration ของ LINE, payment และ shipping ต้องอยู่หลัง interface ที่เปลี่ยน provider ได้ภายหลัง

## 2. Product goals

### เป้าหมายระยะแรก

- ลูกค้าเข้าจาก LINE OA แล้วดูสินค้าได้ทันทีบนมือถือ
- ลูกค้าดูสินค้าได้โดยไม่ต้องล็อกอิน และ authenticate เมื่อ checkout หรือดูข้อมูลส่วนตัว
- รู้ว่า LINE user คนใดเชื่อมกับ customer คนใดอย่างปลอดภัย
- รองรับสินค้าแบบ size/color variant และ stock แยก SKU
- ชำระเงินผ่านเว็บไซต์ โดยเริ่มจาก PromptPay
- ติดตามสถานะคำสั่งซื้อและดู order history ได้
- แอดมินจัดการสินค้า stock order และลูกค้าได้จากระบบเดียว
- ส่งข้อความสถานะออเดอร์กลับไปยัง LINE ได้
- สะสม customer timeline เพื่อรองรับ CRM และ loyalty ในอนาคต
- หน้า storefront และเนื้อหาหลักใช้งานได้ทั้งภาษาไทยและอังกฤษตั้งแต่ MVP
- ภาพลักษณ์เว็บเป็นโทนขาว เรียบหรู ดูแพง และเน้นภาพสินค้าเป็นพระเอก

### Non-goals ของ MVP

- Multi-warehouse
- Marketplace หรือ multi-vendor
- หลายสกุลเงิน
- Loyalty/points แบบเต็มรูปแบบ
- Recommendation engine
- ERP/accounting integration
- Automated returns portal
- Advanced marketing automation builder

## 3. Channel responsibilities

| Channel            | หน้าที่หลัก                                                                |
| ------------------ | ---------------------------------------------------------------------- |
| TikTok / Instagram | Discovery, content, campaign และ traffic acquisition                   |
| LINE OA            | Rich Menu, chat, size advice, support, notification และ CRM touchpoint |
| Website            | Catalog, variants, stock, cart, checkout, payment และ order history    |
| Admin              | Products, inventory, orders, fulfillment, customers และ CRM            |

LINE OA ไม่ควรเป็นแหล่งข้อมูลสินค้าและ stock หลัก เพราะจะทำให้ต้องดูแล catalog ซ้ำกับเว็บไซต์

## 4. Target customer flow

### 4.1 Discovery to shop

1. ลูกค้าเห็น content บน TikTok หรือ Instagram
2. ลูกค้ากด Add LINE หรือ campaign link
3. LINE OA แสดง greeting message และ Rich Menu
4. ลูกค้ากด `SHOP`, `NEW`, `BEST SELLER`, `SIZE GUIDE`, `MY ORDER` หรือ `CHAT`
5. ปุ่มที่เกี่ยวกับ shopping เปิด LIFF URL ไปยังเว็บไซต์

### 4.2 Browse and authentication

1. หน้า catalog และ product detail เปิดดูได้โดยไม่บังคับล็อกอิน
2. LIFF SDK initialize ใน client boundary
3. ถ้าเปิดจาก LINE และมี ID token ให้แลก token กับ backend
4. Backend ตรวจ token แล้วออก session ของเว็บไซต์
5. ถ้าเป็น external browser ให้แสดง LINE Login เมื่อจำเป็น
6. หากมี anonymous cart ให้ merge เข้ากับ customer cart หลังล็อกอิน

### 4.3 Checkout and payment

1. ลูกค้าเลือก size/color และเพิ่มสินค้าใน cart
2. Server ตรวจ SKU, stock, price, coupon และ shipping ใหม่
3. สร้าง pending order และ reserve stock
4. สร้าง payment session กับ payment provider
5. แสดง PromptPay QR หรือ hosted payment page
6. Payment provider ส่ง webhook ยืนยันผล
7. ระบบเปลี่ยน order เป็น `PAID` จาก webhook เท่านั้น
8. ส่ง order confirmation ทางหน้าเว็บและ LINE

### 4.4 Fulfillment and CRM

1. แอดมินเปิด order ที่ชำระแล้ว
2. เปลี่ยนสถานะเป็น packing และ shipped
3. บันทึก tracking number
4. ส่งสถานะและ tracking ไปยัง LINE
5. เพิ่ม event ลง customer timeline เพื่อใช้ segmentation และ support

## 5. Recommended architecture

```text
┌─────────────────────────────────────────────┐
│ Next.js Application                        │
│                                             │
│ Storefront │ Account │ Admin / CRM         │
│─────────────────────────────────────────────│
│ Auth │ Catalog │ Cart │ Checkout │ Orders  │
│ Inventory │ Payments │ LINE │ CRM │ Staff  │
└───────────────────┬─────────────────────────┘
                    │
          Supabase Platform
     Postgres │ Auth │ Storage
                    │
       ┌────────────┴────────────┐
       │                         │
LINE Platform              Payment Provider
Login / LIFF               PromptPay / Cards
Messaging API              Payment webhooks
```

### 5.1 Suggested stack

- Next.js App Router
- TypeScript
- React Server Components สำหรับหน้า read-heavy
- Client Components เฉพาะส่วนที่ต้องใช้ LIFF SDK, cart interaction และ browser APIs
- Tailwind CSS พร้อม luxury design tokens ของแบรนด์
- Supabase Postgres
- Supabase Storage สำหรับ product images และ media assets
- Supabase Auth สำหรับ staff/admin session
- `@supabase/supabase-js` และ server-side Supabase client
- Supabase CLI migrations, seed SQL และ generated database types
- Postgres Row Level Security (RLS)
- Zod สำหรับ input และ environment validation
- Vitest สำหรับ unit/integration tests
- Playwright สำหรับ end-to-end tests
- Locale routing และ translation dictionaries สำหรับ `th`/`en`
- Error monitoring และ structured logs ที่ไม่บันทึก PII/token

### 5.2 Architectural rules

- เริ่มเป็น modular monolith ไม่แยก microservices
- UI, Route Handler และ webhook ต้องเรียก use-case/service ชุดเดียวกัน
- ห้ามวาง business logic หลักใน `page.tsx` หรือ `route.ts`
- Payment, messaging และ shipping ต้องอยู่หลัง provider interface
- Supabase Postgres เป็น source of truth สำหรับ customer, stock, order และ payment state
- ใช้ database transaction เมื่อหนึ่ง operation มีหลาย write
- ใช้ event ID/idempotency key ป้องกันการประมวลผลซ้ำ
- เปิด RLS บนทุก table ที่เข้าถึงผ่าน Supabase Data API
- Secret/service-role credential ใช้เฉพาะฝั่ง server และห้ามส่งเข้า browser
- งานสำคัญ เช่น checkout, stock reservation และ payment reconciliation ต้องผ่าน trusted server code หรือ database function ไม่ให้ browser เขียนตรง

### 5.3 Design direction

Mood ของแบรนด์คือ **white luxury / quiet elegance** ไม่ใช่เว็บแฟชั่นที่ใช้ effect หนักหรือสีจำนวนมาก

#### Visual principles

- ใช้สีขาวและ off-white เป็นพื้นหลัก
- ใช้ charcoal/near-black สำหรับข้อความ แทนดำสนิทในทุกพื้นที่
- ใช้ warm gray สำหรับข้อความรอง เส้นแบ่ง และ background section
- ใช้ champagne/beige accent เพียงเล็กน้อยกับรายละเอียด premium
- ใช้พื้นที่ว่างมาก, grid ชัด และระยะห่างสม่ำเสมอ
- ใช้ภาพสินค้า editorial คุณภาพสูงเป็น visual focus
- ปุ่มหลักเรียบ รูปทรงคม/โค้งเล็กน้อย ไม่มีเงาหนัก
- Animation สั้นและนุ่ม ใช้เฉพาะเพื่อช่วยลำดับสายตา
- หลีกเลี่ยง gradient ฉูดฉาด, glassmorphism, neon, shadow หนา และองค์ประกอบแน่นเกินไป

#### Initial color tokens

| Token        | Suggested value | Usage                        |
| ------------ | --------------- | ---------------------------- |
| `background` | `#FFFFFF`       | พื้นหลัก                        |
| `surface`    | `#F8F7F4`       | Section และ card รอง         |
| `foreground` | `#191817`       | ข้อความหลัก                    |
| `muted`      | `#746F69`       | ข้อความรอง                    |
| `border`     | `#E7E3DE`       | เส้นแบ่งและ input              |
| `accent`     | `#B6A27A`       | Champagne accent ใช้เท่าที่จำเป็น |

สีจริงต้องตรวจ contrast และปรับร่วมกับ brand assets ก่อน implementation

#### Typography

- ใช้ serif หรือ high-contrast display face สำหรับ heading/brand moments
- ใช้ sans-serif ที่อ่านไทยและอังกฤษได้ดีสำหรับ body, forms และ commerce data
- จับคู่ฟอนต์ไทย–อังกฤษให้มีน้ำหนักและสัดส่วนใกล้กัน
- ราคา, size, stock และ checkout ต้องอ่านง่ายกว่าการเน้นความ decorative

### 5.4 Thai and English strategy

- Locale ที่รองรับคือ `th` และ `en`
- Default locale คือ `th`
- Public URL ใช้ prefix เช่น `/th/shop` และ `/en/shop`
- Language switcher ต้องรักษาหน้าที่กำลังดูและ query parameters เมื่อสลับภาษา
- UI copy เก็บใน translation dictionaries แยกจาก product content
- Product/collection/page content เก็บเป็น translation records ใน database
- Slug, SEO title, description และ Open Graph metadata แยกตาม locale
- Order number, SKU, payment amount และ internal status เป็นข้อมูลกลาง ไม่แปล
- Store locale preference ใน cookie และ customer profile เมื่อ login
- Admin ต้องเห็นสถานะว่า content ภาษาใดยังไม่ครบก่อน publish

## 6. Pages and routes

Storefront และ customer-account routes ทั้งหมดอยู่ใต้ `/{locale}` โดย `locale` เป็น `th` หรือ `en`; ตารางด้านล่างแสดง path หลัง locale prefix เช่น `/th/shop` และ `/en/shop`

### 6.1 Storefront

| Route                             | หน้าที่                                                 |
| --------------------------------- | ---------------------------------------------------- |
| `/`                               | Localized brand story, hero campaign, new collection |
| `/shop`                           | Product catalog และ filters                          |
| `/collections/[slug]`             | Collection landing page                              |
| `/products/[slug]`                | Product detail, variants, stock, size guide          |
| `/size-guide`                     | ตารางไซซ์และวิธีวัด                                      |
| `/cart`                           | Cart summary                                         |
| `/checkout`                       | Contact, address, shipping, coupon และ payment       |
| `/checkout/payment/[orderNumber]` | Payment pending/QR page                              |
| `/order/success/[orderNumber]`    | Confirmation page                                    |
| `/shipping-and-returns`           | Shipping และ return policy                           |
| `/privacy`                        | Privacy notice                                       |
| `/terms`                          | Terms and conditions                                 |

### 6.2 Customer account

| Route                           | หน้าที่                                       |
| ------------------------------- | ------------------------------------------ |
| `/login`                        | LINE Login fallback สำหรับ external browser |
| `/account`                      | Account overview                           |
| `/account/orders`               | Order history                              |
| `/account/orders/[orderNumber]` | Order detail และ tracking                  |
| `/account/addresses`            | Address book                               |
| `/account/profile`              | Customer profile                           |
| `/account/consents`             | Marketing consent และ privacy choices      |

### 6.3 Admin and CRM

| Route                           | หน้าที่                                      |
| ------------------------------- | ----------------------------------------- |
| `/admin`                        | Operations dashboard                      |
| `/admin/products`               | Products, images และ variants             |
| `/admin/inventory`              | Stock และ inventory movements             |
| `/admin/orders`                 | Order queue และ filters                   |
| `/admin/orders/[orderNumber]`   | Payment, fulfillment และ shipment         |
| `/admin/customers`              | Customer list และ segments                |
| `/admin/customers/[customerId]` | Profile, timeline, orders, tags และ notes |
| `/admin/coupons`                | Coupon management                         |
| `/admin/campaigns`              | Campaign/message records ในระยะถัดไป       |
| `/admin/settings/line`          | LINE configuration status                 |
| `/admin/settings/payments`      | Payment provider settings status          |
| `/admin/settings/shipping`      | Shipping rules                            |

## 7. Authentication and identity linking

### 7.1 LINE login flow

```text
LIFF client
   ↓ raw ID token
POST /api/v1/auth/line/exchange
   ↓
Verify with LINE / validate JWT claims
   ↓
Read verified `sub` (LINE user ID)
   ↓
Find or create customer identity
   ↓
Issue first-party application session
   ↓
Secure HttpOnly cookie
```

### 7.2 Required rules

- LINE Login channel และ Messaging API channel ต้องอยู่ใต้ LINE Provider เดียวกัน
- ห้ามเชื่อ `userId`, display name หรือ profile ที่ frontend ส่งมาโดยตรง
- ส่ง raw ID token ไปตรวจที่ backend
- ตรวจ signature, issuer, audience/channel ID, expiry และ nonce เมื่อมี
- ห้ามใช้ LINE access token เป็น long-lived application session
- ห้ามเก็บ LINE token ใน local storage, logs หรือ analytics
- Session cookie ต้องใช้ `HttpOnly`, `Secure` และ `SameSite=Lax`
- เก็บ session token แบบ hashed ใน database เพื่อ revoke ได้
- แยก customer authentication ออกจาก staff/admin authentication

### 7.3 Customer identity model

```text
customers
  id
  display_name
  email
  phone
  created_at

customer_identities
  id
  customer_id
  provider              # line, google, apple, email, phone
  provider_user_id
  created_at

UNIQUE(provider, provider_user_id)
```

การเป็น friend ของ LINE OA และการ authenticate บนเว็บไซต์เป็นคนละสถานะ จึงควรมี `line_contacts` แยกจาก `customer_sessions`

### 7.4 Supabase authentication boundary

- Customer: Next.js backend ตรวจ LINE token แล้วจัดการ first-party session ที่บันทึกใน Supabase Postgres
- Staff/admin: ใช้ Supabase Auth แบบ cookie-based SSR และผูกกับ `staff_users`/`staff_roles`
- RLS ใช้ป้องกัน admin/customer data ตาม identity และ role
- Public storefront อ่านเฉพาะข้อมูลสินค้าที่ publish แล้ว
- Server-side secret key ใช้เฉพาะงาน trusted เช่น webhook, fulfillment และ reconciliation
- จะไม่บังคับให้ LIFF user ผ่าน Supabase OAuth redirect ซ้ำใน MVP

## 8. Data model

### 8.1 Customer and CRM

- `customers`
- `customer_identities`
- `customer_sessions`
- `customer_addresses`
- `customer_consents`
- `line_contacts`
- `customer_tags`
- `customer_notes`
- `customer_events`
- `message_deliveries`

### 8.2 Catalog and inventory

- `collections`
- `products`
- `product_images`
- `product_variants`
- `inventory_items`
- `inventory_movements`
- `inventory_reservations`

`product_variants` เป็น sellable unit และต้องมี SKU unique เช่น `CDR-TEE-ROSE-M`

### 8.3 Cart and commerce

- `carts`
- `cart_items`
- `orders`
- `order_items`
- `order_addresses`
- `payments`
- `payment_events`
- `refunds`
- `shipments`
- `coupons`
- `coupon_redemptions`

### 8.4 Administration

- `staff_users`
- `staff_roles`
- `audit_logs`
- `webhook_events`

### 8.5 Data integrity rules

- ราคาเก็บเป็น integer หน่วยสตางค์ ห้ามใช้ floating point
- Order item ต้อง snapshot ชื่อสินค้า, SKU, size, color และราคา ณ ตอนสั่ง
- Order address ต้องเป็น snapshot ไม่อ้าง address ปัจจุบันของ customer
- SKU ต้อง unique
- Payment provider event ID ต้อง unique
- LINE `webhookEventId` ต้อง unique
- Checkout request ต้องมี idempotency key
- Stock reservation ต้องมีวันหมดอายุ
- ห้ามให้ client เป็นผู้กำหนดยอดรวมสุดท้าย

### 8.6 Localization data

- `product_translations(product_id, locale, name, description, slug, seo_title, seo_description)`
- `collection_translations(collection_id, locale, name, description, slug)`
- `page_translations(page_key, locale, title, body, seo_title, seo_description)`

กำหนด unique constraint ที่ `(entity_id, locale)` และ slug ต่อ locale ห้ามเก็บคำแปลไทย/อังกฤษรวมใน string เดียว

### 8.7 Supabase access model

- Public/anonymous: อ่านได้เฉพาะ product, variant, collection และ translation ที่ publish แล้ว
- Customer: อ่านและแก้ไขเฉพาะ profile, address, cart และ order ของตัวเองผ่าน server boundary
- Staff: ใช้ Supabase Auth + role policy สำหรับ admin modules
- Integration: ใช้ server-only credential สำหรับ LINE/payment webhooks
- Storage: product media ใช้ public delivery ได้ แต่ upload/update/delete จำกัดเฉพาะ staff

## 9. Cart, inventory and checkout rules

### 9.1 Cart

- Anonymous visitor ใช้ random cart ID ใน cookie
- Logged-in customer มี active cart ใน database
- เมื่อ login ให้ merge cart โดยรวม quantity ภายใต้ stock limit
- ทุกครั้งที่เปิด cart ต้อง refresh current price และ availability

### 9.2 Inventory reservation

```text
AVAILABLE
  ↓ checkout starts
RESERVED
  ↓ payment succeeds
SOLD

RESERVED
  ↓ expired / failed / cancelled
AVAILABLE
```

- Reserve stock เมื่อสร้าง pending order/payment session
- ใช้ transaction และ conditional update ป้องกัน overselling
- กำหนด reservation expiry
- มี scheduled cleanup สำหรับ reservation ที่หมดอายุ

### 9.3 Server-side checkout calculation

Backend ต้องคำนวณใหม่ทั้งหมด:

- Product/variant availability
- Unit price
- Quantity
- Coupon eligibility
- Discount
- Shipping
- Tax เมื่อจำเป็น
- Grand total

## 10. Payment design

### 10.1 Provider strategy

สร้าง interface กลาง เช่น:

```text
PaymentProvider
  createPayment(order)
  getPaymentStatus(providerPaymentId)
  verifyWebhook(rawBody, headers)
  refund(payment, amount)
```

เริ่มทำ technical spike เปรียบเทียบ Stripe PromptPay กับ Opn Payments ก่อนเลือก provider จริง โดยพิจารณา:

- Merchant onboarding
- ค่าธรรมเนียม
- PromptPay และ card support
- Refund support
- Webhook security/reliability
- Test environment
- UX ภายใน LIFF browser
- Same-device QR flow
- Settlement และ reconciliation

### 10.2 Payment state

```text
PENDING → SUCCEEDED
        → FAILED
        → EXPIRED

SUCCEEDED → REFUND_PENDING → REFUNDED
```

### 10.3 Source of truth

- Payment return URL ใช้แสดง UX เท่านั้น
- ห้ามเปลี่ยน order เป็น paid จาก query string หรือหน้า success
- Webhook ที่ผ่าน signature verification เป็นตัว trigger หลัก
- ก่อนเปลี่ยนเป็น paid ให้ตรวจ provider payment ID, amount, currency และ order reference
- Webhook handler ต้องรองรับ duplicate และ out-of-order events

## 11. Order and fulfillment states

```text
PENDING_PAYMENT
      ↓
     PAID
      ↓
  FULFILLING
      ↓
    SHIPPED
      ↓
   COMPLETED
```

สถานะทางเลือก:

- `PAYMENT_FAILED`
- `PAYMENT_EXPIRED`
- `CANCELLED`
- `REFUND_PENDING`
- `REFUNDED`

Payment, order และ shipment ต้องเป็นคนละ state machine เพื่อหลีกเลี่ยงสถานะที่คลุมเครือ

## 12. LINE OA and messaging

### 12.1 Rich Menu MVP

```text
SHOP | NEW | BEST SELLER
SIZE GUIDE | MY ORDER | CHAT
```

### 12.2 Webhook events

รองรับอย่างน้อย:

- `follow`
- `unfollow`
- `message`
- `postback`

Webhook handler ต้อง:

- ตรวจ `x-line-signature` ด้วย raw request body
- Deduplicate ด้วย `webhookEventId`
- รองรับ redelivery
- ไม่คาดหวังว่า events จะมาถึงตามลำดับเสมอ
- ตอบ `2xx` ให้เร็ว แล้วแยกงานหนักออก

### 12.3 Transactional messages

- Order received
- Payment confirmed
- Preparing order
- Order shipped พร้อม tracking
- Refund completed

Marketing message ต้องแยกจาก transactional message และตรวจ friend/consent status ก่อนส่ง

## 13. CRM model

### 13.1 Customer profile view

- LINE identity และ friend status
- Contact/profile data
- Marketing consent
- Orders และ lifetime value
- Purchased sizes/colors
- Active/abandoned cart ล่าสุด
- Tags และ internal notes
- Timeline ของ customer events

### 13.2 Initial events

- `line_followed`
- `line_unfollowed`
- `customer_authenticated`
- `product_viewed`
- `cart_updated`
- `checkout_started`
- `payment_succeeded`
- `order_paid`
- `order_shipped`
- `order_completed`

### 13.3 Initial segments

- New customer
- First-time buyer
- Repeat customer
- High-value customer
- Abandoned checkout
- Recently purchased
- LINE friend / not friend
- Marketing consent granted / withdrawn

## 14. API plan

### Authentication

```text
POST /api/v1/auth/line/exchange
POST /api/v1/auth/logout
GET  /api/v1/me
```

### Cart and checkout

```text
POST   /api/v1/cart/items
PATCH  /api/v1/cart/items/[itemId]
DELETE /api/v1/cart/items/[itemId]
POST   /api/v1/checkout
```

### Orders

```text
GET /api/v1/orders/[orderNumber]
```

### Webhooks

```text
POST /api/v1/webhooks/line
POST /api/v1/webhooks/payments
```

Internal admin mutations ใช้ Server Actions/use-case services ได้ ไม่จำเป็นต้องสร้าง public REST endpoint สำหรับทุกหน้าจอ

## 15. Security and privacy requirements

- Validate inputs ที่ trust boundary ทุกจุด
- Authorize ทุก Server Action และ Route Handler
- แยก customer session และ admin session
- Staff ใช้ role-based access control
- ตรวจ ownership ก่อนอ่าน order/address
- ใช้ CSRF protection ใน mutation ที่อาศัย cookie session
- Rate-limit auth, checkout, coupon และ webhook-sensitive endpoints
- เก็บ secrets ใน environment/secret manager เท่านั้น
- ห้าม commit `.env`
- ห้าม log token, cookies, payment data หรือ full address
- ใช้ HTTPS ทุก environment ที่เชื่อม LINE/payment
- เก็บ audit log สำหรับ admin actions ที่สำคัญ
- มี privacy notice, retention policy, consent history และช่องทางถอน consent
- เก็บข้อมูลส่วนบุคคลเท่าที่จำเป็นตามวัตถุประสงค์

## 16. Observability and operations

- Structured application logs พร้อม request ID
- Error monitoring สำหรับ frontend และ backend
- Webhook event log พร้อม processing status
- Alert เมื่อ payment webhook ล้มเหลวต่อเนื่อง
- Alert เมื่อ inventory reservation cleanup ล้มเหลว
- Daily database backups
- Restore procedure ที่ทดสอบได้
- Health check สำหรับ database และ external providers
- Reconciliation job ตรวจ payment provider เทียบกับ orders

## 17. Testing strategy

### Unit tests

- Price calculation
- Coupon rules
- Cart merge
- Stock availability/reservation
- Order/payment state transitions
- Permission checks

### Integration tests

- LINE token exchange ด้วย verified/mock response
- Customer identity upsert
- Checkout database transaction
- Duplicate webhook handling
- Payment amount validation
- Reservation expiry

### End-to-end tests

- Browse → select variant → cart
- LIFF login → cart merge
- Checkout → PromptPay test payment → paid order
- Payment failure/expiry
- Customer order history
- Admin fulfillment → tracking update
- LINE notification dispatch

### Required device/browser checks

- LINE in-app browser on iOS
- LINE in-app browser on Android
- Safari/Chrome external browser
- Small mobile viewport
- Slow network และ interrupted payment flow

## 18. Delivery phases

### Phase 0 — Decisions and foundation

- Confirm LINE Provider และ channels
- Select payment provider
- Confirm shipping/returns rules
- Confirm catalog, variant และ stock rules
- Confirm luxury design tokens, typography direction และ brand assets
- Confirm Thai/English content ownership และ translation workflow
- Create Next.js project and quality tooling
- Set up Supabase project, local development และ environment separation
- Set up Supabase migrations, generated database types, RLS และ Storage policies
- Set up Supabase Auth สำหรับ staff/admin
- Create initial ADRs และ environment documentation
- Set up CI

Exit criteria: แอป build/test ได้และ significant decisions มีเอกสารรองรับ

### Phase 1 — Storefront and catalog

- White luxury design tokens และ bilingual core UI components
- Locale routing, language switcher และ `th`/`en` dictionaries
- Bilingual homepage, catalog, collection และ product detail
- Product/variant/image/inventory schema
- Product/collection translation schema
- Basic product and inventory admin
- Supabase Storage product-image flow
- SEO metadata, sitemap และ social sharing

Exit criteria: ลูกค้าดูสินค้าจริงและ variant availability ได้ทั้งไทย/อังกฤษบนมือถือ และ visual review ผ่านทิศทาง white luxury

### Phase 2 — LINE identity and cart

- LIFF initialization
- LINE ID-token exchange
- First-party customer session
- Anonymous/customer cart
- Cart merge
- Customer account และ addresses
- LINE follow/unfollow webhook

Exit criteria: ลูกค้าจาก LINE ถูกเชื่อมกับ customer และรักษา cart ได้อย่างปลอดภัย

### Phase 3 — Checkout, payment and order

- Server-side pricing
- Shipping rule
- Inventory reservation
- Pending order creation
- PromptPay integration
- Payment webhook/idempotency
- Order confirmation/history
- Admin order queue และ fulfillment

Exit criteria: ออเดอร์ทดสอบครบ flow โดยไม่ oversell และ webhook ซ้ำไม่สร้างผลซ้ำ

### Phase 4 — CRM and operations

- Customer timeline, tags และ notes
- Transactional LINE messages
- Coupon support
- Shipment tracking
- Consent management
- Basic sales/customer dashboard

Exit criteria: ทีมขายและ support ทำงานจาก admin ได้โดยไม่ต้องแก้ข้อมูลใน database โดยตรง

### Phase 5 — Hardening and launch

- Security review
- Cross-device LIFF/payment test
- Performance and concurrency test
- Monitoring/alerts
- Backup/restore rehearsal
- Privacy and policy review
- Production launch checklist

## 19. Prioritized backlog

### P0 — Required for MVP

- Project foundation, lint, typecheck, tests และ CI
- Supabase project, migrations, RLS, Auth, Storage และ generated types
- White luxury design system และ mobile navigation
- Thai/English locale routing, content และ SEO metadata
- Bilingual catalog, collection, product, variants และ stock
- LINE Login/LIFF
- Customer session
- Cart และ cart merge
- Checkout และ shipping
- PromptPay payment
- Webhook verification/idempotency
- Orders และ order history
- Admin products/inventory/orders/customers
- LINE order notifications
- Privacy, terms และ shipping/return pages
- Monitoring และ backups

### P1 — After initial launch

- Product search/filter improvements
- Coupons
- Wishlist
- Back-in-stock notification
- Shipment provider integration
- Abandoned checkout segment
- CRM tags/notes
- Campaign attribution
- Basic analytics dashboard
- Customer support timeline

### P2 — Growth

- Loyalty/points
- Reviews
- Returns portal
- Advanced campaign automation
- Customer personalization
- Multi-warehouse
- ERP/accounting integration
- Advanced attribution

## 20. Proposed repository structure

```text
Cadeau De Rose/
├── src/
│   ├── app/
│   │   ├── [locale]/
│   │   │   ├── (store)/
│   │   │   └── (account)/
│   │   ├── admin/
│   │   └── api/
│   │       ├── auth/line/exchange/route.ts
│   │       └── webhooks/
│   │           ├── line/route.ts
│   │           └── payments/route.ts
│   ├── modules/
│   │   ├── auth/
│   │   ├── customers/
│   │   ├── catalog/
│   │   ├── inventory/
│   │   ├── cart/
│   │   ├── checkout/
│   │   ├── orders/
│   │   ├── payments/
│   │   ├── line/
│   │   └── crm/
│   ├── components/
│   │   ├── ui/
│   │   └── commerce/
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── browser.ts
│   │   │   ├── server.ts
│   │   │   └── types.ts
│   │   ├── env/
│   │   ├── security/
│   │   └── observability/
│   ├── i18n/
│   │   ├── routing.ts
│   │   └── request.ts
│   └── styles/
├── messages/
│   ├── th.json
│   └── en.json
├── supabase/
│   ├── config.toml
│   ├── migrations/
│   ├── seed.sql
│   └── tests/
├── public/
│   ├── images/
│   └── fonts/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── docs/
│   ├── architecture.md
│   ├── flows/
│   └── decisions/
├── .github/workflows/ci.yml
├── .env.example
├── package.json
└── README.md
```

## 21. Architecture decisions to record before implementation

สร้าง ADR แยกอย่างน้อย:

1. Framework and deployment model
2. Supabase platform, database access and RLS strategy
3. LINE identity and application session strategy
4. Payment provider selection
5. Inventory reservation and order state model
6. Admin authentication and authorization
7. Supabase Storage and product image policy
8. Background jobs and webhook processing
9. Thai/English localization and content model
10. White luxury design system and accessibility constraints

## 22. Open decisions before coding

- LINE OA Messaging API channel และ LINE Login channel อยู่ Provider เดียวกันแล้วหรือไม่
- ใช้ Stripe, Opn หรือ payment provider อื่น
- PromptPay only ใน MVP หรือเปิด card พร้อมกัน
- Shipping คิดแบบ flat rate, ตามยอด หรือเชื่อมขนส่ง
- Free-shipping threshold เท่าใด
- Reservation timeout เท่าใด
- ใครเป็นผู้ดูแล product/stock ใน admin
- Domain และ production hosting
- Admin login ใช้ Google Workspace, email magic link หรือวิธีอื่น
- Retention period ของ customer, webhook และ audit data
- ฟอนต์แบรนด์สำหรับภาษาไทยและอังกฤษ
- ผู้รับผิดชอบ copy/translation และ approval ก่อน publish

สิ่งที่ล็อกแล้วและไม่ใช่ open decision: Next.js + Supabase, รองรับไทย/อังกฤษตั้งแต่ MVP และ design direction แบบขาว เรียบหรู ดูแพง

## 23. MVP acceptance criteria

- ลูกค้าเปิดร้านจาก LINE Rich Menu ได้บน iOS และ Android
- Storefront ใช้งานได้ครบทั้ง `/th` และ `/en` โดยสลับภาษาแล้วอยู่หน้า equivalent
- Product, collection, policy และ SEO metadata มีภาษาไทยและอังกฤษครบก่อน publish
- หน้าหลักผ่าน visual review ตาม white luxury design direction และ accessibility contrast
- Backend ระบุตัวลูกค้าจาก verified LINE token ไม่ใช่ client-supplied profile
- Anonymous cart ถูก merge หลัง login โดยไม่เพิ่มเกิน stock
- ไม่สามารถสั่ง SKU ที่หมดได้แม้ checkout พร้อมกัน
- ยอด order คำนวณจาก server เท่านั้น
- หน้า redirect ไม่สามารถ mark order เป็น paid ได้
- Duplicate payment/LINE webhook ไม่สร้างผลซ้ำ
- Paid order ปรากฏใน customer account และ admin
- Admin เปลี่ยนเป็น shipped และเพิ่ม tracking ได้
- ลูกค้าได้รับ LINE order update เมื่อมีสิทธิ์ส่ง
- Staff ที่ไม่มีสิทธิ์เข้าถึง customer/order admin ไม่ได้
- Supabase RLS tests ป้องกัน anonymous/customer/staff access ข้ามขอบเขต
- Supabase secret/service-role credential ไม่ปรากฏใน client bundle
- ไม่มี secret, token หรือข้อมูลส่วนบุคคลละเอียดอ่อนใน logs
- Backup และ restore procedure ผ่านการทดสอบก่อน production

## 24. References

- [Next.js App Router](https://nextjs.org/docs/app)
- [Next.js Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers)
- [Supabase with Next.js](https://supabase.com/docs/guides/getting-started/tutorials/with-nextjs)
- [Supabase server-side auth](https://supabase.com/docs/guides/auth/server-side)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase Storage access control](https://supabase.com/docs/guides/storage/security/access-control)
- [LINE: Using user data in LIFF apps and servers](https://developers.line.biz/en/docs/liff/using-user-profile/)
- [LINE: Verify ID token](https://developers.line.biz/en/docs/line-login/verify-id-token/)
- [LINE: Get user IDs](https://developers.line.biz/en/docs/messaging-api/getting-user-ids/)
- [LINE: Receive webhook events](https://developers.line.biz/en/docs/messaging-api/receiving-messages/)
- [Stripe PromptPay](https://stripe.com/en-th/payment-method/promptpay)
- [Stripe webhooks](https://docs.stripe.com/webhooks)
- [พระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562](https://www.ratchakitcha.soc.go.th/DATA/PDF/2562/A/069/T_0052.PDF)
