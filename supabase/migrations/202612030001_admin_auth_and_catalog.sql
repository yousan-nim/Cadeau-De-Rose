create schema if not exists private;

revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.staff_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 120),
  role text not null check (
    role in ('owner', 'admin', 'operations', 'support', 'marketing', 'viewer')
  ),
  status text not null default 'invited' check (
    status in ('invited', 'active', 'suspended')
  ),
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  product_code text not null unique,
  internal_name text not null,
  status text not null default 'draft' check (
    status in ('draft', 'active', 'archived')
  ),
  product_type text,
  published_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid references public.staff_profiles (user_id) on delete set null,
  updated_by uuid references public.staff_profiles (user_id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint active_product_is_published check (
    status <> 'active' or published_at is not null
  )
);

create table public.product_translations (
  product_id uuid not null references public.products (id) on delete cascade,
  locale text not null check (locale in ('th', 'en')),
  name text not null,
  short_description text not null default '',
  description text not null default '',
  slug text not null,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (product_id, locale),
  unique (locale, slug)
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  sku text not null unique,
  barcode text unique,
  status text not null default 'active' check (
    status in ('active', 'inactive', 'archived')
  ),
  price_amount bigint not null check (price_amount > 0),
  compare_at_amount bigint check (
    compare_at_amount is null or compare_at_amount >= price_amount
  ),
  currency char(3) not null default 'THB' check (currency = 'THB'),
  weight_grams integer check (weight_grams is null or weight_grams > 0),
  requires_shipping boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before_data jsonb,
  after_data jsonb,
  request_id text,
  ip_hash text,
  created_at timestamptz not null default now()
);

create index products_status_updated_at_idx
  on public.products (status, updated_at desc)
  where deleted_at is null;

create index product_variants_product_id_idx
  on public.product_variants (product_id);

create index audit_logs_entity_idx
  on public.audit_logs (entity_type, entity_id, created_at desc);

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger staff_profiles_set_updated_at
before update on public.staff_profiles
for each row execute function private.set_updated_at();

create trigger products_set_updated_at
before update on public.products
for each row execute function private.set_updated_at();

create trigger product_translations_set_updated_at
before update on public.product_translations
for each row execute function private.set_updated_at();

create trigger product_variants_set_updated_at
before update on public.product_variants
for each row execute function private.set_updated_at();

revoke all on function private.set_updated_at() from public;

create function private.is_active_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.staff_profiles
    where user_id = (select auth.uid())
      and status = 'active'
  );
$$;

create function private.staff_has_role(required_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.staff_profiles
    where user_id = (select auth.uid())
      and status = 'active'
      and role = any(required_roles)
  );
$$;

revoke all on function private.is_active_staff() from public;
revoke all on function private.staff_has_role(text[]) from public;
grant execute on function private.is_active_staff() to authenticated;
grant execute on function private.staff_has_role(text[]) to authenticated;

create function private.audit_product_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.audit_logs (
    actor_user_id,
    action,
    entity_type,
    entity_id,
    after_data
  )
  values (
    (select auth.uid()),
    'product.created',
    'product',
    new.id,
    jsonb_build_object(
      'product_code', new.product_code,
      'status', new.status
    )
  );

  return new;
end;
$$;

create trigger products_audit_insert
after insert on public.products
for each row execute function private.audit_product_insert();

revoke all on function private.audit_product_insert() from public;

alter table public.staff_profiles enable row level security;
alter table public.products enable row level security;
alter table public.product_translations enable row level security;
alter table public.product_variants enable row level security;
alter table public.audit_logs enable row level security;

revoke all on table public.staff_profiles from anon, authenticated;
revoke all on table public.products from anon, authenticated;
revoke all on table public.product_translations from anon, authenticated;
revoke all on table public.product_variants from anon, authenticated;
revoke all on table public.audit_logs from anon, authenticated;

grant select on table public.staff_profiles to authenticated;
grant select, insert on table public.products to authenticated;
grant update (
  product_code,
  internal_name,
  status,
  product_type,
  published_at,
  metadata,
  updated_by,
  deleted_at
) on table public.products to authenticated;

grant select, insert on table public.product_translations to authenticated;
grant update (
  name,
  short_description,
  description,
  slug,
  seo_title,
  seo_description
) on table public.product_translations to authenticated;

grant select, insert on table public.product_variants to authenticated;
grant update (
  sku,
  barcode,
  status,
  price_amount,
  compare_at_amount,
  weight_grams,
  requires_shipping
) on table public.product_variants to authenticated;
grant select on table public.audit_logs to authenticated;

grant select on table public.products to anon;
grant select on table public.product_translations to anon;
grant select on table public.product_variants to anon;

create policy "staff can read own profile"
on public.staff_profiles
for select
to authenticated
using (user_id = (select auth.uid()));

create policy "public can read published products"
on public.products
for select
to anon, authenticated
using (
  status = 'active'
  and published_at <= now()
  and deleted_at is null
);

create policy "active staff can read all products"
on public.products
for select
to authenticated
using ((select private.is_active_staff()));

create policy "product managers can insert products"
on public.products
for insert
to authenticated
with check (
  (select private.staff_has_role(array['owner', 'admin']))
  and created_by = (select auth.uid())
  and updated_by = (select auth.uid())
);

create policy "product managers can update products"
on public.products
for update
to authenticated
using ((select private.staff_has_role(array['owner', 'admin'])))
with check (
  (select private.staff_has_role(array['owner', 'admin']))
  and updated_by = (select auth.uid())
);

create policy "public can read published product translations"
on public.product_translations
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.products
    where products.id = product_translations.product_id
      and products.status = 'active'
      and products.published_at <= now()
      and products.deleted_at is null
  )
);

create policy "active staff can read product translations"
on public.product_translations
for select
to authenticated
using ((select private.is_active_staff()));

create policy "product managers can insert product translations"
on public.product_translations
for insert
to authenticated
with check ((select private.staff_has_role(array['owner', 'admin'])));

create policy "product managers can update product translations"
on public.product_translations
for update
to authenticated
using ((select private.staff_has_role(array['owner', 'admin'])))
with check ((select private.staff_has_role(array['owner', 'admin'])));

create policy "public can read active published variants"
on public.product_variants
for select
to anon, authenticated
using (
  status = 'active'
  and exists (
    select 1
    from public.products
    where products.id = product_variants.product_id
      and products.status = 'active'
      and products.published_at <= now()
      and products.deleted_at is null
  )
);

create policy "active staff can read all variants"
on public.product_variants
for select
to authenticated
using ((select private.is_active_staff()));

create policy "product managers can insert variants"
on public.product_variants
for insert
to authenticated
with check ((select private.staff_has_role(array['owner', 'admin'])));

create policy "product managers can update variants"
on public.product_variants
for update
to authenticated
using ((select private.staff_has_role(array['owner', 'admin'])))
with check ((select private.staff_has_role(array['owner', 'admin'])));

create policy "owners and admins can read audit logs"
on public.audit_logs
for select
to authenticated
using ((select private.staff_has_role(array['owner', 'admin'])));

create function public.admin_create_product(
  p_product_code text,
  p_internal_name text,
  p_product_type text,
  p_status text,
  p_sku text,
  p_price_amount bigint,
  p_thai_name text,
  p_thai_slug text,
  p_thai_short_description text,
  p_thai_description text,
  p_english_name text,
  p_english_slug text,
  p_english_short_description text,
  p_english_description text
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_product_id uuid;
begin
  if not (select private.staff_has_role(array['owner', 'admin'])) then
    raise insufficient_privilege using message = 'Product management permission required';
  end if;

  insert into public.products (
    product_code,
    internal_name,
    product_type,
    status,
    published_at,
    created_by,
    updated_by
  )
  values (
    p_product_code,
    p_internal_name,
    nullif(p_product_type, ''),
    p_status,
    case when p_status = 'active' then now() else null end,
    (select auth.uid()),
    (select auth.uid())
  )
  returning id into new_product_id;

  insert into public.product_translations (
    product_id,
    locale,
    name,
    slug,
    short_description,
    description
  )
  values
    (
      new_product_id,
      'th',
      p_thai_name,
      p_thai_slug,
      p_thai_short_description,
      p_thai_description
    ),
    (
      new_product_id,
      'en',
      p_english_name,
      p_english_slug,
      p_english_short_description,
      p_english_description
    );

  insert into public.product_variants (
    product_id,
    sku,
    price_amount,
    status
  )
  values (
    new_product_id,
    p_sku,
    p_price_amount,
    'active'
  );

  return new_product_id;
end;
$$;

revoke all on function public.admin_create_product(
  text,
  text,
  text,
  text,
  text,
  bigint,
  text,
  text,
  text,
  text,
  text,
  text,
  text,
  text
) from public, anon;

grant execute on function public.admin_create_product(
  text,
  text,
  text,
  text,
  text,
  bigint,
  text,
  text,
  text,
  text,
  text,
  text,
  text,
  text
) to authenticated;
