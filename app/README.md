# NFIL3D App (Expo / React Native)

One codebase → **iOS + Android + Web**, wired to the Supabase backend
(`nfil3d-backend`). WooCommerce stays the stock master; this app reads
products + **live stock** and checks out via PayU.

## Stack working in this scaffold
- **Auth gate** (`app/_layout.tsx`) — routes signed-out users to `/login`.
- **Phone-OTP login** (`app/login.tsx`) — email / Google / Apple add the same way.
- **Tabs** — Home, Shop, Models, Learn, Profile.
- **Shop** (`app/(tabs)/shop.tsx`) — loads filaments, filters by material, and
  subscribes to **realtime stock** (website/app stock changes update instantly).
- **Profile** — shows live N-Coin (loyalty) balance + sign-out.

## Run (from your Windows PC)
```bash
npm install
npx expo start        # scan the QR with Expo Go on your iPhone 15 to preview instantly
```

## Build for the stores (no Mac needed)
```bash
npm i -g eas-cli && eas login
eas build:configure
eas build -p android      # Play Store .aab  (cloud build)
eas build -p ios          # App Store build  (cloud build — no Mac required)
eas submit -p android
eas submit -p ios
```

## Before it runs with data
Put your Supabase URL + anon key into `app.json > expo.extra`
(`supabaseUrl`, `supabaseAnonKey`). Then the Shop pulls live products/stock
once `woo-sync` has run on the backend.

## Next to build out
Port the remaining prototype screens (hero carousel, product detail, cart,
checkout with GST toggle + PayU, orders, notifications, settings/dark mode)
onto these foundations — the design + logic already exist in the Claude demo.
