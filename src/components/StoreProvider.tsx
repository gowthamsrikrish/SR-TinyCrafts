"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { loadStoreBundle } from "@/lib/data";
import {
  DEFAULT_SPINNER_CONFIG,
  DEFAULT_STORE_SETTINGS,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
  SEED_REVIEWS,
} from "@/lib/seed-data";
import type {
  Category,
  Product,
  Review,
  SpinnerConfig,
  StoreSettings,
} from "@/lib/types";

interface StoreContextValue {
  categories: Category[];
  products: Product[];
  reviews: Review[];
  spinnerConfig: SpinnerConfig;
  settings: StoreSettings;
  source: "supabase" | "preview";
  loading: boolean;
  refreshStore: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue>({
  categories: SEED_CATEGORIES,
  products: SEED_PRODUCTS,
  reviews: SEED_REVIEWS,
  spinnerConfig: DEFAULT_SPINNER_CONFIG,
  settings: DEFAULT_STORE_SETTINGS,
  source: "preview",
  loading: true,
  refreshStore: async () => {},
});

export function StoreProvider({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useState<Category[]>(SEED_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [reviews, setReviews] = useState<Review[]>(SEED_REVIEWS);
  const [spinnerConfig, setSpinnerConfig] = useState<SpinnerConfig>(
    DEFAULT_SPINNER_CONFIG
  );
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [source, setSource] = useState<"supabase" | "preview">("preview");
  const [loading, setLoading] = useState(true);

  const refreshStore = useCallback(async () => {
    setLoading(true);
    const bundle = await loadStoreBundle();
    setCategories(bundle.categories);
    setProducts(bundle.products);
    setReviews(bundle.reviews);
    setSpinnerConfig(bundle.spinnerConfig);
    setSettings(bundle.settings);
    setSource(bundle.source);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refreshStore();
  }, [refreshStore]);

  const value = useMemo(
    () => ({
      categories,
      products,
      reviews,
      spinnerConfig,
      settings,
      source,
      loading,
      refreshStore,
    }),
    [categories, products, reviews, spinnerConfig, settings, source, loading, refreshStore]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  return useContext(StoreContext);
}
