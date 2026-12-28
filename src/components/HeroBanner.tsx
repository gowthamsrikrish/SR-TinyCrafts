"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Clock,
  Gift,
  Palette,
  Sparkles,
  Star,
} from "lucide-react";
import { getPublicAssetPath } from "@/lib/supabase";
import { useStore } from "./StoreProvider";

export function HeroBanner() {
  const { settings } = useStore();
  const [imgIndex] = useState(0);

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#FEFCE8] via-[#EFF6FF] to-[#FDF2F8] bg-craft-dots">
      {/* Playful SVG Bunting Flags along the top */}
      <svg
        viewBox="0 0 1200 44"
        className="pointer-events-none h-8 w-full sm:h-11"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 4 Q 300 28 600 8 T 1200 6"
          fill="none"
          stroke="#DB2777"
          strokeWidth="2.5"
        />
        {[
          { x: 60, y: 12, c: "#FACC15" },
          { x: 140, y: 18, c: "#EC4899" },
          { x: 220, y: 21, c: "#3B82F6" },
          { x: 300, y: 21, c: "#10B981" },
          { x: 380, y: 18, c: "#A855F7" },
          { x: 460, y: 14, c: "#F97316" },
          { x: 540, y: 10, c: "#EC4899" },
          { x: 620, y: 8, c: "#FACC15" },
          { x: 700, y: 10, c: "#3B82F6" },
          { x: 780, y: 13, c: "#10B981" },
          { x: 860, y: 16, c: "#EC4899" },
          { x: 940, y: 16, c: "#A855F7" },
          { x: 1020, y: 14, c: "#FACC15" },
          { x: 1100, y: 11, c: "#3B82F6" },
        ].map((f, i) => (
          <polygon
            key={i}
            points={`${f.x - 20},${f.y} ${f.x + 20},${f.y} ${f.x},${f.y + 24}`}
            fill={f.c}
            opacity="0.92"
          />
        ))}
      </svg>

      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-12 pt-4 sm:px-6 md:pb-16 lg:grid-cols-12">
        {/* Left Copy */}
        <div className="lg:col-span-6 space-y-5 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 rounded-full border-2 border-pink-200 bg-white px-4 py-1.5 text-xs font-extrabold text-[#DB2777] shadow-xs">
            <Palette className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <span>Screen-Free Creative Kits · Starting from ₹30 Only!</span>
          </div>

          <h1 className="font-heading text-4xl font-bold leading-[1.08] tracking-tight text-[#1E1B4B] sm:text-5xl lg:text-[3.5rem]">
            Little Hands,{" "}
            <span className="bg-gradient-to-r from-[#DB2777] via-[#7C3AED] to-[#1D4ED8] bg-clip-text text-transparent">
              Big Creativity!
            </span>
          </h1>

          <p className="mx-auto max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg lg:mx-0">
            Hand-packed DIY painting kits, adorable figurines, birthday return gifts &
            customised school hampers that keep kids happily busy, focused, and away
            from screens.
          </p>

          {/* CTAs */}
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
            <Link
              href="/products/"
              className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#DB2777] to-[#EC4899] px-8 py-3.5 text-base font-extrabold text-white shadow-lg shadow-pink-500/25 transition-transform hover:scale-[1.03] sm:w-auto"
            >
              Shop Now
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              href="/#lucky-spin"
              className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-full border-2 border-[#1D4ED8] bg-white px-7 py-3.5 text-base font-extrabold text-[#1D4ED8] transition-colors hover:bg-sky-50 sm:w-auto"
            >
              <Gift className="h-5 w-5 text-[#DB2777]" />
              Bulk Lucky Spin
            </Link>
          </div>

          {/* Trust Pills */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2 lg:justify-start">
            <span className="inline-flex items-center gap-1.5 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-[#1E1B4B]">
              <Star className="h-4 w-4 fill-[#FACC15] text-[#D97706]" aria-hidden="true" />
              {settings.completedOrders} Orders Completed
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-emerald-900">
              <Clock className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
              {settings.deliveryHighlight}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-2xl border border-violet-200 bg-violet-50 px-3.5 py-2 text-xs font-extrabold text-[#5B21B6]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Bulk & Custom Gifts
            </span>
          </div>
        </div>

        {/* Right Collage of Real @sr_tinycrafts Products */}
        <div className="relative lg:col-span-6">
          <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
            <div className="space-y-3.5 sm:space-y-4">
              <div className="overflow-hidden rounded-[2rem] border-4 border-white bg-white shadow-xl shadow-sky-200/70">
                <img
                  src={getPublicAssetPath("/images/products/astronaut-space-kit.jpg")}
                  alt="SR Tiny Crafts Astronaut Space Theme DIY Kit"
                  className="aspect-[4/4.6] w-full object-cover"
                />
              </div>
              <div className="overflow-hidden rounded-[2rem] border-4 border-white bg-white shadow-xl shadow-pink-200/70">
                <img
                  src={getPublicAssetPath("/images/products/mdf-craft-set-2.jpg")}
                  alt="SR Tiny Crafts MDF Craft Kit Set of 2"
                  className="aspect-[4/3.8] w-full object-cover"
                />
              </div>
            </div>
            <div className="mt-6 space-y-3.5 sm:mt-8 sm:space-y-4">
              <div className="overflow-hidden rounded-[2rem] border-4 border-white bg-white shadow-xl shadow-amber-200/70">
                <img
                  src={getPublicAssetPath("/images/products/teddy-bear-kit.jpg")}
                  alt="SR Tiny Crafts Teddy Bear DIY Painting Kit"
                  className="aspect-[4/4.2] w-full object-cover"
                />
              </div>
              <div className="overflow-hidden rounded-[2rem] border-4 border-white bg-white shadow-xl shadow-violet-200/70">
                <img
                  src={getPublicAssetPath("/images/products/lord-krishna-kit.jpg")}
                  alt="SR Tiny Crafts Lord Krishna DIY Painting Kit"
                  className="aspect-[4/4.2] w-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Trust Badge cleanly below collage (no overlap) */}
          <div
            data-img-idx={imgIndex}
            className="mt-4 flex justify-center"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-amber-300 bg-[#FACC15] px-5 py-2 font-heading text-sm font-bold text-[#1E1B4B] shadow-md sm:text-base whitespace-nowrap">
              <Sparkles className="h-4 w-4 text-[#DB2777]" aria-hidden="true" />
              Ready-to-Gift Kits · From ₹30!
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
