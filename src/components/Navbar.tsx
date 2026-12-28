"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  Menu,
  MessageCircle,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { BrandLogo } from "./BrandLogo";
import { useCart } from "./CartProvider";
import { useStore } from "./StoreProvider";

export function Navbar() {
  const { settings } = useStore();
  const { totals, openDrawer } = useCart();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setMobileSearchOpen(false);
    setMobileMenuOpen(false);
    router.push(trimmed ? `/products/?q=${encodeURIComponent(trimmed)}` : "/products/");
  };

  const whatsappHref = buildWhatsAppLink(
    settings.whatsappNumber,
    "Hello SR Tiny Crafts! I'd love to know more about your DIY kits and return gifts."
  );

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/products/", label: "Shop All" },
    { href: "/#diy-themes", label: "DIY Themes" },
    { href: "/#return-gifts", label: "Return Gifts" },
    { href: "/#lucky-spin", label: "Lucky Spin" },
    { href: "/#reviews", label: "Reviews" },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-pink-100 bg-white/95 backdrop-blur-md">
      {/* Top Announcement Bar */}
      <div className="bg-gradient-to-r from-[#1D4ED8] via-[#7C3AED] to-[#DB2777] px-3 py-1.5 text-center text-xs font-semibold text-white">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-[#FEF08A]" aria-hidden="true" />
          <span>{settings.announcement}</span>
        </span>
      </div>

      {/* Main Navigation */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 py-2.5 sm:py-3">
        <Link href="/" className="min-w-0 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 rounded-xl">
          <BrandLogo />
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-full px-3.5 py-2 text-sm font-bold text-[#1E1B4B] transition-colors hover:bg-pink-50 hover:text-[#DB2777]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Search + Actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <form
            onSubmit={handleSearch}
            className="relative hidden md:flex items-center"
            role="search"
          >
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search kits, themes..."
              aria-label="Search products"
              className="w-44 lg:w-56 rounded-full border-2 border-sky-200 bg-sky-50/70 py-2 pl-4 pr-10 text-sm font-medium text-[#1E1B4B] placeholder:text-slate-500 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Submit search"
              className="absolute right-1.5 flex h-8 w-8 items-center justify-center rounded-full text-[#1D4ED8] hover:bg-sky-100"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          {/* Mobile Search Toggle */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            aria-label="Toggle search"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-sky-200 bg-sky-50 text-[#1D4ED8] md:hidden cursor-pointer"
          >
            <Search className="h-4 w-4" />
          </button>

          {/* WhatsApp Icon (desktop/tablet; mobile inside menu) */}
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat on WhatsApp"
            title="Chat on WhatsApp"
            className="hidden sm:flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-sm transition-transform hover:scale-105 hover:bg-[#15803D]"
          >
            <MessageCircle className="h-5 w-5" />
          </a>

          {/* Cart Button */}
          <button
            type="button"
            onClick={openDrawer}
            aria-label={`Open shopping cart with ${totals.totalSets} sets`}
            className="relative flex h-10 sm:h-11 items-center gap-1 sm:gap-1.5 rounded-full bg-[#DB2777] px-2.5 sm:px-3.5 text-sm font-bold text-white shadow-sm transition-transform hover:scale-105 hover:bg-[#BE185D] cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className="hidden sm:inline">Cart</span>
            <span className="flex h-5 min-w-5 sm:h-6 sm:min-w-6 items-center justify-center rounded-full bg-[#FACC15] px-1 text-[11px] sm:text-xs font-extrabold text-[#1E1B4B]">
              {totals.totalSets}
            </span>
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-pink-200 bg-pink-50 text-[#DB2777] lg:hidden cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Search Bar */}
      {mobileSearchOpen && (
        <form
          onSubmit={handleSearch}
          className="border-t border-sky-100 bg-sky-50/70 px-4 py-3 md:hidden"
          role="search"
        >
          <div className="relative flex items-center">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search DIY kits, themes, return gifts..."
              aria-label="Search products"
              autoFocus
              className="w-full rounded-full border-2 border-sky-200 bg-white py-2.5 pl-4 pr-12 text-sm text-[#1E1B4B] focus:border-[#1D4ED8] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="absolute right-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-[#1D4ED8] text-white"
            >
              <Search className="h-4 w-4" />
            </button>
          </div>
        </form>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          className="border-t border-pink-100 bg-white px-4 py-3 lg:hidden"
          aria-label="Mobile navigation"
        >
          <div className="grid grid-cols-2 gap-2">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl bg-pink-50/70 px-4 py-3 text-sm font-bold text-[#1E1B4B] hover:bg-pink-100 hover:text-[#DB2777]"
              >
                {link.label}
              </Link>
            ))}
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="col-span-2 flex items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-3 text-sm font-bold text-white hover:bg-[#15803D]"
            >
              <MessageCircle className="h-4 w-4" />
              Chat on WhatsApp
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
