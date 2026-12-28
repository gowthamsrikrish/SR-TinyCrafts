import {
  DEFAULT_SPINNER_CONFIG,
  DEFAULT_STORE_SETTINGS,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
  SEED_REVIEWS,
} from "./seed-data";
import { isSupabaseConfigured, supabase } from "./supabase";
import type {
  Category,
  Product,
  Review,
  SpinnerConfig,
  StoreSettings,
} from "./types";

export interface StoreBundle {
  categories: Category[];
  products: Product[];
  reviews: Review[];
  spinnerConfig: SpinnerConfig;
  settings: StoreSettings;
  source: "supabase" | "preview";
}

export async function loadStoreBundle(): Promise<StoreBundle> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      categories: SEED_CATEGORIES,
      products: SEED_PRODUCTS,
      reviews: SEED_REVIEWS,
      spinnerConfig: DEFAULT_SPINNER_CONFIG,
      settings: DEFAULT_STORE_SETTINGS,
      source: "preview",
    };
  }

  try {
    const [catRes, prodRes, revRes, spinRes, setRes] = await Promise.all([
      supabase
        .from("categories")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("products")
        .select("*")
        .eq("status", "active")
        .order("created_at", { ascending: false }),
      supabase
        .from("reviews")
        .select("*")
        .eq("is_approved", true)
        .order("created_at", { ascending: false }),
      supabase.from("spinner_config").select("*").eq("id", 1).maybeSingle(),
      supabase
        .from("store_settings")
        .select("value")
        .eq("key", "general")
        .maybeSingle(),
    ]);

    const categories =
      !catRes.error && catRes.data?.length
        ? (catRes.data as Category[])
        : SEED_CATEGORIES;
    const products =
      !prodRes.error && prodRes.data?.length
        ? (prodRes.data as Product[]).map((p) => ({
            ...p,
            regular_price: Number(p.regular_price),
            offer_price: p.offer_price !== null ? Number(p.offer_price) : null,
            bulk_order_price:
              p.bulk_order_price !== null ? Number(p.bulk_order_price) : null,
            includes: Array.isArray(p.includes) ? p.includes : [],
            images: Array.isArray(p.images) ? p.images : [],
          }))
        : SEED_PRODUCTS;
    const reviews =
      !revRes.error && revRes.data?.length
        ? (revRes.data as Review[])
        : SEED_REVIEWS;
    const spinnerConfig =
      !spinRes.error && spinRes.data
        ? (spinRes.data as SpinnerConfig)
        : DEFAULT_SPINNER_CONFIG;
    const settings =
      !setRes.error && setRes.data?.value
        ? { ...DEFAULT_STORE_SETTINGS, ...(setRes.data.value as Partial<StoreSettings>) }
        : DEFAULT_STORE_SETTINGS;

    return {
      categories,
      products,
      reviews,
      spinnerConfig,
      settings,
      source: "supabase",
    };
  } catch (err) {
    console.error("Failed to fetch Supabase storefront data, falling back:", err);
    return {
      categories: SEED_CATEGORIES,
      products: SEED_PRODUCTS,
      reviews: SEED_REVIEWS,
      spinnerConfig: DEFAULT_SPINNER_CONFIG,
      settings: DEFAULT_STORE_SETTINGS,
      source: "preview",
    };
  }
}
