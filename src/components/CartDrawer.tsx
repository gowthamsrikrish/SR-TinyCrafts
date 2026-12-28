"use client";

import Link from "next/link";
import {
  ArrowRight,
  Gift,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { formatINR, getProductUnitPricing } from "@/lib/pricing";
import { getPublicAssetPath } from "@/lib/supabase";
import { buildCartWhatsAppMessage, buildWhatsAppLink } from "@/lib/whatsapp";
import { useCart } from "./CartProvider";
import { useStore } from "./StoreProvider";

export function CartDrawer() {
  const {
    items,
    totals,
    appliedReward,
    isDrawerOpen,
    toastMessage,
    closeDrawer,
    updateQuantity,
    removeItem,
    applySpinReward,
    dismissToast,
  } = useCart();
  const { settings, spinnerConfig } = useStore();

  const whatsappHref = buildWhatsAppLink(
    settings.whatsappNumber,
    buildCartWhatsAppMessage({
      items,
      appliedReward,
      minSpinnerSets: spinnerConfig.min_sets || 25,
    })
  );

  const progressPct = Math.min(
    100,
    Math.round((totals.totalSets / (spinnerConfig.min_sets || 25)) * 100)
  );

  return (
    <>
      {/* Subtle toast notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-2xl bg-[#1E1B4B] px-4 py-3 text-sm font-semibold text-white shadow-xl"
        >
          <Sparkles className="h-4 w-4 text-[#FACC15]" aria-hidden="true" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#1E1B4B]/45 backdrop-blur-xs"
          onClick={closeDrawer}
          role="dialog"
          aria-modal="true"
          aria-label="Shopping cart"
        >
          <aside
            className="flex h-full w-full max-w-md flex-col bg-[#FFFDF5] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-pink-100 bg-white px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-pink-100 text-[#DB2777]">
                  <ShoppingBag className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-heading text-lg font-bold text-[#1E1B4B]">
                    Your Craft Bag
                  </h2>
                  <p className="text-xs font-semibold text-slate-500">
                    {totals.totalSets} {totals.totalSets === 1 ? "set" : "sets"} selected
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close cart"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-pink-100 hover:text-[#DB2777] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Lucky Spin Progress Banner */}
            {spinnerConfig.is_enabled && items.length > 0 && (
              <div className="border-b border-amber-200 bg-amber-50 px-5 py-3">
                {totals.eligibleForSpinner ? (
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#1E1B4B]">
                    <span className="inline-flex items-center gap-1.5 text-emerald-700">
                      <Gift className="h-4 w-4" aria-hidden="true" />
                      Lucky Spin Unlocked! (25+ sets)
                    </span>
                    <Link
                      href="/#lucky-spin"
                      onClick={closeDrawer}
                      className="rounded-full bg-[#DB2777] px-3 py-1 text-white hover:bg-[#BE185D]"
                    >
                      {appliedReward ? "Spun!" : "Spin Now"}
                    </Link>
                  </div>
                ) : (
                  <div>
                    <p className="text-xs font-bold text-amber-900">
                      Add{" "}
                      <span className="text-[#DB2777]">
                        {totals.setsNeededForSpinner} more sets
                      </span>{" "}
                      to unlock the Bulk Order Lucky Spin!
                    </p>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-amber-200/80">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#DB2777] to-[#7C3AED] transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <span className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-pink-100 text-[#DB2777]">
                    <ShoppingBag className="h-10 w-10" />
                  </span>
                  <h3 className="font-heading text-xl font-bold text-[#1E1B4B]">
                    Your bag is empty!
                  </h3>
                  <p className="mt-1.5 max-w-xs text-sm text-slate-600">
                    Explore our playful DIY painting kits, return gifts & customised hampers.
                  </p>
                  <Link
                    href="/products/"
                    onClick={closeDrawer}
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#1D4ED8] px-6 py-3 text-sm font-bold text-white hover:bg-[#1E3A8A]"
                  >
                    Browse DIY Kits
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              ) : (
                <ul className="space-y-3">
                  {items.map((item) => {
                    const pricing = getProductUnitPricing(item.product, item.quantity);
                    return (
                      <li
                        key={item.product.id}
                        className="flex gap-3 rounded-2xl border border-pink-100 bg-white p-3 shadow-xs"
                      >
                        <img
                          src={getPublicAssetPath(
                            item.product.images[0] || "/images/products/hero-brand-intro.jpg"
                          )}
                          alt={item.product.name}
                          className="h-20 w-20 shrink-0 rounded-xl object-cover bg-sky-50"
                        />
                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <Link
                                href={`/product/?slug=${encodeURIComponent(item.product.slug)}`}
                                onClick={closeDrawer}
                                className="line-clamp-1 font-heading text-sm font-bold text-[#1E1B4B] hover:text-[#DB2777]"
                              >
                                {item.product.name}
                              </Link>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
                                <span className="font-bold text-[#DB2777]">
                                  {formatINR(pricing.effectiveUnitPrice)}/set
                                </span>
                                {pricing.lineSavings > 0 && (
                                  <span className="text-slate-400 line-through">
                                    {formatINR(pricing.regularUnitPrice)}
                                  </span>
                                )}
                                {pricing.isBulkApplied && (
                                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                    Bulk Rate
                                  </span>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(item.product.id)}
                              aria-label={`Remove ${item.product.name}`}
                              className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="mt-2 flex items-center justify-between">
                            <div className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50">
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.product.id, item.quantity - 1)
                                }
                                aria-label={`Decrease quantity of ${item.product.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-full text-[#1E1B4B] hover:bg-white cursor-pointer"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-8 text-center text-xs font-extrabold text-[#1E1B4B]">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.product.id, item.quantity + 1)
                                }
                                aria-label={`Increase quantity of ${item.product.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-full text-[#1E1B4B] hover:bg-white cursor-pointer"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <span className="font-heading text-sm font-bold text-[#1E1B4B]">
                              {formatINR(pricing.lineTotal)}
                            </span>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Footer Totals & Dual CTAs */}
            {items.length > 0 && (
              <div className="border-t border-pink-100 bg-white px-5 py-4 space-y-3">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>MRP Subtotal ({totals.totalSets} sets)</span>
                    <span>{formatINR(totals.regularSubtotal)}</span>
                  </div>
                  {totals.bulkAndOfferSavings > 0 && (
                    <div className="flex justify-between font-semibold text-emerald-700">
                      <span>Offer / Bulk Discount</span>
                      <span>-{formatINR(totals.bulkAndOfferSavings)}</span>
                    </div>
                  )}
                  {appliedReward && totals.eligibleForSpinner && (
                    <div className="flex items-center justify-between font-semibold text-[#7C3AED]">
                      <span className="inline-flex items-center gap-1">
                        <Gift className="h-3.5 w-3.5" />
                        {appliedReward.prize.label}
                        <button
                          type="button"
                          onClick={() => applySpinReward(null)}
                          className="ml-1 text-[10px] text-slate-400 underline hover:text-rose-600 cursor-pointer"
                        >
                          remove
                        </button>
                      </span>
                      <span>-{formatINR(totals.spinnerDiscount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-dashed border-slate-200 pt-2 font-heading text-lg font-bold text-[#1E1B4B]">
                    <span>Final Amount</span>
                    <span className="text-[#DB2777]">
                      {formatINR(totals.finalAmount)}
                    </span>
                  </div>
                </div>

                {/* Option A: Send Items to Seller via WhatsApp */}
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#16A34A] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#15803D]"
                >
                  <MessageCircle className="h-5 w-5" />
                  Send Items to Seller (WhatsApp)
                </a>

                {/* Option B: Proceed to Website Checkout */}
                <Link
                  href="/checkout/"
                  onClick={closeDrawer}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#1D4ED8] to-[#7C3AED] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition-transform hover:scale-[1.01]"
                >
                  Proceed to Checkout
                  <ArrowRight className="h-5 w-5" />
                </Link>
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
