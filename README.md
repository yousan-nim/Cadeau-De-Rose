# Cadeau De Rose

Next.js + Supabase application for the Cadeau De Rose storefront and back office.

## Current status

The first working slice is implemented:

- Supabase Auth email/password login for staff
- Protected `/admin` routes with active staff verification
- Role-based product creation for `owner` and `admin`
- Bilingual Thai/English product content
- Initial SKU and THB price creation in one database transaction
- Row Level Security and product audit logging
- Admin product list and responsive white luxury interface

Product editing, product media, option combinations, inventory and customer-facing catalog remain in the backlog.

## Local setup

Requirements: Node.js 20.9 or newer and a Supabase project.

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
4. Apply [the first migration](./supabase/migrations/202612030001_admin_auth_and_catalog.sql) to Supabase.
5. Create a staff user in Supabase Authentication using email/password.
6. Add the Auth user to `staff_profiles` from the Supabase SQL editor:

```sql
insert into public.staff_profiles (user_id, display_name, role, status)
values ('AUTH_USER_UUID', 'Store Owner', 'owner', 'active');
```

7. Start the app with `npm run dev`, then open `/admin/login`.

## Verification

```text
npm test
npm run lint
npm run typecheck
npm run build
```

See [WEBSITE_PLAN.md](./WEBSITE_PLAN.md) and [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) for the approved planning documents.
