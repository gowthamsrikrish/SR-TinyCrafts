"use client";

import Link from "next/link";
import { Instagram, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { BrandLogo } from "./BrandLogo";
import { useStore } from "./StoreProvider";

export function Footer() {
  const { settings, categories } = useStore();
  const waHref = buildWhatsAppLink(
    settings.whatsappNumber,
    "Hello SR Tiny Crafts! I have an enquiry about your DIY craft kits."
  );

  return (
    <footer className="border-t-4 border-pink-200 bg-gradient-to-b from-[#EFF6FF] via-[#FFFDF5] to-[#FDF2F8] text-[#1E1B4B]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        {/* Brand Column */}
        <div className="space-y-4">
          <BrandLogo />
          <p className="text-sm leading-relaxed text-slate-600">
            DIY toys, kids&apos; painting kits, screen-free creative activity sets,
            birthday return gifts & customised school hampers crafted with love in
            Mokila, Hyderabad.
          </p>
          <div className="flex items-center gap-3">
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="SR Tiny Crafts on Instagram"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600 text-white shadow-sm hover:scale-105 transition-transform"
            >
              <Instagram className="h-5 w-5" />
            </a>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="SR Tiny Crafts on WhatsApp"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-sm hover:scale-105 transition-transform"
            >
              <MessageCircle className="h-5 w-5" />
            </a>
          </div>
        </div>

        {/* Categories */}
        <div>
          <h3 className="font-heading text-base font-bold text-[#1D4ED8]">
            DIY Categories
          </h3>
          <ul className="mt-3 space-y-2 text-sm font-medium text-slate-600">
            {categories.slice(0, 6).map((cat) => (
              <li key={cat.id}>
                <Link
                  href={`/products/?category=${encodeURIComponent(cat.slug)}`}
                  className="hover:text-[#DB2777]"
                >
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Policies & Quick Links */}
        <div>
          <h3 className="font-heading text-base font-bold text-[#7C3AED]">
            Policies & Links
          </h3>
          <ul className="mt-3 space-y-2 text-sm font-medium text-slate-600">
            <li>
              <Link href="/products/" className="hover:text-[#DB2777]">
                All Products
              </Link>
            </li>
            <li>
              <Link href="/#lucky-spin" className="hover:text-[#DB2777]">
                Bulk Order Lucky Spin
              </Link>
            </li>
            <li>
              <Link href="/policies/#shipping" className="hover:text-[#DB2777]">
                Shipping & 1-Hr Delivery
              </Link>
            </li>
            <li>
              <Link href="/policies/#returns" className="hover:text-[#DB2777]">
                Returns & Refund Policy
              </Link>
            </li>
            <li>
              <Link href="/policies/#privacy" className="hover:text-[#DB2777]">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/policies/#terms" className="hover:text-[#DB2777]">
                Terms & Conditions
              </Link>
            </li>
            <li>
              <Link href="/admin/" className="text-xs text-slate-400 hover:text-[#1D4ED8]">
                Admin Dashboard
              </Link>
            </li>
          </ul>
        </div>

        {/* Contact Info */}
        <div>
          <h3 className="font-heading text-base font-bold text-[#DB2777]">
            Reach Us
          </h3>
          <ul className="mt-3 space-y-3 text-sm text-slate-600">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#DB2777]" />
              <span>{settings.address}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-[#1D4ED8]" />
              <a
                href={`tel:${settings.whatsappNumber}`}
                className="font-bold text-[#1E1B4B] hover:text-[#DB2777]"
              >
                {settings.phoneDisplay}
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-[#0D9488]" />
              <span>DM @sr_tinycrafts on Instagram</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-pink-100 bg-white/80 px-4 py-4 text-center text-xs font-semibold text-slate-500">
        © {new Date().getFullYear()} {settings.brandName} · {settings.tagline} · All
        Rights Reserved.
      </div>
    </footer>
  );
}
