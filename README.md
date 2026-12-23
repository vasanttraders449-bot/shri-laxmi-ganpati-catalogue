# SHRI LAXMI GANPATI INDUSTRIES — Digital Product Catalogue & Admin Panel

Fast, mobile-first static product catalogue with a built-in **Admin Panel**, **Supabase** database/auth/storage integration, and zero-build deployment for **Netlify** or **Cloudflare Pages**.

## Files
- `index.html` / `styles.css` / `app.js` — Public wholesale catalogue (32 products, live search, category tabs, complete price list, WhatsApp inquiry links, copy/print, lightbox).
- `admin.html` / `admin.css` / `admin.js` — Mobile-friendly Admin Panel (login gate, inline price edit, image upload/change/remove, add new product, delete product, export `products.js`).
- `products.js` — Business info and all 32 default spice items (used as local seed/fallback).
- `supabase/schema.sql` — PostgreSQL schema, Row Level Security policies, `product-images` public bucket, and seed script for all 32 items.
- `supabase-config.js` — Public Supabase Project URL and Anon Key configuration.
- `store.js` — Unified data layer that uses Supabase live when configured, or browser `localStorage` in Local Preview Mode.
- `images/` — Optional folder for original product images (`01.jpg`–`32.jpg`). See `images/README.md`.
- `netlify.toml` & `_headers` — Security and asset caching configuration.

## Connecting Supabase (Live Sync Across All Devices)
1. Create a free project at https://supabase.com.
2. Open **SQL Editor**, paste the contents of `supabase/schema.sql`, and click **Run**.
3. Open **Authentication → Users → Add user** and create your admin email + password.
4. Open **Project Settings → API** and copy your **Project URL** and **Anon / Publishable Key** (never copy your `service_role` secret key).
5. Paste them into `supabase-config.js`:
   ```js
   window.SUPABASE_CONFIG = {
     url: "https://YOUR_PROJECT.supabase.co",
     anonKey: "YOUR_ANON_PUBLIC_KEY",
     bucket: "product-images",
   };
   ```
6. Open `admin.html`, sign in with your admin email/password, and edit prices, upload/change images, add new products, or delete items. Changes appear live on `index.html` instantly!

## Deploying
- **Netlify:** Connect GitHub repo (no build command, publish directory `.`) or drag the folder into Netlify Drop.
- **Cloudflare Pages:** Connect GitHub repo (no build command, output directory `/`).
