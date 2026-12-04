# NFIL3D App

3D-printing e-commerce + community app for [nfil3d.com](https://nfil3d.com).

## Monorepo layout

| Folder | What it is |
|--------|------------|
| `backend/` | Supabase backend — Postgres schema, RLS, edge functions (WooCommerce sync + webhook, PayU checkout), seed data, cron |
| `app/` | React Native (Expo / expo-router) app — iOS, Android & web from one codebase |

## Architecture

- **WooCommerce** (nfil3d.com) stays the catalog + order backbone.
- **Supabase** holds app data (auth, carts, orders, points, saved models) and mirrors catalog + **real-time stock**.
- **Sync:** hourly `woo-sync` full reconcile (pg_cron) + instant `woo-webhook` on stock change.
- **Payments:** PayU hosted checkout (`payu-initiate` / `payu-webhook`), server-computed amounts, reverse-hash verified.

## Backend setup
See `backend/README.md`. Order: `schema.sql` → `seed_products.sql` → deploy functions → `cron.sql`.

## App setup
```
cd app
npm install
npx expo start
```
Config (Supabase URL + publishable key) lives in `app/app.json` under `expo.extra`.
