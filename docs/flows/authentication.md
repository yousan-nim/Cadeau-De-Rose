# Admin authentication flow

Staff accounts use Supabase Auth email/password through the Rust Admin API. This repository contains admin authentication only.

```text
/admin/login
  → POST http://localhost:4001/api/v1/auth/staff/login
  → Rust validates origin and request body
  → Rust calls Supabase password authentication
  → read staff_profiles through the authenticated session
  → require status = active
  → set access/refresh tokens in HTTP-only cookies
  → redirect to /admin
```

Every `/admin/*` request is checked in `src/proxy.ts` by calling the Rust session endpoint. Pages that read business data call the Rust API as well, and database operations remain protected by RLS. The Rust product API checks the staff role again before calling the transaction function.

Only `owner` and `admin` can create products in the current slice. Suspended users and authenticated Supabase users without an active `staff_profiles` row cannot enter the back office.

Logout is a `POST` request to `http://localhost:4001/api/v1/auth/staff/signout`; it clears the HTTP-only session cookies and redirects to `/admin/login`.

Next.js has no `src/app/api` directory. In local development, `ADMIN_WEB_ORIGIN` is restricted to `http://localhost:4000`, and credentialed CORS is enabled only for that exact origin.
