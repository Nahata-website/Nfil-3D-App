# NFIL3D — Backend Starter (Phase 1–3)

Production backend foundation for the NFIL3D app. WooCommerce (nfil3d.com)
stays the **inventory master**; Supabase owns app data (auth, cart, orders,
loyalty points, saved models) and mirrors products + live stock. Payments
go through **PayU hosted checkout**.

```
App (React Native) / Web  ──►  Supabase (Postgres + Auth + Realtime)
                                   ▲            │
          WooCommerce  ──sync/webhook──┘        └──►  PayU (hosted checkout)
          (nfil3d.com, master stock)                  success webhook ──┘
```

## What's in here
| File | Purpose | Phase |
|---|---|---|
| `supabase/schema.sql` | DB schema: users, products, stock, cart, orders, points + RLS + realtime + atomic stock | 1 |
| `supabase/functions/woo-sync` | Pull all products/stock from WooCommerce (run on a schedule) | 2 |
| `supabase/functions/woo-webhook` | Instant stock updates from the website | 2 |
| `supabase/functions/payu-initiate` | Server-computed amount + PayU request hash | 3 |
| `supabase/functions/payu-webhook` | Verifies PayU result, marks paid, decrements stock, awards 2% points | 3 |
| `.env.example` | Every credential needed (copy to `.env`, fill in) | — |

## Deploy (once you've created the accounts)
```bash
# 1. Install CLI + log in
npm i -g supabase && supabase login
# 2. Link your project
supabase link --project-ref <your-project-ref>
# 3. Create the database
supabase db push            # or paste schema.sql into the SQL editor
# 4. Set secrets (from your .env)
supabase secrets set --env-file .env
# 5. Deploy the functions
supabase functions deploy woo-sync woo-webhook payu-initiate payu-webhook
```
Then: schedule `woo-sync` (Supabase cron, e.g. every 15 min), register the
`woo-webhook` URL in WooCommerce (Product updated event), and point your
PayU dashboard's callback at the `payu-webhook` URL.

## Security notes
- `SERVICE_ROLE_KEY` is server-only — it is never in the app bundle.
- Orders/stock are only written by Edge Functions after PayU confirms payment;
  the client can never set its own price or mark an order paid.
- Stock decrement is atomic (`decrement_stock`) so the last unit can't oversell.
- PayU is verified by reverse-hash before any order is confirmed.

## What I need from you to take this live
1. **Supabase** — create a free project, send me the project ref + keys (or add me).
2. **WooCommerce REST API** — generate Consumer Key/Secret (Read access is enough for sync).
3. **PayU** — merchant account + KYC (GST, PAN, bank). Send Merchant Key + Salt (test keys first).
4. Confirm: website stays the stock master. ✅ (assumed)

## Next phases (not in this folder yet)
- **Phase 4** — rebuild the app UI as React Native, wired to this backend.
- **Phase 5** — web build (PWA from the same codebase).
- **Phase 6** — App Store + Play Store submission.
