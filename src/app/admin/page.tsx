"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  FolderPlus,
  Gift,
  LogOut,
  Package,
  Plus,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { formatINR } from "@/lib/pricing";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type {
  Category,
  OrderRecord,
  Product,
  Review,
  SpinnerConfig,
} from "@/lib/types";

type AdminTab = "products" | "categories" | "orders" | "reviews" | "spinner";

export default function AdminPage() {
  const { refreshStore } = useStore();
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<AdminTab>("products");
  const [notice, setNotice] = useState<string | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [spinnerCfg, setSpinnerCfg] = useState<SpinnerConfig | null>(null);

  // New category form
  const [catName, setCatName] = useState("");
  const [catColor, setCatColor] = useState("pink");

  // New product form
  const [pName, setPName] = useState("");
  const [pSku, setPSku] = useState("");
  const [pDesc, setPDesc] = useState("");
  const [pCatId, setPCatId] = useState("");
  const [pRegPrice, setPRegPrice] = useState("100");
  const [pOfferPrice, setPOfferPrice] = useState("80");
  const [pBulkPrice, setPBulkPrice] = useState("65");
  const [pMinQty, setPMinQty] = useState("1");
  const [pStock, setPStock] = useState("50");
  const [pMostOrdered, setPMostOrdered] = useState(false);
  const [pUpcoming, setPUpcoming] = useState(false);
  const [pCustomisable, setPCustomisable] = useState(true);
  const [pImages, setPImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((prev) => (prev === msg ? null : prev)), 4000);
  };

  const loadAdminData = useCallback(async () => {
    if (!supabase) return;
    const [pRes, cRes, oRes, rRes, sRes] = await Promise.all([
      supabase.from("products").select("*").order("created_at", { ascending: false }),
      supabase.from("categories").select("*").order("sort_order", { ascending: true }),
      supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("reviews").select("*").order("created_at", { ascending: false }),
      supabase.from("spinner_config").select("*").eq("id", 1).maybeSingle(),
    ]);
    if (pRes.data) setProducts(pRes.data as Product[]);
    if (cRes.data) {
      setCategories(cRes.data as Category[]);
      if (!pCatId && cRes.data.length > 0) setPCatId(cRes.data[0].id);
    }
    if (oRes.data) setOrders(oRes.data as OrderRecord[]);
    if (rRes.data) setReviews(rRes.data as Review[]);
    if (sRes.data) setSpinnerCfg(sRes.data as SpinnerConfig);
  }, [pCatId]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setCheckingAuth(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSessionEmail(data.session?.user?.email ?? null);
      setCheckingAuth(false);
      if (data.session) void loadAdminData();
    });
  }, [loadAdminData]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthError(null);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error || !data.session) {
      setAuthError(error?.message || "Invalid login credentials.");
      return;
    }
    const { data: adminRow } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", data.session.user.id)
      .maybeSingle();

    if (!adminRow) {
      await supabase.auth.signOut();
      setAuthError("This account is not listed in public.admin_users.");
      return;
    }

    setSessionEmail(data.session.user.email ?? email);
    await loadAdminData();
  };

  const handleLogout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSessionEmail(null);
  };

  const handleImageUpload = async (files: FileList | null) => {
    if (!supabase || !files || files.length === 0) return;
    setUploading(true);
    const uploaded: string[] = [];
    for (const file of Array.from(files)) {
      const ext = file.name.split(".").pop() || "jpg";
      const filePath = `products/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage
        .from("product-images")
        .upload(filePath, file, { cacheControl: "3600", upsert: false });
      if (!error) {
        const { data } = supabase.storage.from("product-images").getPublicUrl(filePath);
        uploaded.push(data.publicUrl);
      }
    }
    setPImages((prev) => [...prev, ...uploaded]);
    setUploading(false);
    flash(`Uploaded ${uploaded.length} image(s) to Supabase Storage.`);
  };

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !catName.trim()) return;
    const slug = catName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const { error } = await supabase.from("categories").insert({
      name: catName.trim(),
      slug,
      color_theme: catColor,
      sort_order: categories.length + 1,
      is_active: true,
    });
    if (error) {
      flash(`Error: ${error.message}`);
      return;
    }
    setCatName("");
    await loadAdminData();
    await refreshStore();
    flash("Category created!");
  };

  const handleAddProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !pName.trim() || !pSku.trim()) return;
    const slug = `${pName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")}-${pSku.trim().toLowerCase()}`;

    const { error } = await supabase.from("products").insert({
      name: pName.trim(),
      sku: pSku.trim().toUpperCase(),
      slug,
      description: pDesc.trim(),
      category_id: pCatId || null,
      images: pImages.length > 0 ? pImages : ["/images/products/hero-brand-intro.jpg"],
      regular_price: Number(pRegPrice) || 0,
      offer_price: pOfferPrice ? Number(pOfferPrice) : null,
      bulk_order_price: pBulkPrice ? Number(pBulkPrice) : null,
      min_order_qty: Math.max(1, Number(pMinQty) || 1),
      bulk_threshold: 25,
      stock: Math.max(0, Number(pStock) || 0),
      status: "active",
      is_featured: true,
      is_most_ordered: pMostOrdered,
      is_upcoming: pUpcoming,
      is_customisable: pCustomisable,
      includes: [],
    });
    if (error) {
      flash(`Error: ${error.message}`);
      return;
    }
    setPName("");
    setPSku("");
    setPDesc("");
    setPImages([]);
    await loadAdminData();
    await refreshStore();
    flash("Product added to catalog!");
  };

  const handleToggleProductStatus = async (product: Product) => {
    if (!supabase) return;
    const next = product.status === "active" ? "inactive" : "active";
    await supabase.from("products").update({ status: next }).eq("id", product.id);
    await loadAdminData();
    await refreshStore();
  };

  const handleUpdateOrderStatus = async (orderId: string, nextStatus: string) => {
    if (!supabase) return;
    await supabase.from("orders").update({ order_status: nextStatus }).eq("id", orderId);
    await loadAdminData();
    flash(`Order status updated to ${nextStatus}.`);
  };

  const handleMarkCodPaid = async (orderId: string) => {
    if (!supabase) return;
    await supabase
      .from("orders")
      .update({ payment_status: "paid", order_status: "delivered" })
      .eq("id", orderId);
    await loadAdminData();
    flash("Order marked Paid & Delivered.");
  };

  const handleSaveSpinner = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !spinnerCfg) return;
    const { error } = await supabase
      .from("spinner_config")
      .update({
        is_enabled: spinnerCfg.is_enabled,
        min_sets: Math.max(1, Number(spinnerCfg.min_sets) || 25),
        one_spin_per_phone: spinnerCfg.one_spin_per_phone,
        prizes: spinnerCfg.prizes,
      })
      .eq("id", 1);
    if (error) {
      flash(`Error: ${error.message}`);
      return;
    }
    await refreshStore();
    flash("Lucky Spin rules saved!");
  };

  if (checkingAuth) {
    return (
      <div className="py-20 text-center font-heading text-lg text-[#1E1B4B]">
        Checking admin session...
      </div>
    );
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen bg-[#FFFDF5] py-16 px-4">
        <div className="mx-auto max-w-2xl rounded-3xl border-2 border-sky-200 bg-white p-8 shadow-md">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-[#1D4ED8]">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <h1 className="mt-4 font-heading text-2xl font-bold text-[#1E1B4B]">
            Admin Dashboard — Connect Supabase to Activate
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            The complete Admin Dashboard is ready! To sign in and manage live products,
            multi-image uploads, dynamic categories, orders, reviews, and Lucky Spin rules:
          </p>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-slate-700">
            <li>
              Run <code>supabase/migrations/001_init.sql</code> and{" "}
              <code>supabase/seed.sql</code> in your Supabase SQL Editor.
            </li>
            <li>
              Create an admin user in Supabase Auth and insert its UUID into{" "}
              <code>public.admin_users</code>.
            </li>
            <li>
              Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to your GitHub Actions secrets
              (or <code>.env.local</code>).
            </li>
            <li>
              Deploy the 3 Edge Functions: <code>create-order</code>,{" "}
              <code>verify-payment</code>, and <code>spin-wheel</code>.
            </li>
          </ol>
        </div>
      </div>
    );
  }

  if (!sessionEmail) {
    return (
      <div className="min-h-screen bg-[#FFFDF5] py-16 px-4">
        <form
          onSubmit={handleLogin}
          className="mx-auto max-w-md space-y-4 rounded-3xl border-2 border-pink-100 bg-white p-8 shadow-lg"
        >
          <h1 className="font-heading text-2xl font-bold text-[#1E1B4B]">
            SR Tiny Crafts Admin
          </h1>
          <p className="text-xs text-slate-500">
            Sign in with your Supabase admin email & password.
          </p>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@srtinycrafts.com"
            className="min-h-11 w-full rounded-xl border-2 border-slate-200 px-3.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="min-h-11 w-full rounded-xl border-2 border-slate-200 px-3.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
          />
          {authError && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
              {authError}
            </p>
          )}
          <button
            type="submit"
            className="min-h-11 w-full rounded-full bg-[#1D4ED8] text-sm font-extrabold text-white hover:bg-[#1E3A8A] cursor-pointer"
          >
            Sign In
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFDF5] py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 border-pink-100 bg-white px-6 py-4 shadow-xs">
          <div>
            <h1 className="font-heading text-2xl font-bold text-[#1E1B4B]">
              Admin Dashboard
            </h1>
            <p className="text-xs font-semibold text-slate-500">
              Signed in as {sessionEmail}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>

        {notice && (
          <div className="rounded-2xl bg-emerald-100 px-4 py-3 text-sm font-bold text-emerald-900">
            {notice}
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: "products", label: `Products (${products.length})`, icon: Package },
            { id: "categories", label: `Categories (${categories.length})`, icon: FolderPlus },
            { id: "orders", label: `Orders (${orders.length})`, icon: ShoppingBag },
            { id: "reviews", label: `Reviews (${reviews.length})`, icon: Star },
            { id: "spinner", label: "Lucky Spin Rules", icon: Gift },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as AdminTab)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-extrabold cursor-pointer ${
                  tab === t.id
                    ? "bg-[#DB2777] text-white"
                    : "bg-white border border-pink-100 text-[#1E1B4B] hover:bg-pink-50"
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* PRODUCTS TAB */}
        {tab === "products" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleAddProduct}
              className="space-y-3 rounded-3xl border-2 border-sky-100 bg-white p-5 lg:col-span-5 h-fit"
            >
              <h2 className="font-heading text-lg font-bold text-[#1D4ED8] inline-flex items-center gap-1.5">
                <Plus className="h-5 w-5" /> Add New Product
              </h2>
              <input
                required
                placeholder="Product Name"
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                className="min-h-10 w-full rounded-xl border px-3 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="SKU (e.g. STC-NEW-01)"
                  value={pSku}
                  onChange={(e) => setPSku(e.target.value)}
                  className="min-h-10 rounded-xl border px-3 text-sm"
                />
                <select
                  value={pCatId}
                  onChange={(e) => setPCatId(e.target.value)}
                  className="min-h-10 rounded-xl border px-3 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={2}
                placeholder="Product description"
                value={pDesc}
                onChange={(e) => setPDesc(e.target.value)}
                className="w-full rounded-xl border p-3 text-sm"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  placeholder="MRP ₹"
                  value={pRegPrice}
                  onChange={(e) => setPRegPrice(e.target.value)}
                  className="min-h-10 rounded-xl border px-3 text-sm"
                />
                <input
                  type="number"
                  placeholder="Offer ₹"
                  value={pOfferPrice}
                  onChange={(e) => setPOfferPrice(e.target.value)}
                  className="min-h-10 rounded-xl border px-3 text-sm"
                />
                <input
                  type="number"
                  placeholder="Bulk ₹"
                  value={pBulkPrice}
                  onChange={(e) => setPBulkPrice(e.target.value)}
                  className="min-h-10 rounded-xl border px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Min Qty"
                  value={pMinQty}
                  onChange={(e) => setPMinQty(e.target.value)}
                  className="min-h-10 rounded-xl border px-3 text-sm"
                />
                <input
                  type="number"
                  placeholder="Stock"
                  value={pStock}
                  onChange={(e) => setPStock(e.target.value)}
                  className="min-h-10 rounded-xl border px-3 text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-3 text-xs font-bold">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={pMostOrdered}
                    onChange={(e) => setPMostOrdered(e.target.checked)}
                  />
                  Most Ordered
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={pUpcoming}
                    onChange={(e) => setPUpcoming(e.target.checked)}
                  />
                  Upcoming
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={pCustomisable}
                    onChange={(e) => setPCustomisable(e.target.checked)}
                  />
                  Customisable
                </label>
              </div>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-sky-200 bg-sky-50/50 py-3 text-xs font-bold text-[#1D4ED8]">
                <Upload className="h-4 w-4" />
                {uploading ? "Uploading..." : "Upload Product Images (Multiple)"}
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => void handleImageUpload(e.target.files)}
                  className="hidden"
                />
              </label>
              {pImages.length > 0 && (
                <p className="text-xs font-semibold text-emerald-700">
                  {pImages.length} image(s) attached
                </p>
              )}
              <button
                type="submit"
                className="min-h-11 w-full rounded-full bg-[#DB2777] text-sm font-extrabold text-white hover:bg-[#BE185D] cursor-pointer"
              >
                Save Product
              </button>
            </form>

            <div className="space-y-3 lg:col-span-7">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border bg-white p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate font-heading text-sm font-bold text-[#1E1B4B]">
                      {p.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {p.sku} · {formatINR(p.offer_price ?? p.regular_price)} · Stock:{" "}
                      {p.stock}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleToggleProductStatus(p)}
                    className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer ${
                      p.status === "active"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {p.status}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CATEGORIES TAB */}
        {tab === "categories" && (
          <div className="grid gap-6 md:grid-cols-2">
            <form
              onSubmit={handleAddCategory}
              className="space-y-3 rounded-3xl border bg-white p-5 h-fit"
            >
              <h2 className="font-heading text-lg font-bold text-[#1D4ED8]">
                Create New Category
              </h2>
              <input
                required
                placeholder="Category name (e.g., Dinosaur Themes)"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                className="min-h-11 w-full rounded-xl border px-3 text-sm"
              />
              <select
                value={catColor}
                onChange={(e) => setCatColor(e.target.value)}
                className="min-h-11 w-full rounded-xl border px-3 text-sm"
              >
                {["pink", "sky", "amber", "mint", "purple", "rose", "teal", "violet", "indigo"].map(
                  (c) => (
                    <option key={c} value={c}>
                      Pastel {c}
                    </option>
                  )
                )}
              </select>
              <button
                type="submit"
                className="min-h-11 w-full rounded-full bg-[#1D4ED8] text-sm font-extrabold text-white cursor-pointer"
              >
                Add Category
              </button>
            </form>

            <div className="space-y-2">
              {categories.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-2xl border bg-white px-4 py-3 text-sm"
                >
                  <span className="font-bold text-[#1E1B4B]">{c.name}</span>
                  <span className="text-xs text-slate-500">/{c.slug}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ORDERS TAB */}
        {tab === "orders" && (
          <div className="space-y-3">
            {orders.length === 0 ? (
              <div className="rounded-3xl bg-white p-10 text-center text-sm text-slate-500">
                No orders yet.
              </div>
            ) : (
              orders.map((o) => (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-white p-4 text-sm"
                >
                  <div>
                    <p className="font-heading font-bold text-[#1D4ED8]">
                      {o.order_code} · {formatINR(o.final_amount)}
                    </p>
                    <p className="text-xs text-slate-600">
                      {o.customer_name} ({o.phone}) · {o.area}, {o.city} - {o.pincode}
                    </p>
                    <p className="mt-1 text-xs font-bold">
                      Payment: {o.payment_method.toUpperCase()} ({o.payment_status})
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={o.order_status}
                      onChange={(e) => void handleUpdateOrderStatus(o.id, e.target.value)}
                      className="rounded-full border px-3 py-1.5 text-xs font-bold"
                    >
                      {["new", "confirmed", "packed", "shipped", "delivered", "cancelled"].map(
                        (s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        )
                      )}
                    </select>
                    {o.payment_status === "pending" && o.payment_method === "cod" && (
                      <button
                        type="button"
                        onClick={() => void handleMarkCodPaid(o.id)}
                        className="rounded-full bg-[#16A34A] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        Mark COD Paid
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* REVIEWS TAB */}
        {tab === "reviews" && (
          <div className="space-y-3">
            {reviews.map((r) => (
              <div
                key={r.id}
                className="flex items-start justify-between gap-4 rounded-2xl border bg-white p-4 text-sm"
              >
                <div>
                  <p className="font-bold text-[#1E1B4B]">
                    {r.customer_name} ({r.rating}★)
                  </p>
                  <p className="text-xs text-slate-600">{r.comment}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await supabase?.from("reviews").delete().eq("id", r.id);
                    await loadAdminData();
                    await refreshStore();
                  }}
                  aria-label="Delete review"
                  className="text-rose-500 hover:text-rose-700 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* SPINNER TAB */}
        {tab === "spinner" && spinnerCfg && (
          <form
            onSubmit={handleSaveSpinner}
            className="max-w-xl space-y-4 rounded-3xl border bg-white p-6"
          >
            <h2 className="font-heading text-lg font-bold text-[#DB2777] inline-flex items-center gap-2">
              <Settings className="h-5 w-5" /> Lucky Spin Configuration
            </h2>
            <label className="flex items-center gap-2 text-sm font-bold">
              <input
                type="checkbox"
                checked={spinnerCfg.is_enabled}
                onChange={(e) =>
                  setSpinnerCfg({ ...spinnerCfg, is_enabled: e.target.checked })
                }
              />
              Enable Bulk Order Lucky Spin Wheel
            </label>
            <label className="block text-sm font-bold">
              Minimum Eligible Sets
              <input
                type="number"
                value={spinnerCfg.min_sets}
                onChange={(e) =>
                  setSpinnerCfg({
                    ...spinnerCfg,
                    min_sets: Math.max(1, Number(e.target.value) || 25),
                  })
                }
                className="mt-1 min-h-10 w-32 block rounded-xl border px-3"
              />
            </label>
            <label className="flex items-center gap-2 text-sm font-bold">
              <input
                type="checkbox"
                checked={spinnerCfg.one_spin_per_phone}
                onChange={(e) =>
                  setSpinnerCfg({
                    ...spinnerCfg,
                    one_spin_per_phone: e.target.checked,
                  })
                }
              />
              Enforce one spin per customer mobile number
            </label>
            <button
              type="submit"
              className="min-h-11 rounded-full bg-[#DB2777] px-6 text-sm font-extrabold text-white cursor-pointer"
            >
              Save Spinner Settings
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
