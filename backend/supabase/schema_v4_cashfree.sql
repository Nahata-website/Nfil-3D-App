-- ============================================================
-- NFIL3D App — Schema v4: Cashfree online payments (2026-12-11)
-- ============================================================

-- 1. Online orders use payment_mode 'cashfree' (PayU kept for old rows)
alter table public.orders drop constraint if exists orders_payment_mode_check;
alter table public.orders add constraint orders_payment_mode_check
  check (payment_mode in ('payu', 'cod', 'cashfree'));

alter table public.orders
  add column if not exists cf_order_id text,
  add column if not exists cf_payment_id text,
  add column if not exists shipping_address jsonb;

-- 2. Server-computed totals for every order (COD and online).
--    Stock is reduced immediately for COD; for online orders only after
--    Cashfree confirms payment (done by the cashfree Edge Function).
create or replace function public.order_item_after_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare o record; v_retail numeric; v_base numeric;
begin
  select * into o from public.orders where id = new.order_id;
  if o.payment_mode = 'cod' then
    perform public.decrement_stock(new.product_id, new.quantity);
  end if;
  if o.status in ('pending', 'cod_confirmed') then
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
revoke execute on function public.order_item_after_insert() from public, anon, authenticated;
