-- ============================================================
-- NFIL3D App — Supabase (Postgres) schema
-- Phase 1 foundation: auth-linked user data, products, stock,
-- carts, orders, loyalty points, saved models.
-- WooCommerce (nfil3d.com) stays the inventory master; this DB
-- mirrors products/stock and owns app-only data.
-- Run in Supabase SQL editor (or `supabase db push`).
-- ============================================================

-- ---------- EXTENSIONS ----------
create extension if not exists "pgcrypto";

-- ============================================================
-- USERS / PROFILES  (1 row per auth user)
-- ============================================================
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  phone       text,
  email       text,
  avatar_url  text,
  points      integer not null default 0,          -- loyalty balance (denormalised)
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.addresses (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  label       text,                                  -- Home / Work
  line1       text not null,
  line2       text,
  city        text not null,
  state       text,
  pincode     text not null,
  phone       text,
  is_default  boolean not null default false,
  created_at  timestamptz not null default now()
);

-- ============================================================
-- CATALOG  (mirrored from WooCommerce)
-- ============================================================
create table if not exists public.products (
  id            uuid primary key default gen_random_uuid(),
  woo_id        bigint unique,                       -- WooCommerce product id (sync key)
  sku           text,
  name          text not null,
  category      text,                                -- filament | printer | pen | refill
  material      text,                                -- PLA+ | PETG | TPU | Nylon | ABS | rPLA
  price         numeric(10,2) not null,              -- GST-inclusive retail (INR)
  regular_price numeric(10,2),
  image_url     text,
  source_url    text,                                -- nfil3d.com product page
  active        boolean not null default true,
  updated_at    timestamptz not null default now()
);

-- stock kept in its own table so realtime updates are cheap & isolated
create table if not exists public.stock (
  product_id  uuid primary key references public.products(id) on delete cascade,
  woo_id      bigint unique,
  quantity    integer not null default 0,
  reserved    integer not null default 0,            -- held during active checkouts
  updated_at  timestamptz not null default now()
);

-- ============================================================
-- CART
-- ============================================================
create table if not exists public.carts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null unique references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  id         uuid primary key default gen_random_uuid(),
  cart_id    uuid not null references public.carts(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity   integer not null check (quantity > 0),
  unique (cart_id, product_id)
);

-- ============================================================
-- ORDERS
-- ============================================================
create table if not exists public.orders (
  id            uuid primary key default gen_random_uuid(),
  order_no      text unique not null default ('NF' || to_char(now(),'YYMMDD') || lpad((floor(random()*100000))::text,5,'0')),
  user_id       uuid not null references auth.users(id) on delete restrict,
  address_id    uuid references public.addresses(id),
  status        text not null default 'pending'       -- pending|paid|cod_confirmed|shipped|delivered|cancelled|refunded
                 check (status in ('pending','paid','cod_confirmed','shipped','delivered','cancelled','refunded')),
  payment_mode  text not null default 'payu'          -- payu | cod
                 check (payment_mode in ('payu','cod')),
  subtotal_excl_gst numeric(10,2) not null default 0, -- sum of base (ex-GST) prices
  gst_amount        numeric(10,2) not null default 0, -- 18%
  delivery_fee      numeric(10,2) not null default 0,
  total             numeric(10,2) not null default 0, -- grand total charged
  gst_included      boolean not null default true,    -- checkout toggle state
  payu_txnid    text,
  payu_payment_id text,
  points_earned integer not null default 0,
  created_at    timestamptz not null default now()
);

create table if not exists public.order_items (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders(id) on delete cascade,
  product_id  uuid not null references public.products(id),
  name        text not null,                          -- snapshot at purchase time
  price       numeric(10,2) not null,
  quantity    integer not null check (quantity > 0)
);

-- ============================================================
-- LOYALTY POINTS  (ledger = source of truth; profiles.points = cache)
-- 2% of order value, as agreed.
-- ============================================================
create table if not exists public.points_ledger (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  order_id   uuid references public.orders(id) on delete set null,
  delta      integer not null,                        -- +earned / -redeemed
  reason     text,
  created_at timestamptz not null default now()
);

-- ============================================================
-- SAVED MODELS  (community feed likes / wishlist)
-- ============================================================
create table if not exists public.saved_models (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  model_ref  text not null,                           -- model id or URL
  created_at timestamptz not null default now(),
  unique (user_id, model_ref)
);

-- ============================================================
-- STOCK HELPERS  (atomic — prevents overselling)
-- ============================================================
-- Decrement on confirmed order. Returns false if not enough stock.
create or replace function public.decrement_stock(p_product uuid, p_qty integer)
returns boolean
language plpgsql
security definer
as $$
declare ok boolean;
begin
  update public.stock
     set quantity = quantity - p_qty,
         updated_at = now()
   where product_id = p_product
     and quantity - reserved >= p_qty
  returning true into ok;
  return coalesce(ok, false);
end;
$$;

-- Add loyalty points to the cached balance (ledger is written separately).
create or replace function public.increment_points(p_user uuid, p_delta integer)
returns void language plpgsql security definer as $$
begin
  update public.profiles set points = points + p_delta, updated_at = now() where id = p_user;
end;
$$;

-- Upsert from WooCommerce sync (service role only).
create or replace function public.upsert_catalog(
  p_woo bigint, p_sku text, p_name text, p_category text, p_material text,
  p_price numeric, p_regular numeric, p_image text, p_source text, p_qty integer)
returns void
language plpgsql
security definer
as $$
declare v_id uuid;
begin
  insert into public.products (woo_id, sku, name, category, material, price, regular_price, image_url, source_url, updated_at)
  values (p_woo, p_sku, p_name, p_category, p_material, p_price, p_regular, p_image, p_source, now())
  on conflict (woo_id) do update
     set name=excluded.name, sku=excluded.sku, category=excluded.category, material=excluded.material,
         price=excluded.price, regular_price=excluded.regular_price, image_url=excluded.image_url,
         source_url=excluded.source_url, updated_at=now()
  returning id into v_id;

  insert into public.stock (product_id, woo_id, quantity, updated_at)
  values (v_id, p_woo, p_qty, now())
  on conflict (product_id) do update set quantity=excluded.quantity, updated_at=now();
end;
$$;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.profiles      enable row level security;
alter table public.addresses     enable row level security;
alter table public.carts         enable row level security;
alter table public.cart_items    enable row level security;
alter table public.orders        enable row level security;
alter table public.order_items   enable row level security;
alter table public.points_ledger enable row level security;
alter table public.saved_models  enable row level security;
alter table public.products      enable row level security;
alter table public.stock         enable row level security;

-- Catalog + stock: anyone (even signed-out) can read; only service role writes.
create policy "catalog read"  on public.products for select using (true);
create policy "stock read"    on public.stock    for select using (true);

-- Per-user ownership for everything else.
create policy "own profile"   on public.profiles      for all using (auth.uid() = id)       with check (auth.uid() = id);
create policy "own addresses" on public.addresses     for all using (auth.uid() = user_id)  with check (auth.uid() = user_id);
create policy "own cart"      on public.carts         for all using (auth.uid() = user_id)  with check (auth.uid() = user_id);
create policy "own cart items" on public.cart_items   for all
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()));
create policy "own orders"    on public.orders        for select using (auth.uid() = user_id);
create policy "own order items" on public.order_items for select
  using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
create policy "own points"    on public.points_ledger for select using (auth.uid() = user_id);
create policy "own saved"     on public.saved_models  for all using (auth.uid() = user_id)  with check (auth.uid() = user_id);
-- NOTE: orders/order_items are WRITTEN by Edge Functions using the service role
-- (which bypasses RLS) after payment is confirmed — never trusted from the client.

-- ============================================================
-- REALTIME  (live stock to every open app)
-- ============================================================
alter publication supabase_realtime add table public.stock;

-- ============================================================
-- AUTO-CREATE PROFILE ON SIGNUP
-- ============================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email, phone, full_name)
  values (new.id, new.email, new.phone, coalesce(new.raw_user_meta_data->>'full_name',''));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
