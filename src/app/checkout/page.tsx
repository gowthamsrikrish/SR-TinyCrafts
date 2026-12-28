"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  CreditCard,
  Gift,
  Lock,
  MessageCircle,
  Printer,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { useStore } from "@/components/StoreProvider";
import { formatINR, getProductUnitPricing } from "@/lib/pricing";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import {
  buildOrderConfirmationWhatsAppMessage,
  buildWhatsAppLink,
} from "@/lib/whatsapp";

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface OrderConfirmation {
  orderCode: string;
  paymentMethod: "razorpay" | "cod";
  paymentStatus: "pending" | "paid" | "failed";
  finalAmount: number;
  customerName: string;
  phone: string;
  addressSummary: string;
  isPreview?: boolean;
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
      return resolve(true);
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const { items, totals, appliedReward, clearCart } = useCart();
  const { settings } = useStore();

  const idempotencyKeyRef = useRef<string>(
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `stc-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [houseNo, setHouseNo] = useState("");
  const [street, setStreet] = useState("");
  const [area, setArea] = useState("");
  const [city, setCity] = useState("Hyderabad");
  const [stateName, setStateName] = useState("Telangana");
  const [pincode, setPincode] = useState("");
  const [deliveryInstructions, setDeliveryInstructions] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"razorpay" | "cod">("razorpay");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const cleanPhone = phone.replace(/\D/g, "").slice(-10);
    if (cleanPhone.length !== 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (!/^\d{6}$/.test(pincode.trim())) {
      setError("Please enter a valid 6-digit PIN code.");
      return;
    }
    if (items.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    setSubmitting(true);
    const addressSummary = `${houseNo}, ${street}, ${area}, ${city}, ${stateName} - ${pincode}`;

    try {
      // Preview Mode when Supabase keys are not yet configured
      if (!isSupabaseConfigured || !supabase) {
        if (paymentMethod === "razorpay") {
          setError(
            "Online Razorpay payments require Supabase Edge Functions to securely verify signatures on the server. Please switch to Cash on Delivery (COD) for preview testing, or connect your Supabase & Razorpay keys."
          );
          setSubmitting(false);
          return;
        }

        const demoOrderCode = `STC-DEMO-${Date.now().toString().slice(-6)}`;
        setConfirmation({
          orderCode: demoOrderCode,
          paymentMethod: "cod",
          paymentStatus: "pending",
          finalAmount: totals.finalAmount,
          customerName: fullName.trim(),
          phone: cleanPhone,
          addressSummary,
          isPreview: true,
        });
        clearCart();
        setSubmitting(false);
        return;
      }

      // 1. Create order on server (authoritative pricing + idempotency key)
      const { data: orderData, error: createErr } = await supabase.functions.invoke(
        "create-order",
        {
          body: {
            idempotencyKey: idempotencyKeyRef.current,
            paymentMethod,
            spinnerCouponCode: appliedReward?.couponCode || null,
            customer: {
              fullName: fullName.trim(),
              phone: cleanPhone,
              email: email.trim() || null,
              houseNo: houseNo.trim(),
              street: street.trim(),
              area: area.trim(),
              city: city.trim(),
              state: stateName.trim(),
              pincode: pincode.trim(),
              deliveryInstructions: deliveryInstructions.trim(),
            },
            items: items.map((i) => ({
              productId: i.product.id,
              quantity: i.quantity,
              customisationNote: i.customisationNote || "",
            })),
          },
        }
      );

      if (createErr || orderData?.error) {
        setError(orderData?.error || createErr?.message || "Could not create order.");
        setSubmitting(false);
        return;
      }

      // 2. COD Flow -> saved with payment_status = 'pending'
      if (paymentMethod === "cod") {
        setConfirmation({
          orderCode: orderData.orderCode,
          paymentMethod: "cod",
          paymentStatus: "pending",
          finalAmount: Number(orderData.finalAmount),
          customerName: fullName.trim(),
          phone: cleanPhone,
          addressSummary,
        });
        clearCart();
        setSubmitting(false);
        return;
      }

      // 3. Razorpay Flow -> open checkout, then verify signature strictly on server
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setError("Could not load Razorpay checkout. Please try again or pick COD.");
        setSubmitting(false);
        return;
      }

      const RazorpayCtor = (
        window as unknown as {
          Razorpay: new (opts: Record<string, unknown>) => { open: () => void };
        }
      ).Razorpay;

      const rzp = new RazorpayCtor({
        key: orderData.razorpayKeyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: orderData.amountPaise,
        currency: "INR",
        name: settings.brandName,
        description: `Order ${orderData.orderCode}`,
        order_id: orderData.razorpayOrderId,
        prefill: {
          name: fullName.trim(),
          email: email.trim() || undefined,
          contact: cleanPhone,
        },
        theme: { color: "#DB2777" },
        handler: async (resp: RazorpaySuccessResponse) => {
          try {
            const { data: verifyData, error: verifyErr } =
              await supabase!.functions.invoke("verify-payment", {
                body: {
                  orderId: orderData.orderId,
                  razorpay_order_id: resp.razorpay_order_id,
                  razorpay_payment_id: resp.razorpay_payment_id,
                  razorpay_signature: resp.razorpay_signature,
                },
              });

            if (verifyErr || !verifyData?.verified) {
              setError(
                verifyData?.error ||
                  "Payment verification failed on the server. Order was NOT marked paid."
              );
              setSubmitting(false);
              return;
            }

            setConfirmation({
              orderCode: verifyData.orderCode || orderData.orderCode,
              paymentMethod: "razorpay",
              paymentStatus: "paid",
              finalAmount: Number(orderData.finalAmount),
              customerName: fullName.trim(),
              phone: cleanPhone,
              addressSummary,
            });
            clearCart();
          } catch {
            setError("Verification error. Please contact us on WhatsApp with your payment ID.");
          } finally {
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
          },
        },
      });

      rzp.open();
    } catch {
      setError("Unexpected error while placing your order. Please try again.");
      setSubmitting(false);
    }
  };

  if (confirmation) {
    const waHref = buildWhatsAppLink(
      settings.whatsappNumber,
      buildOrderConfirmationWhatsAppMessage({
        orderCode: confirmation.orderCode,
        customerName: confirmation.customerName,
        phone: confirmation.phone,
        finalAmount: confirmation.finalAmount,
        paymentMethod: confirmation.paymentMethod,
        paymentStatus: confirmation.paymentStatus,
        addressSummary: confirmation.addressSummary,
      })
    );

    return (
      <div className="min-h-screen bg-[#FFFDF5] py-14">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <div className="rounded-[2.5rem] border-4 border-emerald-100 bg-white p-8 text-center shadow-xl">
            <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-[#16A34A]">
              <CheckCircle2 className="h-12 w-12" />
            </span>
            <h1 className="mt-5 font-heading text-3xl font-bold text-[#1E1B4B]">
              Order Confirmed!
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Thank you for shopping with <strong>SR Tiny Crafts</strong>,{" "}
              {confirmation.customerName}!
            </p>

            <div className="mt-6 space-y-2 rounded-3xl border-2 border-pink-100 bg-pink-50/50 p-5 text-left text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Order ID</span>
                <strong className="font-heading text-[#1D4ED8]">
                  {confirmation.orderCode}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Total Amount</span>
                <strong className="text-[#DB2777]">
                  {formatINR(confirmation.finalAmount)}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Payment Method</span>
                <strong className="uppercase">{confirmation.paymentMethod}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Payment Status</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold uppercase ${
                    confirmation.paymentStatus === "paid"
                      ? "bg-emerald-200 text-emerald-900"
                      : "bg-amber-200 text-amber-900"
                  }`}
                >
                  {confirmation.paymentStatus}
                </span>
              </div>
            </div>

            {confirmation.isPreview && (
              <p className="mt-4 rounded-xl bg-sky-50 px-3 py-2 text-xs font-semibold text-[#1D4ED8]">
                Preview mode: connect your Supabase project to persist orders and send
                email confirmations automatically.
              </p>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#16A34A] px-6 text-sm font-extrabold text-white hover:bg-[#15803D]"
              >
                <MessageCircle className="h-5 w-5" />
                Send Confirmation on WhatsApp
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-slate-200 bg-white px-5 text-sm font-bold text-[#1E1B4B] hover:bg-slate-50 cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                Print Receipt
              </button>
            </div>

            <Link
              href="/products/"
              className="mt-6 inline-block text-sm font-bold text-[#DB2777] underline"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-[#FFFDF5] py-20 text-center px-4">
        <h1 className="font-heading text-3xl font-bold text-[#1E1B4B]">
          Your cart is empty
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Add some fun DIY kits before proceeding to checkout!
        </p>
        <Link
          href="/products/"
          className="mt-6 inline-flex rounded-full bg-[#DB2777] px-8 py-3 text-sm font-extrabold text-white hover:bg-[#BE185D]"
        >
          Browse DIY Kits
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFDF5] py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h1 className="mb-8 font-heading text-3xl font-bold text-[#1E1B4B] sm:text-4xl">
          Checkout
        </h1>

        <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-12">
          {/* Customer & Address Form */}
          <div className="space-y-6 rounded-3xl border-2 border-pink-100 bg-white p-6 shadow-sm lg:col-span-7">
            <h2 className="font-heading text-xl font-bold text-[#1D4ED8]">
              1. Customer & Delivery Details
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-extrabold text-[#1E1B4B]">
                  Full Name *
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="min-h-11 w-full rounded-xl border-2 border-slate-200 px-3.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#1E1B4B]">
                  Mobile Number *
                </label>
                <input
                  required
                  type="tel"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="min-h-11 w-full rounded-xl border-2 border-slate-200 px-3.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#1E1B4B]">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="For order confirmation"
                  className="min-h-11 w-full rounded-xl border-2 border-slate-200 px-3.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#1E1B4B]">
                  House / Flat No. *
                </label>
                <input
                  required
                  value={houseNo}
                  onChange={(e) => setHouseNo(e.target.value)}
                  placeholder="e.g., Flat 402, Block A"
                  className="min-h-11 w-full rounded-xl border-2 border-slate-200 px-3.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#1E1B4B]">
                  Street / Community *
                </label>
                <input
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="Street or apartment name"
                  className="min-h-11 w-full rounded-xl border-2 border-slate-200 px-3.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#1E1B4B]">
                  Area *
                </label>
                <input
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g., Mokila"
                  className="min-h-11 w-full rounded-xl border-2 border-slate-200 px-3.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#1E1B4B]">
                  City *
                </label>
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="min-h-11 w-full rounded-xl border-2 border-slate-200 px-3.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#1E1B4B]">
                  State *
                </label>
                <input
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="min-h-11 w-full rounded-xl border-2 border-slate-200 px-3.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#1E1B4B]">
                  PIN Code *
                </label>
                <input
                  required
                  inputMode="numeric"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="e.g., 501203"
                  className="min-h-11 w-full rounded-xl border-2 border-slate-200 px-3.5 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-extrabold text-[#1E1B4B]">
                  Delivery Instructions (Optional)
                </label>
                <textarea
                  rows={2}
                  value={deliveryInstructions}
                  onChange={(e) => setDeliveryInstructions(e.target.value)}
                  placeholder="Event date, preferred delivery time, or birthday tag note"
                  className="w-full rounded-xl border-2 border-slate-200 p-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
            </div>

            {/* Payment Option */}
            <div className="border-t border-pink-100 pt-5">
              <h2 className="mb-3 font-heading text-xl font-bold text-[#1D4ED8]">
                2. Payment Option
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition-colors ${
                    paymentMethod === "razorpay"
                      ? "border-[#DB2777] bg-pink-50"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === "razorpay"}
                    onChange={() => setPaymentMethod("razorpay")}
                    className="mt-1 accent-[#DB2777]"
                  />
                  <div>
                    <p className="inline-flex items-center gap-1.5 font-heading text-sm font-bold text-[#1E1B4B]">
                      <CreditCard className="h-4 w-4 text-[#DB2777]" />
                      UPI / Online (Razorpay)
                    </p>
                    <p className="text-xs text-slate-500">
                      GPay, PhonePe, Paytm, Cards — server verified
                    </p>
                  </div>
                </label>

                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition-colors ${
                    paymentMethod === "cod"
                      ? "border-[#0D9488] bg-emerald-50"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === "cod"}
                    onChange={() => setPaymentMethod("cod")}
                    className="mt-1 accent-[#0D9488]"
                  />
                  <div>
                    <p className="inline-flex items-center gap-1.5 font-heading text-sm font-bold text-[#1E1B4B]">
                      <Truck className="h-4 w-4 text-[#0D9488]" />
                      Cash on Delivery (COD)
                    </p>
                    <p className="text-xs text-slate-500">
                      Saved as Pending payment status
                    </p>
                  </div>
                </label>
              </div>
            </div>

            {error && (
              <p className="rounded-xl bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700" role="alert">
                {error}
              </p>
            )}
          </div>

          {/* Order Summary */}
          <aside className="h-fit space-y-4 rounded-3xl border-2 border-sky-100 bg-white p-6 shadow-sm lg:col-span-5">
            <h2 className="font-heading text-xl font-bold text-[#1E1B4B]">
              Order Summary ({totals.totalSets} sets)
            </h2>

            <ul className="max-h-64 space-y-2.5 overflow-y-auto pr-1 text-sm">
              {items.map((item) => {
                const p = getProductUnitPricing(item.product, item.quantity);
                return (
                  <li
                    key={item.product.id}
                    className="flex justify-between gap-2 border-b border-dashed border-slate-100 pb-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#1E1B4B]">
                        {item.product.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.quantity} × {formatINR(p.effectiveUnitPrice)}
                      </p>
                    </div>
                    <span className="shrink-0 font-bold text-[#1E1B4B]">
                      {formatINR(p.lineTotal)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>MRP Subtotal</span>
                <span>{formatINR(totals.regularSubtotal)}</span>
              </div>
              {totals.bulkAndOfferSavings > 0 && (
                <div className="flex justify-between font-semibold text-emerald-700">
                  <span>Offer / Bulk Savings</span>
                  <span>-{formatINR(totals.bulkAndOfferSavings)}</span>
                </div>
              )}
              {appliedReward && totals.eligibleForSpinner && (
                <div className="flex justify-between font-semibold text-[#7C3AED]">
                  <span className="inline-flex items-center gap-1">
                    <Gift className="h-4 w-4" />
                    {appliedReward.prize.label}
                  </span>
                  <span>-{formatINR(totals.spinnerDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t-2 border-pink-100 pt-3 font-heading text-xl font-bold text-[#1E1B4B]">
                <span>Total Payable</span>
                <span className="text-[#DB2777]">
                  {formatINR(totals.finalAmount)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#DB2777] to-[#7C3AED] px-6 text-base font-extrabold text-white shadow-lg transition-transform hover:scale-[1.01] disabled:opacity-60 cursor-pointer"
            >
              <Lock className="h-4 w-4" />
              {submitting
                ? "Processing Order..."
                : paymentMethod === "razorpay"
                ? `Pay ${formatINR(totals.finalAmount)} via Razorpay`
                : `Place COD Order · ${formatINR(totals.finalAmount)}`}
            </button>

            <div className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-500">
              <ShieldCheck className="h-4 w-4 text-[#0D9488]" />
              <span>Secure server-side verification & duplicate-order protection</span>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
