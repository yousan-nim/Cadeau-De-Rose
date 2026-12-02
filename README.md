# Cadeau De Rose

Next.js frontend + Rust Admin API + Supabase application for the Cadeau De Rose storefront and back office.

## Current status

The first working slice is implemented:

- Standalone Rust Admin API on local port `4001`
- Supabase Auth email/password login managed by the Rust API
- Protected `/admin` routes with active staff verification
- Role-based product creation for `owner` and `admin`
- Bilingual Thai/English product content
- Initial SKU and THB price creation in one database transaction
- Multiple product image upload through the Rust API
- Row Level Security and product audit logging
- Admin product list and responsive white luxury interface

Product editing, option combinations, inventory and customer-facing catalog remain in the backlog. Next.js contains no API Route Handlers; the current admin API lives under `services/admin-api`.

## Local setup

Requirements: Node.js 20.9 or newer, Rust 1.91 or newer and a Supabase project.

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env`.
3. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. Keep `NEXT_PUBLIC_ADMIN_API_URL=http://localhost:4001`.
4. Apply [the catalog migration](./supabase/migrations/202612030001_admin_auth_and_catalog.sql) and [the product media migration](./supabase/migrations/202612030002_product_media.sql) to Supabase.
5. Create a staff user in Supabase Authentication using email/password.
6. Add the Auth user to `staff_profiles` from the Supabase SQL editor:

```sql
insert into public.staff_profiles (user_id, display_name, role, status)
values ('AUTH_USER_UUID', 'Store Owner', 'owner', 'active');
```

7. Start both processes in separate terminals:

```text
npm run dev:admin-api
npm run dev:web
```

8. Open `http://localhost:4000/admin/login`.

The browser talks to `http://localhost:4001/api/v1/*`. Auth tokens are stored in HTTP-only cookies and product images are uploaded to Supabase Storage by the Rust API using the signed-in staff session.

## Verification

```text
npm test
npm run lint
npm run typecheck
npm run build
npm run test:admin-api
npm run check:admin-api
```

See [WEBSITE_PLAN.md](./WEBSITE_PLAN.md), [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) and [Admin API Contract](./docs/ADMIN_API_CONTRACT.md) for the approved planning documents.
