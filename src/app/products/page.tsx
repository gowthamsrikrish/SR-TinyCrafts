"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Filter, Search, X } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { useStore } from "@/components/StoreProvider";

function ProductsCatalogInner() {
  const { categories, products } = useStore();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const initialCat = searchParams.get("category") || "all";

  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCat);
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc">("featured");

  useEffect(() => {
    setQuery(searchParams.get("q") || "");
    setSelectedCategory(searchParams.get("category") || "all");
  }, [searchParams]);

  const categoryNameMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const filtered = useMemo(() => {
    let list = [...products];
    if (selectedCategory !== "all") {
      const cat = categories.find((c) => c.slug === selectedCategory);
      if (cat) {
        list = list.filter((p) => p.category_id === cat.id);
      }
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
      );
    }
    if (sortBy === "price-asc") {
      list.sort(
        (a, b) => (a.offer_price ?? a.regular_price) - (b.offer_price ?? b.regular_price)
      );
    } else if (sortBy === "price-desc") {
      list.sort(
        (a, b) => (b.offer_price ?? b.regular_price) - (a.offer_price ?? a.regular_price)
      );
    } else {
      list.sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
    }
    return list;
  }, [products, categories, selectedCategory, query, sortBy]);

  return (
    <div className="min-h-screen bg-[#FFFDF5] py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8 text-center">
          <h1 className="font-heading text-3xl font-bold text-[#1E1B4B] sm:text-4xl">
            Explore All DIY Kits & Gifts
          </h1>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Filter by theme, search by name or SKU, and unlock bulk prices on larger orders!
          </p>
        </div>

        {/* Search & Sort Controls */}
        <div className="mb-6 flex flex-col gap-3 rounded-3xl border-2 border-pink-100 bg-white p-4 shadow-xs md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1D4ED8]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search kits, themes, or SKU..."
              aria-label="Search catalog"
              className="min-h-11 w-full rounded-full border-2 border-sky-100 bg-sky-50/50 pl-10 pr-10 text-sm font-medium text-[#1E1B4B] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-[#DB2777]" aria-hidden="true" />
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "featured" | "price-asc" | "price-desc")
              }
              aria-label="Sort products"
              className="h-11 rounded-full border-2 border-pink-100 bg-pink-50/50 px-4 text-sm font-bold leading-none text-[#1E1B4B] focus:border-[#DB2777] focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="mb-8 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`min-h-10 rounded-full border-2 px-4 text-xs font-extrabold cursor-pointer ${
              selectedCategory === "all"
                ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                : "border-slate-200 bg-white text-[#1E1B4B] hover:border-[#1D4ED8]"
            }`}
          >
            All ({products.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`min-h-10 rounded-full border-2 px-4 text-xs font-extrabold cursor-pointer ${
                selectedCategory === cat.slug
                  ? "border-[#DB2777] bg-[#DB2777] text-white"
                  : "border-pink-100 bg-white text-[#1E1B4B] hover:border-[#DB2777]"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-pink-200 bg-pink-50/50 py-16 text-center">
            <h2 className="font-heading text-xl font-bold text-[#1E1B4B]">
              No matching kits found
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Try clearing your search or choosing another category.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedCategory("all");
              }}
              className="mt-4 rounded-full bg-[#DB2777] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#BE185D] cursor-pointer"
            >
              Show All Kits
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {filtered.map((product) => (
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
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center font-heading text-lg text-[#1E1B4B]">
          Loading DIY kits...
        </div>
      }
    >
      <ProductsCatalogInner />
    </Suspense>
  );
}
