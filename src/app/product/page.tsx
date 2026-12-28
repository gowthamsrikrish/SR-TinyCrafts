"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  ShoppingCart,
  Sparkles,
  Tag,
} from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { useStore } from "@/components/StoreProvider";
import { formatINR, getProductUnitPricing } from "@/lib/pricing";
import { getPublicAssetPath } from "@/lib/supabase";
import { buildWhatsAppLink } from "@/lib/whatsapp";

function ProductDetailInner() {
  const { products, categories, settings } = useStore();
  const { addItem, openDrawer } = useCart();
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug") || "";

  const product = products.find((p) => p.slug === slug) || products[0];
  const [selectedImage, setSelectedImage] = useState(0);
  const [qty, setQty] = useState(1);
  const [customNote, setCustomNote] = useState("");

  useEffect(() => {
    if (product) {
      setQty(Math.max(1, product.min_order_qty || 1));
      setSelectedImage(0);
      setCustomNote("");
    }
  }, [product?.id]);

  if (!product) {
    return (
      <div className="py-20 text-center">
        <h1 className="font-heading text-2xl font-bold text-[#1E1B4B]">
          Product not found
        </h1>
        <Link href="/products/" className="mt-4 inline-block text-[#DB2777] underline">
          Back to Catalog
        </Link>
      </div>
    );
  }

  const category = categories.find((c) => c.id === product.category_id);
  const pricing = getProductUnitPricing(product, qty);
  const images =
    product.images.length > 0
      ? product.images
      : ["/images/products/hero-brand-intro.jpg"];

  const waInquiryHref = buildWhatsAppLink(
    settings.whatsappNumber,
    `Hello SR Tiny Crafts! I'm interested in *${product.name}* (SKU: ${product.sku}), Qty: ${qty} (${formatINR(pricing.lineTotal)}).${
      customNote.trim() ? ` Customisation note: ${customNote.trim()}` : ""
    }`
  );

  return (
    <div className="min-h-screen bg-[#FFFDF5] py-8 sm:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Link
          href="/products/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-bold text-[#1D4ED8] hover:text-[#DB2777]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to all DIY kits
        </Link>

        <div className="grid gap-8 rounded-[2rem] border-2 border-pink-100 bg-white p-5 shadow-md sm:p-8 lg:grid-cols-12">
          {/* Gallery */}
          <div className="space-y-3 lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border-2 border-sky-100 bg-sky-50/60 p-3">
              <img
                src={getPublicAssetPath(images[selectedImage] || images[0])}
                alt={product.name}
                className="aspect-[4/4.3] w-full rounded-2xl object-contain"
              />
            </div>
            {images.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {images.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedImage(i)}
                    className={`h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 cursor-pointer ${
                      i === selectedImage
                        ? "border-[#DB2777] ring-2 ring-pink-200"
                        : "border-slate-200"
                    }`}
                  >
                    <img
                      src={getPublicAssetPath(img)}
                      alt={`${product.name} view ${i + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex flex-col space-y-5 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              {category && (
                <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-extrabold text-[#1D4ED8]">
                  {category.name}
                </span>
              )}
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                SKU: {product.sku}
              </span>
              {product.is_upcoming && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#7C3AED] px-3 py-1 text-xs font-bold text-white">
                  <Sparkles className="h-3 w-3" /> Coming Soon
                </span>
              )}
            </div>

            <h1 className="font-heading text-3xl font-bold leading-tight text-[#1E1B4B] sm:text-4xl">
              {product.name}
            </h1>

            <p className="text-base leading-relaxed text-slate-600">
              {product.description}
            </p>

            {/* Pricing Box */}
            <div className="rounded-2xl border-2 border-pink-100 bg-pink-50/60 p-4">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-heading text-3xl font-bold text-[#DB2777]">
                  {formatINR(pricing.effectiveUnitPrice)}
                </span>
                <span className="text-sm font-semibold text-slate-500">per set</span>
                {pricing.effectiveUnitPrice < pricing.regularUnitPrice && (
                  <span className="text-base font-semibold text-slate-400 line-through">
                    {formatINR(pricing.regularUnitPrice)}
                  </span>
                )}
                {pricing.discountPercent > 0 && (
                  <span className="rounded-full bg-[#16A34A] px-2.5 py-0.5 text-xs font-extrabold text-white">
                    Save {pricing.discountPercent}%
                  </span>
                )}
              </div>
              {product.bulk_order_price && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8]">
                  <Tag className="h-3.5 w-3.5" />
                  Bulk Discount: Order {product.bulk_threshold}+ sets for just{" "}
                  <strong>{formatINR(product.bulk_order_price)}/set!</strong>
                </p>
              )}
            </div>

            {/* What's Included */}
            {product.includes.length > 0 && (
              <div>
                <h2 className="font-heading text-base font-bold text-[#1E1B4B]">
                  What&apos;s Included in Each Kit
                </h2>
                <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {product.includes.map((inc, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-sm font-medium text-slate-700"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Customisation Note */}
            {product.is_customisable && (
              <div>
                <label
                  htmlFor="customisation-note"
                  className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-[#7C3AED]"
                >
                  Customisation Note (Optional — Name / Theme / Event Date)
                </label>
                <input
                  id="customisation-note"
                  type="text"
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder="e.g., Happy 5th Birthday Aarav · Space theme tags"
                  className="min-h-11 w-full rounded-2xl border-2 border-violet-200 bg-violet-50/40 px-4 text-sm text-[#1E1B4B] focus:border-[#7C3AED] focus:bg-white focus:outline-none"
                />
              </div>
            )}

            {/* Qty + Actions */}
            <div className="space-y-3 pt-2">
              {!product.is_upcoming && product.stock > 0 && (
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex h-12 items-center rounded-full border-2 border-sky-200 bg-sky-50">
                    <button
                      type="button"
                      onClick={() =>
                        setQty((q) => Math.max(product.min_order_qty || 1, q - 1))
                      }
                      aria-label="Decrease quantity"
                      className="flex h-11 w-11 items-center justify-center rounded-full text-[#1D4ED8] hover:bg-white cursor-pointer"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-12 text-center font-heading text-lg font-bold text-[#1E1B4B]">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQty((q) => Math.min(product.stock || 999, q + 1))
                      }
                      aria-label="Increase quantity"
                      className="flex h-11 w-11 items-center justify-center rounded-full text-[#1D4ED8] hover:bg-white cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      addItem(product, qty, customNote.trim() || undefined);
                      openDrawer();
                    }}
                    className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#DB2777] to-[#EC4899] px-6 text-sm font-extrabold text-white shadow-md hover:scale-[1.01] cursor-pointer"
                  >
                    <ShoppingCart className="h-5 w-5" />
                    Add to Cart · {formatINR(pricing.lineTotal)}
                  </button>
                </div>
              )}

              <a
                href={waInquiryHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#16A34A] px-6 text-sm font-extrabold text-white hover:bg-[#15803D]"
              >
                <MessageCircle className="h-5 w-5" />
                {product.is_upcoming
                  ? "Pre-Book / Notify Me on WhatsApp"
                  : "Enquire / Order on WhatsApp"}
              </a>

              <p className="text-xs font-semibold text-slate-500">
                {product.is_upcoming
                  ? "Launching soon — message us on WhatsApp to reserve early stock."
                  : `Available Stock: ${product.stock} sets · Min. order: ${product.min_order_qty}`}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProductDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center font-heading text-lg text-[#1E1B4B]">
          Loading product details...
        </div>
      }
    >
      <ProductDetailInner />
    </Suspense>
  );
}
