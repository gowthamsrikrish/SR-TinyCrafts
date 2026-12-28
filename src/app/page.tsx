"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Clock,
  Heart,
  Instagram,
  MapPin,
  MessageCircle,
  Palette,
  PartyPopper,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  WandSparkles,
} from "lucide-react";
import { HeroBanner } from "@/components/HeroBanner";
import { LuckySpinWheel } from "@/components/LuckySpinWheel";
import { ProductCard } from "@/components/ProductCard";
import { useStore } from "@/components/StoreProvider";
import { getPublicAssetPath } from "@/lib/supabase";
import { buildWhatsAppLink } from "@/lib/whatsapp";

const CATEGORY_COLORS: Record<string, string> = {
  pink: "bg-pink-100 text-pink-800 border-pink-200",
  amber: "bg-amber-100 text-amber-800 border-amber-200",
  sky: "bg-sky-100 text-sky-800 border-sky-200",
  indigo: "bg-indigo-100 text-indigo-800 border-indigo-200",
  rose: "bg-rose-100 text-rose-800 border-rose-200",
  purple: "bg-purple-100 text-purple-800 border-purple-200",
  teal: "bg-teal-100 text-teal-800 border-teal-200",
  mint: "bg-emerald-100 text-emerald-800 border-emerald-200",
  violet: "bg-violet-100 text-violet-800 border-violet-200",
};

export default function HomePage() {
  const { categories, products, reviews, settings } = useStore();
  const [activeCategorySlug, setActiveCategorySlug] = useState<string>("all");

  const categoryNameMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const mostOrdered = useMemo(
    () => products.filter((p) => p.is_most_ordered && !p.is_upcoming).slice(0, 4),
    [products]
  );

  const themeProducts = useMemo(() => {
    const base = products.filter((p) => !p.is_upcoming);
    if (activeCategorySlug === "all") return base.slice(0, 4);
    const cat = categories.find((c) => c.slug === activeCategorySlug);
    if (!cat) return base.slice(0, 4);
    return base.filter((p) => p.category_id === cat.id);
  }, [products, categories, activeCategorySlug]);

  const returnGifts = useMemo(() => {
    const cat = categories.find((c) => c.slug === "other-return-gifts");
    const mostIds = new Set(mostOrdered.map((p) => p.id));
    const preferred = products.filter(
      (p) => !p.is_upcoming && !mostIds.has(p.id) && (p.category_id === cat?.id || p.regular_price <= 80)
    );
    return (preferred.length >= 4 ? preferred : products.filter((p) => !p.is_upcoming && (p.category_id === cat?.id || p.regular_price <= 80))).slice(0, 4);
  }, [products, categories, mostOrdered]);

  const customisedGifts = useMemo(() => {
    const cat = categories.find((c) => c.slug === "customised-gifts");
    return products
      .filter((p) => !p.is_upcoming && p.category_id === cat?.id)
      .concat(
        products.filter(
          (p) => !p.is_upcoming && p.category_id !== cat?.id && p.is_customisable
        )
      )
      .slice(0, 4);
  }, [products, categories]);

  const upcomingItems = useMemo(
    () => products.filter((p) => p.is_upcoming),
    [products]
  );

  const customWaHref = buildWhatsAppLink(
    settings.whatsappNumber,
    "Hello SR Tiny Crafts! I'd like to enquire about customised birthday / school return gifts."
  );

  return (
    <div>
      {/* 1. Header is in layout.tsx */}
      {/* 2. Hero Banner */}
      <HeroBanner />

      {/* 3. Most Ordered Products */}
      <section className="bg-[#FDF2F8]/65 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FACC15] px-3.5 py-1 text-xs font-extrabold text-[#1E1B4B]">
                <Star className="h-3.5 w-3.5 fill-[#1E1B4B]" aria-hidden="true" />
                Parent Favourites
              </span>
              <h2 className="mt-2 font-heading text-3xl font-bold text-[#1E1B4B] sm:text-4xl">
                Most Ordered Products
              </h2>
            </div>
            <Link
              href="/products/"
              className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#DB2777] hover:underline"
            >
              View All Kits <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {mostOrdered.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                categoryName={
                  product.category_id ? categoryNameMap.get(product.category_id) : undefined
                }
              />
            ))}
          </div>
        </div>
      </section>

      {/* 4. DIY Themes (All 9+ dynamic categories from DB) */}
      <section id="diy-themes" className="bg-[#FFFDF5] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-6 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3.5 py-1 text-xs font-extrabold text-[#1D4ED8]">
              <Palette className="h-3.5 w-3.5" aria-hidden="true" />
              Explore Every Theme
            </span>
            <h2 className="mt-2 font-heading text-3xl font-bold text-[#1E1B4B] sm:text-4xl">
              DIY Themes
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
              Pick from Animals, Fruits & Vegetables, Cartoon, Space, Christmas, God &
              Mythological, Educational kits, and more!
            </p>
          </div>

          {/* Filter Chips */}
          <div className="mb-8 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => setActiveCategorySlug("all")}
              className={`min-h-10 rounded-full border-2 px-4 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                activeCategorySlug === "all"
                  ? "border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-sm"
                  : "border-slate-200 bg-white text-[#1E1B4B] hover:border-[#1D4ED8]"
              }`}
            >
              All Themes
            </button>
            {categories.map((cat) => {
              const active = activeCategorySlug === cat.slug;
              const tone = CATEGORY_COLORS[cat.color_theme] || CATEGORY_COLORS.sky;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategorySlug(cat.slug)}
                  className={`min-h-10 rounded-full border-2 px-4 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                    active
                      ? "border-[#DB2777] bg-[#DB2777] text-white shadow-sm"
                      : `${tone} hover:scale-[1.03]`
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          {themeProducts.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-sky-200 bg-sky-50/50 py-12 text-center">
              <p className="font-heading text-lg font-bold text-[#1E1B4B]">
                New kits in this theme are coming soon!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 sm:gap-5 lg:grid-cols-4">
              {themeProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  categoryName={
                    product.category_id ? categoryNameMap.get(product.category_id) : undefined
                  }
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. Other Return Gifts */}
      <section id="return-gifts" className="bg-[#ECFDF5]/75 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-200 px-3.5 py-1 text-xs font-extrabold text-emerald-900">
                <PartyPopper className="h-3.5 w-3.5" aria-hidden="true" />
                Budget-Friendly Party Favours
              </span>
              <h2 className="mt-2 font-heading text-3xl font-bold text-[#1E1B4B] sm:text-4xl">
                Other Return Gifts
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Ideal for birthdays, restaurants, play zones, dental clinics & school
                events — starting at ₹30!
              </p>
            </div>
            <Link
              href="/products/?category=other-return-gifts"
              className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#0D9488] hover:underline"
            >
              See Return Gifts <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {returnGifts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                categoryName={
                  product.category_id ? categoryNameMap.get(product.category_id) : undefined
                }
              />
            ))}
          </div>
        </div>
      </section>

      {/* 6. Customised Gifts */}
      <section id="customised-gifts" className="bg-[#F5F3FF]/80 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 grid items-end gap-4 md:grid-cols-12">
            <div className="md:col-span-8">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-200 px-3.5 py-1 text-xs font-extrabold text-[#5B21B6]">
                <WandSparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Made Just for Your Celebration
              </span>
              <h2 className="mt-2 font-heading text-3xl font-bold text-[#1E1B4B] sm:text-4xl">
                Customised Gifts
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Add your child&apos;s name, birthday theme, or school logo! Bulk tie-ups
                and custom gift hampers packed with care.
              </p>
            </div>
            <div className="md:col-span-4 md:text-right">
              <a
                href={customWaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#7C3AED] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-[#6D28D9]"
              >
                <MessageCircle className="h-4 w-4" />
                Plan Custom Order
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {customisedGifts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                categoryName={
                  product.category_id ? categoryNameMap.get(product.category_id) : undefined
                }
              />
            ))}
          </div>
        </div>
      </section>

      {/* 7. Customer Feedback and Reviews */}
      <section id="reviews" className="bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-10 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-pink-100 px-3.5 py-1 text-xs font-extrabold text-[#DB2777]">
              <Heart className="h-3.5 w-3.5 fill-[#DB2777]" aria-hidden="true" />
              Real Parent Feedback
            </span>
            <h2 className="mt-2 font-heading text-3xl font-bold text-[#1E1B4B] sm:text-4xl">
              Customer Feedback & Reviews
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Loved by 200+ families across Mokila & Hyderabad!
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {reviews.map((rev) => (
              <article
                key={rev.id}
                className="craft-card flex flex-col overflow-hidden bg-[#FFFDF5]"
              >
                {rev.image_url && (
                  <div className="bg-slate-900/5 p-2">
                    <img
                      src={getPublicAssetPath(rev.image_url)}
                      alt={`Feedback from ${rev.customer_name}`}
                      loading="lazy"
                      className="h-52 w-full rounded-xl object-contain"
                    />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-4">
                  <div className="mb-2 flex items-center gap-0.5 text-[#FACC15]">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star
                        key={i}
                        className="h-4 w-4 fill-[#FACC15] text-[#D97706]"
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <p className="flex-1 text-sm leading-relaxed text-slate-700">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                  <div className="mt-4 border-t border-pink-100 pt-3">
                    <p className="font-heading text-sm font-bold text-[#1E1B4B]">
                      {rev.customer_name}
                    </p>
                    <p className="text-xs font-semibold text-[#0D9488]">
                      {rev.location}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Upcoming Items */}
      {upcomingItems.length > 0 && (
        <section id="upcoming" className="bg-[#EFF6FF]/75 py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-8 text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7C3AED] px-3.5 py-1 text-xs font-extrabold text-white">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Sneak Peek
              </span>
              <h2 className="mt-2 font-heading text-3xl font-bold text-[#1E1B4B] sm:text-4xl">
                Upcoming Items
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Fresh moulds & new creative themes launching very soon!
              </p>
            </div>

            <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
              {upcomingItems.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  categoryName="Coming Soon"
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 9. Bulk Order Discount Spinner */}
      <LuckySpinWheel />

      {/* 10. About SR Tiny Crafts */}
      <section id="about" className="bg-white py-14 sm:py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="grid grid-cols-2 gap-3">
              <img
                src={getPublicAssetPath("/images/reviews/milestone-200-orders.jpg")}
                alt="SR Tiny Crafts 200+ orders milestone"
                loading="lazy"
                className="aspect-[4/5] w-full rounded-3xl border-4 border-pink-100 object-cover shadow-md"
              />
              <img
                src={getPublicAssetPath("/images/reviews/happy-kids-painting.jpg")}
                alt="Happy kids enjoying SR Tiny Crafts painting kit"
                loading="lazy"
                className="mt-6 aspect-[4/5] w-full rounded-3xl border-4 border-sky-100 object-cover shadow-md"
              />
            </div>
          </div>
          <div className="space-y-5 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-3.5 py-1 text-xs font-extrabold text-[#0D9488]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Our Creative Story
            </span>
            <h2 className="font-heading text-3xl font-bold text-[#1E1B4B] sm:text-4xl">
              About SR Tiny Crafts
            </h2>
            <p className="text-base leading-relaxed text-slate-600">
              What started as a joyful creative venture in{" "}
              <strong>Prime Titania Apartments, Mokila, Hyderabad</strong> has grown
              into a trusted favourite with <strong>200+ completed orders</strong>! Every
              kit is lovingly curated to encourage{" "}
              <strong>screen-free play, focus, and fine motor skills</strong>—packed
              ready-to-gift so parents and hosts have zero hassle.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-pink-100 bg-pink-50/70 p-4">
                <p className="font-heading text-2xl font-bold text-[#DB2777]">200+</p>
                <p className="text-xs font-bold text-[#1E1B4B]">Happy Orders Delivered</p>
              </div>
              <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-4">
                <p className="font-heading text-2xl font-bold text-[#1D4ED8]">1 Hr</p>
                <p className="text-xs font-bold text-[#1E1B4B]">Local Mokila Delivery</p>
              </div>
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
                <p className="font-heading text-2xl font-bold text-[#0D9488]">₹30</p>
                <p className="text-xs font-bold text-[#1E1B4B]">Kits Starting Price</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 11. Contact Details & Social Media Links */}
      <section id="contact" className="bg-[#FEFCE8]/75 py-14">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
          <h2 className="font-heading text-3xl font-bold text-[#1E1B4B] sm:text-4xl">
            Let&apos;s Craft Something Special!
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600 sm:text-base">
            Have a birthday theme, school tie-up, or bulk return gift order in mind?
            Reach out directly on WhatsApp or Instagram!
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <a
              href={buildWhatsAppLink(
                settings.whatsappNumber,
                "Hello SR Tiny Crafts! I'd like to enquire about ordering DIY kits."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="craft-card flex flex-col items-center gap-2 p-6 text-center hover:border-[#16A34A]"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-[#16A34A]">
                <MessageCircle className="h-6 w-6" />
              </span>
              <span className="font-heading text-base font-bold text-[#1E1B4B]">
                WhatsApp Orders
              </span>
              <span className="text-sm font-bold text-[#16A34A]">
                {settings.phoneDisplay}
              </span>
            </a>

            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="craft-card flex flex-col items-center gap-2 p-6 text-center hover:border-[#DB2777]"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-pink-100 text-[#DB2777]">
                <Instagram className="h-6 w-6" />
              </span>
              <span className="font-heading text-base font-bold text-[#1E1B4B]">
                Instagram
              </span>
              <span className="text-sm font-bold text-[#DB2777]">@sr_tinycrafts</span>
            </a>

            <div className="craft-card flex flex-col items-center gap-2 p-6 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-100 text-[#1D4ED8]">
                <MapPin className="h-6 w-6" />
              </span>
              <span className="font-heading text-base font-bold text-[#1E1B4B]">
                Mokila, Hyderabad
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                <Clock className="h-3.5 w-3.5 text-[#0D9488]" />
                {settings.deliveryHighlight}
              </span>
            </div>
          </div>
          <div className="mt-6 flex items-center justify-center gap-2 text-xs font-bold text-slate-500">
            <Phone className="h-3.5 w-3.5" />
            <span>Call or WhatsApp: {settings.phoneDisplay} · {settings.address}</span>
          </div>
        </div>
      </section>
      {/* 12. Footer is in layout.tsx */}
    </div>
  );
}
