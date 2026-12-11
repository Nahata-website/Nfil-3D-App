-- ============================================================
-- NFIL3D App — Schema v3: access + security fix (2026-12-11)
-- Applies schema_v2 (never applied) and fixes:
--  * signed-in users had no table privileges (all writes refused)
--  * backend-only SECURITY DEFINER functions were callable by anyone
--  * COD orders trusted client prices/totals and client stock decrement
--  * hourly woo-sync cron timed out after pg_net's 5 s default
-- ============================================================

-- ---------- 1. schema_v2 columns / tables ----------
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending','paid','cod_confirmed','packed','shipped','delivered','cancelled','refunded'));
alter table public.orders
  add column if not exists woo_order_id bigint unique,
  add column if not exists tracking_url text,
  add column if not exists awb_number text,
  add column if not exists updated_at timestamptz not null default now();
alter table public.orders add constraint orders_delivery_fee_nonneg check (delivery_fee >= 0) not valid;

alter table public.profiles add column if not exists is_admin boolean not null default false;

create or replace function public.is_admin_user()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and is_admin);
$$;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null, body text not null,
  type text not null default 'order',
  order_id uuid references public.orders(id) on delete set null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.notifications enable row level security;

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  author_name text not null, handle text not null, title text not null, caption text,
  material text default 'PLA+', printer text default 'NFIL3D N2', image_url text not null,
  is_contest boolean not null default false,
  likes_count integer not null default 0, boosts_count integer not null default 0,
  approved boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.community_likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null default 'like' check (kind in ('like','boost')),
  created_at timestamptz not null default now(),
  unique (post_id, user_id, kind)
);
create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  author_name text not null, body text not null,
  created_at timestamptz not null default now()
);
alter table public.community_posts enable row level security;
alter table public.community_likes enable row level security;
alter table public.community_comments enable row level security;

insert into storage.buckets (id, name, public) values ('community-media','community-media', true)
on conflict (id) do nothing;

do $$ begin alter publication supabase_realtime add table public.orders; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.notifications; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.stock; exception when duplicate_object then null; end $$;

-- ---------- 2. table privileges (RLS still decides which rows) ----------
revoke all on all tables in schema public from anon, authenticated;
grant select on public.products, public.stock to anon, authenticated;
grant select on public.community_posts, public.community_likes, public.community_comments to anon, authenticated;

grant select, insert, update, delete on public.carts, public.cart_items, public.addresses, public.saved_models to authenticated;
grant select, insert on public.orders, public.order_items to authenticated;
grant update (status, tracking_url, awb_number) on public.orders to authenticated;   -- admins only, via policy
grant select on public.points_ledger to authenticated;
grant select, update (read) on public.notifications to authenticated;
grant insert, update on public.community_posts to authenticated;
grant insert, delete on public.community_likes to authenticated;
grant insert on public.community_comments to authenticated;
-- profiles: users may edit name/phone/avatar only — never points or is_admin
grant select on public.profiles to authenticated;
grant insert (id, full_name, phone, email, avatar_url) on public.profiles to authenticated;
grant update (full_name, phone, avatar_url, updated_at) on public.profiles to authenticated;

-- ---------- 3. RLS policies (auth.uid() wrapped in select for speed) ----------
drop policy if exists "catalog read" on public.products;
drop policy if exists "stock read" on public.stock;

drop policy if exists "own profile" on public.profiles;
create policy "own profile read" on public.profiles for select to authenticated using (id = (select auth.uid()) or public.is_admin_user());
create policy "own profile insert" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "own profile update" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "own addresses" on public.addresses;
create policy "own addresses" on public.addresses for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "own cart" on public.carts;
create policy "own cart" on public.carts for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "own cart items" on public.cart_items;
create policy "own cart items" on public.cart_items for all to authenticated
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = (select auth.uid())));
drop policy if exists "own saved" on public.saved_models;
create policy "own saved" on public.saved_models for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "own points" on public.points_ledger;
create policy "own points" on public.points_ledger for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "own orders" on public.orders;
drop policy if exists "Admins read all orders" on public.orders;
drop policy if exists "Admins update all orders" on public.orders;
create policy "orders read" on public.orders for select to authenticated using (user_id = (select auth.uid()) or public.is_admin_user());
create policy "orders create own" on public.orders for insert to authenticated with check (
  user_id = (select auth.uid()) and status in ('pending','cod_confirmed')
  and payu_payment_id is null and coalesce(points_earned,0) = 0 and woo_order_id is null);
create policy "orders admin update" on public.orders for update to authenticated using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "own order items" on public.order_items;
create policy "order items read" on public.order_items for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = (select auth.uid()) or public.is_admin_user())));
create policy "order items add to own new order" on public.order_items for insert to authenticated with check (
  exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())
          and o.status in ('pending','cod_confirmed') and o.created_at > now() - interval '15 minutes'));

drop policy if exists "Users read own notifications" on public.notifications;
drop policy if exists "Users mark own notifications read" on public.notifications;
create policy "own notifications read" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "own notifications mark read" on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "Public read approved posts" on public.community_posts;
drop policy if exists "Authenticated create posts" on public.community_posts;
drop policy if exists "Owners or admin update posts" on public.community_posts;
create policy "posts read" on public.community_posts for select using (approved or user_id = (select auth.uid()) or public.is_admin_user());
create policy "posts create own" on public.community_posts for insert to authenticated with check (user_id = (select auth.uid()));
create policy "posts update own or admin" on public.community_posts for update to authenticated using (user_id = (select auth.uid()) or public.is_admin_user());
drop policy if exists "Public read likes" on public.community_likes;
drop policy if exists "Users toggle own likes" on public.community_likes;
create policy "likes read" on public.community_likes for select using (true);
create policy "likes own" on public.community_likes for insert to authenticated with check (user_id = (select auth.uid()));
create policy "likes remove own" on public.community_likes for delete to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Public read comments" on public.community_comments;
drop policy if exists "Users create comments" on public.community_comments;
create policy "comments read" on public.community_comments for select using (true);
create policy "comments create own" on public.community_comments for insert to authenticated with check (user_id = (select auth.uid()));

-- ---------- 4. lock backend-only functions ----------
alter function public.decrement_stock(uuid, integer) set search_path = public;
alter function public.increment_points(uuid, integer) set search_path = public;
alter function public.upsert_catalog(bigint,text,text,text,text,numeric,numeric,text,text,integer) set search_path = public;
alter function public.handle_new_user() set search_path = public;
revoke execute on function public.decrement_stock(uuid, integer) from public, anon, authenticated;
revoke execute on function public.increment_points(uuid, integer) from public, anon, authenticated;
revoke execute on function public.upsert_catalog(bigint,text,text,text,text,numeric,numeric,text,text,integer) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.decrement_stock(uuid, integer), public.increment_points(uuid, integer),
  public.upsert_catalog(bigint,text,text,text,text,numeric,numeric,text,text,integer) to service_role;
revoke execute on function public.is_admin_user() from public, anon;
grant execute on function public.is_admin_user() to authenticated, service_role;

-- ---------- 5. server-trusted order lines ----------
-- Price always comes from the catalog, never from the app.
create or replace function public.order_item_server_price()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_price numeric; v_name text;
begin
  select price, name into v_price, v_name from public.products where id = new.product_id and active;
  if v_price is null then raise exception 'Product % is not available', new.product_id; end if;
  new.price := v_price; new.name := v_name;
  return new;
end $$;
drop trigger if exists trg_order_item_price on public.order_items;
create trigger trg_order_item_price before insert on public.order_items
  for each row execute function public.order_item_server_price();

-- COD: recompute totals from catalog prices and reserve stock (PayU orders are
-- handled by payu-initiate / payu-webhook with the service role).
create or replace function public.order_item_after_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare o record; v_retail numeric; v_base numeric;
begin
  select * into o from public.orders where id = new.order_id;
  if o.payment_mode = 'cod' then
    perform public.decrement_stock(new.product_id, new.quantity);
    select coalesce(sum(price * quantity), 0) into v_retail from public.order_items where order_id = new.order_id;
    v_base := round(v_retail / 1.18, 2);
    update public.orders set
      subtotal_excl_gst = v_base,
      gst_amount = case when gst_included then round(v_retail - v_base, 2) else 0 end,
      total = (case when gst_included then v_retail else v_base end) + greatest(delivery_fee, 0),
      updated_at = now()
    where id = new.order_id;
  end if;
  return new;
end $$;
drop trigger if exists trg_order_item_after on public.order_items;
create trigger trg_order_item_after after insert on public.order_items
  for each row execute function public.order_item_after_insert();
revoke execute on function public.order_item_server_price(), public.order_item_after_insert() from public, anon, authenticated;

-- ---------- 6. order status -> in-app notification (schema_v2) ----------
create or replace function public.notify_on_order_status()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_title text;
begin
  if (tg_op = 'INSERT' and new.status in ('paid','cod_confirmed'))
     or (tg_op = 'UPDATE' and old.status is distinct from new.status) then
    v_title := case new.status
      when 'paid' then 'Payment Confirmed' when 'cod_confirmed' then 'Order Confirmed (COD)'
      when 'packed' then 'Order Packed' when 'shipped' then 'Order Shipped'
      when 'delivered' then 'Order Delivered' when 'cancelled' then 'Order Cancelled'
      when 'refunded' then 'Refund Processed' else 'Order Updated' end;
    if new.user_id is not null then
      insert into public.notifications (user_id, title, body, type, order_id)
      values (new.user_id, v_title,
              'Order ' || coalesce(new.order_no::text, left(new.id::text, 8)) || ' is now ' || replace(new.status, '_', ' ') || '.',
              'order', new.id);
    end if;
  end if;
  return new;
end $$;
drop trigger if exists trg_notify_order_status on public.orders;
create trigger trg_notify_order_status after insert or update on public.orders
  for each row execute function public.notify_on_order_status();
revoke execute on function public.notify_on_order_status() from public, anon, authenticated;

-- ---------- 7. indexes on foreign keys ----------
create index if not exists addresses_user_idx on public.addresses(user_id);
create index if not exists cart_items_product_idx on public.cart_items(product_id);
create index if not exists order_items_order_idx on public.order_items(order_id);
create index if not exists order_items_product_idx on public.order_items(product_id);
create index if not exists orders_address_idx on public.orders(address_id);
create index if not exists orders_user_idx on public.orders(user_id);
create index if not exists points_ledger_order_idx on public.points_ledger(order_id);
create index if not exists points_ledger_user_idx on public.points_ledger(user_id);
create index if not exists notifications_user_idx on public.notifications(user_id);

-- ---------- 8. allow the app's profile upsert (id stays locked by RLS) ----------
grant update (id) on public.profiles to authenticated;

-- ---------- 9. hourly sync: wait up to 150 s (pg_net default is 5 s) ----------
select cron.alter_job(jobid, command := $job$
  select net.http_post(
    url := 'https://fkxgxmvqkgrecmflsrwm.supabase.co/functions/v1/woo-sync',
    headers := '{"Authorization":"Bearer sb_publishable_qc36EpE-pMjEe0GhjPxH6g_mDN1BpEP","Content-Type":"application/json"}'::jsonb,
    body := '{}'::jsonb,
    timeout_milliseconds := 150000
  );
$job$) from cron.job where jobname = 'woo-sync-hourly';
