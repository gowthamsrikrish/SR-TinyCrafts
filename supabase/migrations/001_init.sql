-- SR Tiny Crafts — Complete Supabase Schema with Strict RLS
-- Run inside Supabase SQL Editor or via `supabase db push`

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Admin allowlist referencing Supabase Auth users
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()
  );
$$;

-- Categories (dynamic, admin-managed)
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  color_theme text NOT NULL DEFAULT 'sky',
  icon text NOT NULL DEFAULT 'palette',
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Products
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sku text NOT NULL UNIQUE,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  images text[] NOT NULL DEFAULT '{}',
  regular_price numeric(10,2) NOT NULL CHECK (regular_price >= 0),
  offer_price numeric(10,2) CHECK (offer_price IS NULL OR offer_price >= 0),
  min_order_qty integer NOT NULL DEFAULT 1 CHECK (min_order_qty >= 1),
  bulk_threshold integer NOT NULL DEFAULT 10 CHECK (bulk_threshold >= 2),
  bulk_order_price numeric(10,2) CHECK (bulk_order_price IS NULL OR bulk_order_price >= 0),
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  is_featured boolean NOT NULL DEFAULT false,
  is_most_ordered boolean NOT NULL DEFAULT false,
  is_upcoming boolean NOT NULL DEFAULT false,
  is_customisable boolean NOT NULL DEFAULT false,
  includes text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Store settings (public storefront metadata)
CREATE TABLE IF NOT EXISTS public.store_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Spinner configuration (single row id = 1)
CREATE TABLE IF NOT EXISTS public.spinner_config (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  is_enabled boolean NOT NULL DEFAULT true,
  min_sets integer NOT NULL DEFAULT 25 CHECK (min_sets >= 1),
  one_spin_per_phone boolean NOT NULL DEFAULT true,
  prizes jsonb NOT NULL DEFAULT '[
    {"id":"try-next","label":"Try Next Time","type":"none","value":0,"weight":35,"color":"#E0F2FE"},
    {"id":"free-set","label":"One Free Set","type":"free_set","value":1,"weight":20,"color":"#DCFCE7"},
    {"id":"pct-5","label":"5% Discount","type":"percent","value":5,"weight":30,"color":"#FEF08A"},
    {"id":"pct-10","label":"10% Discount","type":"percent","value":10,"weight":15,"color":"#FCE7F3"}
  ]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Server-verified spin claims
CREATE TABLE IF NOT EXISTS public.spin_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  coupon_code text NOT NULL UNIQUE,
  prize_id text NOT NULL,
  prize_label text NOT NULL,
  prize_type text NOT NULL CHECK (prize_type IN ('none', 'free_set', 'percent')),
  prize_value numeric(10,2) NOT NULL DEFAULT 0,
  total_sets integer NOT NULL,
  is_used boolean NOT NULL DEFAULT false,
  used_order_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Orders
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code text NOT NULL UNIQUE,
  idempotency_key text NOT NULL UNIQUE,
  customer_name text NOT NULL,
  phone text NOT NULL,
  email text,
  house_no text NOT NULL,
  street text NOT NULL,
  area text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  pincode text NOT NULL,
  delivery_instructions text DEFAULT '',
  payment_method text NOT NULL CHECK (payment_method IN ('razorpay', 'cod')),
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed')),
  order_status text NOT NULL DEFAULT 'new' CHECK (order_status IN ('new', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled')),
  razorpay_order_id text UNIQUE,
  razorpay_payment_id text UNIQUE,
  subtotal numeric(10,2) NOT NULL CHECK (subtotal >= 0),
  bulk_discount numeric(10,2) NOT NULL DEFAULT 0 CHECK (bulk_discount >= 0),
  spinner_discount numeric(10,2) NOT NULL DEFAULT 0 CHECK (spinner_discount >= 0),
  spinner_coupon_code text,
  spinner_prize_label text,
  final_amount numeric(10,2) NOT NULL CHECK (final_amount >= 0),
  total_sets integer NOT NULL CHECK (total_sets >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Order items
CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  sku text NOT NULL,
  unit_price numeric(10,2) NOT NULL CHECK (unit_price >= 0),
  quantity integer NOT NULL CHECK (quantity >= 1),
  line_total numeric(10,2) NOT NULL CHECK (line_total >= 0),
  customisation_note text DEFAULT ''
);

-- Customer Reviews & Feedback
CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL,
  location text DEFAULT 'Hyderabad',
  rating integer NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL,
  image_url text,
  is_approved boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Helpful indexes
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_status ON public.products(status);
CREATE INDEX IF NOT EXISTS idx_orders_phone ON public.orders(phone);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_spin_claims_phone ON public.spin_claims(phone);

-- Updated-at trigger
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_touch ON public.products;
CREATE TRIGGER trg_products_touch
BEFORE UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_orders_touch ON public.orders;
CREATE TRIGGER trg_orders_touch
BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Enable RLS on ALL tables
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.spinner_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.spin_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- Admin allowlist policies
CREATE POLICY "Admins can view own row" ON public.admin_users
  FOR SELECT USING (auth.uid() = user_id);

-- Public read policies (catalog & store config only)
CREATE POLICY "Public read active categories" ON public.categories
  FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "Admin write categories" ON public.categories
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read active products" ON public.products
  FOR SELECT USING (status = 'active' OR public.is_admin());
CREATE POLICY "Admin write products" ON public.products
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read store settings" ON public.store_settings
  FOR SELECT USING (true);
CREATE POLICY "Admin write store settings" ON public.store_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read spinner config" ON public.spinner_config
  FOR SELECT USING (true);
CREATE POLICY "Admin write spinner config" ON public.spinner_config
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read approved reviews" ON public.reviews
  FOR SELECT USING (is_approved = true OR public.is_admin());
CREATE POLICY "Admin write reviews" ON public.reviews
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Strict orders/items/spin_claims: admin read/update only; customer writes via service_role Edge Functions
CREATE POLICY "Admin manage orders" ON public.orders
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admin manage order items" ON public.order_items
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admin read spin claims" ON public.spin_claims
  FOR SELECT USING (public.is_admin());

-- Storage bucket for admin-uploaded product images
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public view product images" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');

CREATE POLICY "Admin upload product images" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

CREATE POLICY "Admin update product images" ON storage.objects
  FOR UPDATE USING (bucket_id = 'product-images' AND public.is_admin());

CREATE POLICY "Admin delete product images" ON storage.objects
  FOR DELETE USING (bucket_id = 'product-images' AND public.is_admin());
