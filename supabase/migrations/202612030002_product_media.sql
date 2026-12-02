insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'product-media',
  'product-media',
  true,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create table public.product_media (
  id uuid primary key,
  product_id uuid not null references public.products (id) on delete cascade,
  storage_bucket text not null default 'product-media' check (
    storage_bucket = 'product-media'
  ),
  storage_path text not null unique check (char_length(storage_path) <= 240),
  media_type text not null default 'image' check (media_type = 'image'),
  mime_type text not null check (
    mime_type in ('image/jpeg', 'image/png', 'image/webp')
  ),
  file_size bigint not null check (file_size between 1 and 8388608),
  width integer not null check (width between 1 and 30000),
  height integer not null check (height between 1 and 30000),
  sort_order integer not null check (sort_order between 0 and 9),
  is_primary boolean not null default false,
  created_by uuid references public.staff_profiles (user_id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.product_media_translations (
  media_id uuid not null references public.product_media (id) on delete cascade,
  locale text not null check (locale in ('th', 'en')),
  alt_text text not null default '' check (char_length(alt_text) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (media_id, locale)
);

create unique index product_media_primary_idx
  on public.product_media (product_id)
  where is_primary and deleted_at is null;

create unique index product_media_sort_order_idx
  on public.product_media (product_id, sort_order)
  where deleted_at is null;

create index product_media_product_id_idx
  on public.product_media (product_id, sort_order)
  where deleted_at is null;

create trigger product_media_set_updated_at
before update on public.product_media
for each row execute function private.set_updated_at();

create trigger product_media_translations_set_updated_at
before update on public.product_media_translations
for each row execute function private.set_updated_at();

alter table public.product_media enable row level security;
alter table public.product_media_translations enable row level security;

revoke all on table public.product_media from anon, authenticated;
revoke all on table public.product_media_translations from anon, authenticated;

grant select on table public.product_media to anon, authenticated;
grant select on table public.product_media_translations to anon, authenticated;
grant insert, update, delete on table public.product_media to authenticated;
grant insert, update, delete on table public.product_media_translations to authenticated;

create policy "public can read published product media"
on public.product_media
for select
to anon, authenticated
using (
  deleted_at is null
  and exists (
    select 1
    from public.products
    where products.id = product_media.product_id
      and products.status = 'active'
      and products.published_at <= now()
      and products.deleted_at is null
  )
);

create policy "active staff can read all product media"
on public.product_media
for select
to authenticated
using ((select private.is_active_staff()));

create policy "product managers can insert product media"
on public.product_media
for insert
to authenticated
with check (
  (select private.staff_has_role(array['owner', 'admin']))
  and created_by = (select auth.uid())
  and storage_bucket = 'product-media'
  and storage_path like 'products/' || product_id::text || '/%'
);

create policy "product managers can update product media"
on public.product_media
for update
to authenticated
using ((select private.staff_has_role(array['owner', 'admin'])))
with check (
  (select private.staff_has_role(array['owner', 'admin']))
  and storage_bucket = 'product-media'
  and storage_path like 'products/' || product_id::text || '/%'
);

create policy "product managers can delete product media"
on public.product_media
for delete
to authenticated
using ((select private.staff_has_role(array['owner', 'admin'])));

create policy "public can read published media translations"
on public.product_media_translations
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.product_media
    join public.products on products.id = product_media.product_id
    where product_media.id = product_media_translations.media_id
      and product_media.deleted_at is null
      and products.status = 'active'
      and products.published_at <= now()
      and products.deleted_at is null
  )
);

create policy "active staff can read all media translations"
on public.product_media_translations
for select
to authenticated
using ((select private.is_active_staff()));

create policy "product managers can insert media translations"
on public.product_media_translations
for insert
to authenticated
with check ((select private.staff_has_role(array['owner', 'admin'])));

create policy "product managers can update media translations"
on public.product_media_translations
for update
to authenticated
using ((select private.staff_has_role(array['owner', 'admin'])))
with check ((select private.staff_has_role(array['owner', 'admin'])));

create policy "product managers can delete media translations"
on public.product_media_translations
for delete
to authenticated
using ((select private.staff_has_role(array['owner', 'admin'])));

create policy "product managers can read product storage objects"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'product-media'
  and (select private.staff_has_role(array['owner', 'admin']))
);

create policy "product managers can upload product storage objects"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'product-media'
  and (storage.foldername(name))[1] = 'products'
  and (select private.staff_has_role(array['owner', 'admin']))
);

create policy "product managers can delete product storage objects"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'product-media'
  and (select private.staff_has_role(array['owner', 'admin']))
);

drop function public.admin_create_product(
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
);

create function public.admin_create_product(
  p_product_id uuid,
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
  p_english_description text,
  p_media jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  media_item record;
  media_id uuid;
  media_mime_type text;
  media_storage_path text;
  expected_storage_path text;
  media_extension text;
  media_count integer;
begin
  if not (select private.staff_has_role(array['owner', 'admin'])) then
    raise insufficient_privilege using message = 'Product management permission required';
  end if;

  if p_media is null or jsonb_typeof(p_media) <> 'array' then
    raise data_exception using message = 'Product media must be an array';
  end if;

  media_count := jsonb_array_length(p_media);
  if media_count > 10 then
    raise data_exception using message = 'A product can have at most 10 images';
  end if;

  insert into public.products (
    id,
    product_code,
    internal_name,
    product_type,
    status,
    published_at,
    created_by,
    updated_by
  )
  values (
    p_product_id,
    p_product_code,
    p_internal_name,
    nullif(p_product_type, ''),
    p_status,
    case when p_status = 'active' then now() else null end,
    (select auth.uid()),
    (select auth.uid())
  );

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
      p_product_id,
      'th',
      p_thai_name,
      p_thai_slug,
      p_thai_short_description,
      p_thai_description
    ),
    (
      p_product_id,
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
    p_product_id,
    p_sku,
    p_price_amount,
    'active'
  );

  for media_item in
    select value, ordinality
    from jsonb_array_elements(p_media) with ordinality
  loop
    media_id := (media_item.value ->> 'id')::uuid;
    media_mime_type := media_item.value ->> 'mimeType';
    media_storage_path := media_item.value ->> 'storagePath';
    media_extension := case media_mime_type
      when 'image/jpeg' then 'jpg'
      when 'image/png' then 'png'
      when 'image/webp' then 'webp'
      else null
    end;

    if media_extension is null then
      raise data_exception using message = 'Unsupported product image type';
    end if;

    expected_storage_path :=
      'products/' || p_product_id::text || '/' || media_id::text || '.' || media_extension;

    if media_storage_path <> expected_storage_path then
      raise data_exception using message = 'Product image path is invalid';
    end if;

    insert into public.product_media (
      id,
      product_id,
      storage_path,
      mime_type,
      file_size,
      width,
      height,
      sort_order,
      is_primary,
      created_by
    )
    values (
      media_id,
      p_product_id,
      media_storage_path,
      media_mime_type,
      (media_item.value ->> 'fileSize')::bigint,
      (media_item.value ->> 'width')::integer,
      (media_item.value ->> 'height')::integer,
      media_item.ordinality - 1,
      media_item.ordinality = 1,
      (select auth.uid())
    );

    insert into public.product_media_translations (
      media_id,
      locale,
      alt_text
    )
    values
      (media_id, 'th', media_item.value ->> 'thaiAltText'),
      (media_id, 'en', media_item.value ->> 'englishAltText');
  end loop;

  return p_product_id;
end;
$$;

revoke all on function public.admin_create_product(
  uuid,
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
  text,
  jsonb
) from public, anon;

grant execute on function public.admin_create_product(
  uuid,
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
  text,
  jsonb
) to authenticated;
