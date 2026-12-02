# Admin authentication flow

Staff accounts use Supabase Auth email/password. Customer authentication remains separate and will use LINE/LIFF later.

```text
/admin/login
  → POST /api/v1/auth/staff/login
  → validate request body
  → Supabase signInWithPassword
  → read staff_profiles through the authenticated session
  → require status = active
  → set secure Supabase session cookies
  → redirect to /admin
```

Every `/admin/*` request is checked in `src/proxy.ts`. Pages that read business data also call `getCurrentStaff()`, and database operations remain protected by RLS. The product API checks the staff role again before calling the transaction function.

Only `owner` and `admin` can create products in the current slice. Suspended users and authenticated Supabase users without an active `staff_profiles` row cannot enter the back office.

Logout is a `POST` request to `/api/v1/auth/staff/signout`; it clears the Supabase session and redirects to `/admin/login`.
