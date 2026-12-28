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
import { calculateCartTotals, type CartTotals } from "@/lib/pricing";
import type { AppliedSpinReward, CartItem, Product } from "@/lib/types";
import { useStore } from "./StoreProvider";

const CART_STORAGE_KEY = "sr_tiny_crafts_cart_v1";
const REWARD_STORAGE_KEY = "sr_tiny_crafts_spin_reward_v1";

interface CartContextValue {
  items: CartItem[];
  appliedReward: AppliedSpinReward | null;
  totals: CartTotals;
  isDrawerOpen: boolean;
  toastMessage: string | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (product: Product, quantity?: number, customisationNote?: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  updateNote: (productId: string, note: string) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  applySpinReward: (reward: AppliedSpinReward | null) => void;
  dismissToast: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { spinnerConfig } = useStore();
  const [items, setItems] = useState<CartItem[]>([]);
  const [appliedReward, setAppliedReward] = useState<AppliedSpinReward | null>(
    null
  );
  const [hydrated, setHydrated] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) setItems(parsed);
      }
      const savedReward = localStorage.getItem(REWARD_STORAGE_KEY);
      if (savedReward) {
        setAppliedReward(JSON.parse(savedReward));
      }
    } catch {
      // ignore corrupted storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore quota errors
    }
  }, [items, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (appliedReward) {
        localStorage.setItem(REWARD_STORAGE_KEY, JSON.stringify(appliedReward));
      } else {
        localStorage.removeItem(REWARD_STORAGE_KEY);
      }
    } catch {
      // ignore quota errors
    }
  }, [appliedReward, hydrated]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  const addItem = useCallback(
    (product: Product, quantity = 1, customisationNote?: string) => {
      const safeQty = Math.max(product.min_order_qty || 1, Math.floor(quantity));
      setItems((prev) => {
        const idx = prev.findIndex((i) => i.product.id === product.id);
        if (idx >= 0) {
          const next = [...prev];
          const updatedQty = next[idx].quantity + Math.max(1, Math.floor(quantity));
          next[idx] = {
            ...next[idx],
            product,
            quantity:
              !product.is_upcoming && product.stock > 0
                ? Math.min(updatedQty, product.stock)
                : updatedQty,
            customisationNote: customisationNote ?? next[idx].customisationNote,
          };
          return next;
        }
        return [
          ...prev,
          {
            product,
            quantity:
              !product.is_upcoming && product.stock > 0
                ? Math.min(safeQty, product.stock)
                : safeQty,
            customisationNote,
          },
        ];
      });
      showToast(`Added ${product.name} to your cart!`);
    },
    [showToast]
  );

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((i) => i.product.id !== productId);
      }
      return prev.map((i) => {
        if (i.product.id !== productId) return i;
        const maxQty =
          !i.product.is_upcoming && i.product.stock > 0
            ? i.product.stock
            : 9999;
        return {
          ...i,
          quantity: Math.min(Math.max(1, Math.floor(quantity)), maxQty),
        };
      });
    });
  }, []);

  const updateNote = useCallback((productId: string, note: string) => {
    setItems((prev) =>
      prev.map((i) =>
        i.product.id === productId ? { ...i, customisationNote: note } : i
      )
    );
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedReward(null);
  }, []);

  const totals = useMemo(
    () => calculateCartTotals(items, appliedReward, spinnerConfig.min_sets || 25),
    [items, appliedReward, spinnerConfig.min_sets]
  );

  const value = useMemo(
    () => ({
      items,
      appliedReward,
      totals,
      isDrawerOpen,
      toastMessage,
      openDrawer: () => setIsDrawerOpen(true),
      closeDrawer: () => setIsDrawerOpen(false),
      addItem,
      updateQuantity,
      updateNote,
      removeItem,
      clearCart,
      applySpinReward: setAppliedReward,
      dismissToast: () => setToastMessage(null),
    }),
    [
      items,
      appliedReward,
      totals,
      isDrawerOpen,
      toastMessage,
      addItem,
      updateQuantity,
      updateNote,
      removeItem,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
