# NFIL3D App (Expo / React Native)

One codebase → iOS, Android and web. Catalog, stock, auth and orders come from Supabase; WooCommerce stays the backbone.

## Run
```bash
npm install
npx expo start      # press i / a / w  (iOS / Android / web)
```
Config is in `app.json → expo.extra` (Supabase URL + **publishable** key only — the service-role key never ships).

## Screens & flows
| Route | Purpose |
|-------|---------|
| `app/_layout.tsx` | Auth gate (signed-out → `/login`) + store hydrate |
| `app/login.tsx` | Phone-OTP sign-in (Supabase Auth) |
| `app/(tabs)/` | Home, **Shop**, Models, Learn, Profile |
| `app/(tabs)/shop.tsx` | Filament grid, material filter, **live stock** (realtime), cart badge, tap → detail |
| `app/product/[id].tsx` | Product detail, qty, live stock, Add to cart / Buy now |
| `app/cart.tsx` | Cart lines, qty, remove, ex-GST subtotal |
| `app/checkout.tsx` | Address, delivery, pay method, **GST toggle (adds/removes 18%)**, PayU hand-off |
| `app/orders.tsx` | Order history from Supabase |
| `app/notifications.tsx` | Notifications feed |
| `app/settings.tsx` | **Dark mode toggle**, account links, logout |

## State (`lib/`)
- `store.ts` — cart + GST toggle + theme, persisted to AsyncStorage (no extra deps; `useSyncExternalStore`).
- `theme.ts` — light/dark palettes via `useColors()`.
- `supabase.ts` — client + `exGst()` helper (retail prices are GST-inclusive; shown ex-GST).
- `checkout.ts` — `createOrder()` (writes `orders` + `order_items`, decrements live stock) and `startPayU()` (calls the `payu-initiate` edge function).

## Pricing model
Prices in Supabase are GST-inclusive (as on nfil3d.com). The app shows the **ex-GST** price everywhere; the checkout GST switch adds 18% back on top (`subtotal → +GST → total`). Matches the demo prototype.

## Pending
- **PayU**: `startPayU()` is wired; it returns a live payment URL once `payu-initiate` is deployed and PayU test keys are set as edge-function secrets.
- Home / Models / Learn tabs are stubs to port from the prototype next.
