-- ============================================================
-- NFIL3D App — Schema v2 (Automation, Community, Notifications, Admin)
-- Run after schema.sql via Supabase SQL Editor or `supabase db push`
-- ============================================================

-- 1. Orders: add 'packed' status + WooCommerce sync & tracking columns
alter table public.orders
  drop constraint if exists orders_status_check;

alter table public.orders
  add constraint orders_status_check
  check (status in ('pending','paid','cod_confirmed','packed','shipped','delivered','cancelled','refunded'));

alter table public.orders
  add column if not exists woo_order_id bigint unique,
  add column if not exists tracking_url text,
  add column if not exists awb_number text,
  add column if not exists updated_at timestamptz not null default now();

-- 2. Profiles: admin flag
alter table public.profiles
  add column if not exists is_admin boolean not null default false;

-- Helper function to check admin status without recursive RLS
create or replace function public.is_admin_user()
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and is_admin = true
  );
$$;

-- 3. Notifications table (order updates, stock alerts, challenge updates)
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  title      text not null,
  body       text not null,
  type       text not null default 'order', -- order | promo | community | system
  order_id   uuid references public.orders(id) on delete set null,
  read       boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;

drop policy if exists "Users read own notifications" on public.notifications;
create policy "Users read own notifications"
  on public.notifications for select
  using (auth.uid() = user_id);

drop policy if exists "Users mark own notifications read" on public.notifications;
create policy "Users mark own notifications read"
  on public.notifications for update
  using (auth.uid() = user_id);

-- Auto-create notification whenever an order status changes
create or replace function public.notify_on_order_status()
returns trigger
language plpgsql
security definer
as $$
declare
  v_title text;
  v_body  text;
begin
  if (TG_OP = 'INSERT' and new.status in ('paid', 'cod_confirmed')) or
     (TG_OP = 'UPDATE' and old.status is distinct from new.status) then
    v_title := case new.status
      when 'paid' then 'Payment Confirmed'
      when 'cod_confirmed' then 'Order Confirmed (COD)'
      when 'packed' then 'Order Packed'
      when 'shipped' then 'Order Shipped'
      when 'delivered' then 'Order Delivered'
      when 'cancelled' then 'Order Cancelled'
      when 'refunded' then 'Refund Processed'
      else 'Order Updated'
    end;
    v_body := 'Order ' || coalesce(new.order_no, left(new.id::text, 8)) || ' is now ' || replace(new.status, '_', ' ') || '.';
    if new.user_id is not null then
      insert into public.notifications (user_id, title, body, type, order_id)
      values (new.user_id, v_title, v_body, 'order', new.id);
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notify_order_status on public.orders;
create trigger trg_notify_order_status
  after insert or update on public.orders
  for each row execute function public.notify_on_order_status();

-- 4. Community Posts, Likes, Comments & Competition Entries
create table if not exists public.community_posts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete set null,
  author_name text not null,
  handle      text not null,
  title       text not null,
  caption     text,
  material    text default 'PLA+',
  printer     text default 'NFIL3D N2',
  image_url   text not null,
  is_contest  boolean not null default false,
  likes_count integer not null default 0,
  boosts_count integer not null default 0,
  approved    boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.community_likes (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.community_posts(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  kind       text not null default 'like' check (kind in ('like', 'boost')),
  created_at timestamptz not null default now(),
  unique (post_id, user_id, kind)
);

create table if not exists public.community_comments (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.community_posts(id) on delete cascade,
  user_id     uuid references auth.users(id) on delete set null,
  author_name text not null,
  body        text not null,
  created_at  timestamptz not null default now()
);

alter table public.community_posts enable row level security;
alter table public.community_likes enable row level security;
alter table public.community_comments enable row level security;

drop policy if exists "Public read approved posts" on public.community_posts;
create policy "Public read approved posts"
  on public.community_posts for select
  using (approved = true or auth.uid() = user_id or public.is_admin_user());

drop policy if exists "Authenticated create posts" on public.community_posts;
create policy "Authenticated create posts"
  on public.community_posts for insert
  with check (auth.uid() is not null);

drop policy if exists "Owners or admin update posts" on public.community_posts;
create policy "Owners or admin update posts"
  on public.community_posts for update
  using (auth.uid() = user_id or public.is_admin_user());

drop policy if exists "Public read likes" on public.community_likes;
create policy "Public read likes" on public.community_likes for select using (true);

drop policy if exists "Users toggle own likes" on public.community_likes;
create policy "Users toggle own likes" on public.community_likes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Public read comments" on public.community_comments;
create policy "Public read comments" on public.community_comments for select using (true);

drop policy if exists "Users create comments" on public.community_comments;
create policy "Users create comments" on public.community_comments
  for insert with check (auth.uid() is not null);

-- 5. Admin policies on Orders
drop policy if exists "Admins read all orders" on public.orders;
create policy "Admins read all orders"
  on public.orders for select
  using (auth.uid() = user_id or public.is_admin_user());

drop policy if exists "Admins update all orders" on public.orders;
create policy "Admins update all orders"
  on public.orders for update
  using (public.is_admin_user());

-- 6. Storage bucket for community photos
insert into storage.buckets (id, name, public)
values ('community-media', 'community-media', true)
on conflict (id) do nothing;

-- 7. Realtime publication for orders & notifications
do $$
begin
  alter publication supabase_realtime add table public.orders;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception when duplicate_object then null;
end $$;
