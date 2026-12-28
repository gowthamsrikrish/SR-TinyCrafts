# SR Tiny Crafts — E-Commerce Website

*Little Hands, Big Creativity!*

A playful, mobile-first, static-exported **Next.js + Tailwind CSS** e-commerce storefront hosted on **GitHub Pages**, backed by **Supabase** (PostgreSQL with strict RLS, Auth, Storage, and Edge Functions for secure server-side Razorpay verification, duplicate-order prevention, and Lucky Spin enforcement).

## Features Included
- **Instagram-matched `@sr_tinycrafts` Design System:** Warm pastel surfaces, `Fredoka` + `Nunito Sans` typography, bunting flags, pink-and-yellow `₹` price badges, rounded craft cards, and WCAG-friendly contrast.
- **12-Section Homepage:** Header with logo/search/cart/WhatsApp, Hero banner, Most Ordered, DIY Themes (all 9 categories + dynamic admin categories), Return Gifts, Customised Gifts, Customer Feedback & Reviews, Upcoming Items, Bulk Order Lucky Spin Wheel (25+ sets), About SR Tiny Crafts, Contact & Socials, Footer with policies.
- **Shopping Cart Drawer:** Quantity controls, bulk/offer discount breakdown, auto-applied Lucky Spin reward, **Send Items to Seller (WhatsApp)**, and **Proceed to Checkout**.
- **Secure Checkout & Payments:** Full delivery address form, **Razorpay UPI / Online Payment** verified server-side via HMAC-SHA256 in a Supabase Edge Function, **Cash on Delivery (Pending)**, unique Order IDs, idempotency keys, and optional Resend email confirmations.
- **Admin Dashboard (`/admin/`):** Protected by Supabase Auth + `public.admin_users` allowlist; manage products with multi-image upload to Supabase Storage, dynamic categories, orders, reviews, and Lucky Spin rules.

## Local Development

```bash
npm install
npm run test:pricing
npm run dev
```

Open `http://localhost:3000`. Even without Supabase env vars, the storefront loads cleanly in **preview mode** with the seeded `@sr_tinycrafts` catalog and starter images.

## Deploy Frontend to GitHub Pages
1. Push this repository to GitHub (`main` branch).
2. Go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Go to **Settings → Secrets and variables → Actions**:
   - **Secrets:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`
   - **Variables:**
     - `NEXT_PUBLIC_WHATSAPP_NUMBER` = `919966635247`
     - `NEXT_PUBLIC_BASE_PATH` = `/SR-TinyCrafts` (set to your exact GitHub repo name, or leave empty if using a custom domain)
4. Trigger the **Deploy SR Tiny Crafts to GitHub Pages** workflow.

## Deploy Supabase Backend & Razorpay Verification
1. Run `supabase/migrations/001_init.sql` in the **Supabase SQL Editor**.
2. Run `supabase/seed.sql` to populate all 9 categories, starter products, reviews, and settings.
3. Create your admin user in **Supabase Auth → Users**, then grant admin access:
   ```sql
   INSERT INTO public.admin_users (user_id, email)
   VALUES ('YOUR_AUTH_USER_UUID', 'admin@srtinycrafts.com');
   ```
4. Set server-only secrets & deploy the 3 Edge Functions:
   ```bash
   supabase secrets set RAZORPAY_KEY_ID=rzp_live_xxx RAZORPAY_KEY_SECRET=xxx ALLOWED_ORIGIN=https://your-username.github.io
   # Optional order confirmation emails:
   supabase secrets set RESEND_API_KEY=re_xxx RESEND_FROM_EMAIL="SR Tiny Crafts <orders@yourdomain.com>"

   supabase functions deploy create-order
   supabase functions deploy verify-payment
   supabase functions deploy spin-wheel
   ```

## Important Security Notes
- Never commit `.env.local` or `RAZORPAY_KEY_SECRET`.
- Orders are **never** marked `paid` on the frontend; only `verify-payment` marks an order paid after cryptographic HMAC-SHA256 verification.
- Duplicate orders and double payment processing are blocked via `idempotency_key` and unique `razorpay_payment_id` constraints.
