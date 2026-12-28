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
      {/* Image Area — object-contain so Instagram flyers never get cropped */}
      <div className="relative aspect-[3/3.4] overflow-hidden bg-gradient-to-br from-sky-50/70 via-white to-pink-50/70 p-2">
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
            className="h-full w-full rounded-xl object-contain transition-transform duration-300 hover:scale-[1.03]"
          />
        </Link>

        {/* Top Badges (compact, won't cover flyer center) */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1">
          {product.is_upcoming && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#7C3AED] px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Coming Soon
            </span>
          )}
          {!product.is_upcoming && pricing.discountPercent > 0 && (
            <span className="rounded-full bg-[#16A34A] px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-sm">
              {pricing.discountPercent}% OFF
            </span>
          )}
          {product.is_most_ordered && !product.is_upcoming && (
            <span className="rounded-full bg-[#FACC15] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1E1B4B] shadow-sm">
              Bestseller
            </span>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 text-[10px] font-bold uppercase tracking-wide text-[#0D9488]">
          <span className="truncate max-w-full">{categoryName || "DIY Kit"}</span>
          {product.is_customisable && (
            <span className="shrink-0 rounded-full bg-violet-100 px-2 py-0.5 text-[9px] font-extrabold text-[#7C3AED]">
              Customisable
            </span>
          )}
        </div>

        <Link
          href={`/product/?slug=${encodeURIComponent(product.slug)}`}
          className="line-clamp-2 min-h-[2.6rem] font-heading text-sm sm:text-base font-bold leading-snug text-[#1E1B4B] hover:text-[#DB2777]"
        >
          {product.name}
        </Link>

        {/* Price Row — cleanly in card body, no image collision */}
        <div className="mt-2 flex flex-wrap items-baseline gap-2">
          <span className="price-pill rounded-full px-2.5 py-0.5 font-heading text-sm sm:text-base font-bold leading-tight">
            {formatINR(pricing.effectiveUnitPrice)}
          </span>
          {pricing.effectiveUnitPrice < pricing.regularUnitPrice && (
            <span className="text-xs font-semibold text-slate-400 line-through">
              {formatINR(pricing.regularUnitPrice)}
            </span>
          )}
          {product.bulk_order_price && (
            <span className="text-[11px] font-bold text-[#1D4ED8]">
              {product.bulk_threshold}+: {formatINR(product.bulk_order_price)}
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
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex h-10 shrink-0 items-center rounded-full border-2 border-sky-100 bg-sky-50/60">
                <button
                  type="button"
                  onClick={() =>
                    setQty((prev) =>
                      Math.max(product.min_order_qty || 1, prev - 1)
                    )
                  }
                  aria-label={`Decrease quantity for ${product.name}`}
                  className="flex h-9 w-8 items-center justify-center rounded-full text-[#1D4ED8] hover:bg-white cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-7 text-center text-xs font-extrabold text-[#1E1B4B]">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQty((prev) => Math.min(product.stock || 999, prev + 1))
                  }
                  aria-label={`Increase quantity for ${product.name}`}
                  className="flex h-9 w-8 items-center justify-center rounded-full text-[#1D4ED8] hover:bg-white cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => addItem(product, qty)}
                className="flex h-10 min-w-[7rem] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#DB2777] px-3 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-[#BE185D] cursor-pointer whitespace-nowrap"
              >
                <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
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
