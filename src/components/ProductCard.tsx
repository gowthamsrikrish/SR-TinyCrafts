"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, Minus, Plus, ShoppingCart, Sparkles } from "lucide-react";
import { formatINR, getProductUnitPricing } from "@/lib/pricing";
import { getPublicAssetPath } from "@/lib/supabase";
import type { Product } from "@/lib/types";
import { useCart } from "./CartProvider";

export function ProductCard({
  product,
  categoryName,
}: {
  product: Product;
  categoryName?: string;
}) {
  const { addItem } = useCart();
  const [qty, setQty] = useState(Math.max(1, product.min_order_qty || 1));
  const pricing = getProductUnitPricing(product, qty);
  const outOfStock = !product.is_upcoming && product.stock <= 0;

  return (
    <article className="craft-card flex h-full flex-col overflow-hidden">
      {/* Image Area */}
      <div className="relative aspect-[4/4.3] overflow-hidden bg-gradient-to-br from-sky-50 via-white to-pink-50">
        <Link
          href={`/product/?slug=${encodeURIComponent(product.slug)}`}
          className="block h-full w-full"
        >
          <img
            src={getPublicAssetPath(
              product.images[0] || "/images/products/hero-brand-intro.jpg"
            )}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
          />
        </Link>

        {/* Top Badges */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col gap-1.5">
          {product.is_upcoming && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#7C3AED] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Coming Soon
            </span>
          )}
          {!product.is_upcoming && pricing.discountPercent > 0 && (
            <span className="rounded-full bg-[#16A34A] px-2.5 py-1 text-[11px] font-extrabold text-white shadow-sm">
              {pricing.discountPercent}% OFF
            </span>
          )}
          {product.is_most_ordered && !product.is_upcoming && (
            <span className="rounded-full bg-[#FACC15] px-2.5 py-1 text-[11px] font-extrabold text-[#1E1B4B] shadow-sm">
              Bestseller
            </span>
          )}
        </div>

        {/* Instagram-style Price Pill */}
        <div className="price-pill pointer-events-none absolute bottom-2.5 right-2.5 rounded-full px-3 py-1 font-heading text-base font-bold leading-none">
          {formatINR(pricing.effectiveUnitPrice)}
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wide text-[#0D9488]">
          <span className="truncate">{categoryName || "DIY Kit"}</span>
          {product.is_customisable && (
            <span className="shrink-0 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] text-[#7C3AED]">
              Customisable
            </span>
          )}
        </div>

        <Link
          href={`/product/?slug=${encodeURIComponent(product.slug)}`}
          className="line-clamp-2 font-heading text-base font-bold leading-snug text-[#1E1B4B] hover:text-[#DB2777]"
        >
          {product.name}
        </Link>

        {/* Price Row */}
        <div className="mt-2 flex flex-wrap items-baseline gap-2">
          <span className="font-heading text-lg font-bold text-[#DB2777]">
            {formatINR(pricing.effectiveUnitPrice)}
          </span>
          {pricing.effectiveUnitPrice < pricing.regularUnitPrice && (
            <span className="text-xs font-semibold text-slate-400 line-through">
              {formatINR(pricing.regularUnitPrice)}
            </span>
          )}
          {product.bulk_order_price && (
            <span className="text-[11px] font-bold text-[#1D4ED8]">
              Bulk {product.bulk_threshold}+: {formatINR(product.bulk_order_price)}
            </span>
          )}
        </div>

        {product.min_order_qty > 1 && (
          <p className="mt-1 text-[11px] font-semibold text-amber-700">
            Min. order: {product.min_order_qty} sets
          </p>
        )}

        {/* Controls pinned at bottom */}
        <div className="mt-auto pt-3 space-y-2">
          {!product.is_upcoming && !outOfStock && (
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex h-10 items-center rounded-full border-2 border-sky-100 bg-sky-50/60">
                <button
                  type="button"
                  onClick={() =>
                    setQty((prev) =>
                      Math.max(product.min_order_qty || 1, prev - 1)
                    )
                  }
                  aria-label={`Decrease quantity for ${product.name}`}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[#1D4ED8] hover:bg-white cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-8 text-center text-sm font-extrabold text-[#1E1B4B]">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQty((prev) => Math.min(product.stock || 999, prev + 1))
                  }
                  aria-label={`Increase quantity for ${product.name}`}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[#1D4ED8] hover:bg-white cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => addItem(product, qty)}
                className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#DB2777] px-3 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-[#BE185D] cursor-pointer"
              >
                <ShoppingCart className="h-4 w-4" />
                Add to Cart
              </button>
            </div>
          )}

          {outOfStock && (
            <div className="rounded-full bg-slate-100 py-2 text-center text-xs font-bold text-slate-500">
              Currently Out of Stock
            </div>
          )}

          <Link
            href={`/product/?slug=${encodeURIComponent(product.slug)}`}
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-full border-2 border-pink-100 bg-pink-50/50 text-xs font-bold text-[#1E1B4B] transition-colors hover:border-[#DB2777] hover:text-[#DB2777]"
          >
            <Eye className="h-3.5 w-3.5" />
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}
