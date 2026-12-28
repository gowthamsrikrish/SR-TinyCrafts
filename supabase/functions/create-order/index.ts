import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import {
  getCorsHeaders,
  jsonResponse,
  normalizePhone,
  sendOrderEmailIfConfigured,
} from "../_shared/cors.ts";

interface CartInputItem {
  productId: string;
  quantity: number;
  customisationNote?: string;
}

function generateOrderCode(): string {
  const now = new Date();
  const y = String(now.getUTCFullYear()).slice(-2);
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const rand = new Uint8Array(3);
  crypto.getRandomValues(rand);
  const hex = Array.from(rand, (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
  return `STC-${y}${m}${d}-${hex}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: getCorsHeaders(req) });
  }
  if (req.method !== "POST") {
    return jsonResponse(req, { error: "Method not allowed" }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const payload = await req.json();
    const idempotencyKey = String(payload.idempotencyKey || "").trim();
    const paymentMethod = payload.paymentMethod === "razorpay" ? "razorpay" : "cod";
    const items = (payload.items || []) as CartInputItem[];
    const customer = payload.customer || {};
    const phone = normalizePhone(String(customer.phone || ""));
    const couponCode = payload.spinnerCouponCode
      ? String(payload.spinnerCouponCode).trim().toUpperCase()
      : null;

    if (!idempotencyKey || idempotencyKey.length < 8) {
      return jsonResponse(req, { error: "Invalid request idempotency key." }, 400);
    }
    if (!customer.fullName || phone.length !== 10 || !customer.houseNo || !customer.street || !customer.area || !customer.city || !customer.state || !/^\d{6}$/.test(String(customer.pincode || ""))) {
      return jsonResponse(req, { error: "Please complete all required customer and address fields." }, 400);
    }
    if (!Array.isArray(items) || items.length === 0) {
      return jsonResponse(req, { error: "Your cart is empty." }, 400);
    }

    // Prevent duplicate order creation using idempotency key
    const { data: existingOrder } = await supabase
      .from("orders")
      .select("id, order_code, payment_method, payment_status, razorpay_order_id, final_amount")
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle();

    if (existingOrder) {
      return jsonResponse(req, {
        duplicate: true,
        orderId: existingOrder.id,
        orderCode: existingOrder.order_code,
        paymentMethod: existingOrder.payment_method,
        paymentStatus: existingOrder.payment_status,
        razorpayOrderId: existingOrder.razorpay_order_id,
        finalAmount: Number(existingOrder.final_amount),
        razorpayKeyId: Deno.env.get("RAZORPAY_KEY_ID") || null,
      });
    }

    // Fetch authoritative product prices from DB
    const productIds = [...new Set(items.map((i) => i.productId))];
    const { data: dbProducts, error: prodErr } = await supabase
      .from("products")
      .select("*")
      .in("id", productIds)
      .eq("status", "active");

    if (prodErr || !dbProducts || dbProducts.length === 0) {
      return jsonResponse(req, { error: "Selected products could not be verified." }, 400);
    }

    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    let totalSets = 0;
    let regularSubtotal = 0;
    let effectiveSubtotal = 0;
    let cheapestUnitPrice = Infinity;

    const orderItemsData: Array<{
      product_id: string;
      product_name: string;
      sku: string;
      unit_price: number;
      quantity: number;
      line_total: number;
      customisation_note: string;
    }> = [];

    for (const reqItem of items) {
      const product = productMap.get(reqItem.productId);
      if (!product) {
        return jsonResponse(req, { error: "One of the items in your cart is unavailable." }, 400);
      }
      const qty = Math.floor(Number(reqItem.quantity || 0));
      if (!Number.isFinite(qty) || qty < Number(product.min_order_qty || 1)) {
        return jsonResponse(
          req,
          { error: `Minimum order quantity for ${product.name} is ${product.min_order_qty}.` },
          400
        );
      }
      if (!product.is_upcoming && Number(product.stock) < qty) {
        return jsonResponse(
          req,
          { error: `Only ${product.stock} sets left in stock for ${product.name}.` },
          400
        );
      }

      const regular = Number(product.regular_price);
      const offer = product.offer_price !== null ? Number(product.offer_price) : regular;
      const bulkThreshold = Number(product.bulk_threshold || 25);
      const isBulk = product.bulk_order_price !== null && qty >= bulkThreshold;
      const unitPrice = isBulk ? Number(product.bulk_order_price) : offer;

      totalSets += qty;
      regularSubtotal += regular * qty;
      effectiveSubtotal += unitPrice * qty;
      cheapestUnitPrice = Math.min(cheapestUnitPrice, unitPrice);

      orderItemsData.push({
        product_id: product.id,
        product_name: product.name,
        sku: product.sku,
        unit_price: unitPrice,
        quantity: qty,
        line_total: Number((unitPrice * qty).toFixed(2)),
        customisation_note: String(reqItem.customisationNote || "").slice(0, 300),
      });
    }

    const bulkDiscount = Math.max(0, Number((regularSubtotal - effectiveSubtotal).toFixed(2)));
    let spinnerDiscount = 0;
    let spinnerPrizeLabel: string | null = null;
    let validCouponCode: string | null = null;

    if (couponCode) {
      const { data: claim } = await supabase
        .from("spin_claims")
        .select("*")
        .eq("coupon_code", couponCode)
        .eq("phone", phone)
        .eq("is_used", false)
        .maybeSingle();

      if (claim && totalSets >= 25) {
        validCouponCode = claim.coupon_code;
        spinnerPrizeLabel = claim.prize_label;
        if (claim.prize_type === "percent") {
          spinnerDiscount = Number(
            ((effectiveSubtotal * Number(claim.prize_value)) / 100).toFixed(2)
          );
        } else if (claim.prize_type === "free_set" && Number.isFinite(cheapestUnitPrice)) {
          spinnerDiscount = Number(cheapestUnitPrice.toFixed(2));
        }
      }
    }

    const finalAmount = Math.max(
      0,
      Number((effectiveSubtotal - spinnerDiscount).toFixed(2))
    );
    const orderCode = generateOrderCode();

    let razorpayOrderId: string | null = null;
    const razorpayKeyId = Deno.env.get("RAZORPAY_KEY_ID") || "";
    const razorpayKeySecret = Deno.env.get("RAZORPAY_KEY_SECRET") || "";

    if (paymentMethod === "razorpay") {
      if (!razorpayKeyId || !razorpayKeySecret) {
        return jsonResponse(
          req,
          { error: "Online Razorpay payments are not configured yet. Please choose COD or WhatsApp." },
          503
        );
      }

      const authHeader = "Basic " + btoa(`${razorpayKeyId}:${razorpayKeySecret}`);
      const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: Math.round(finalAmount * 100),
          currency: "INR",
          receipt: orderCode,
          notes: {
            order_code: orderCode,
            customer_phone: phone,
          },
        }),
      });

      if (!rzpRes.ok) {
        const errText = await rzpRes.text();
        console.error("Razorpay order creation failed:", errText);
        return jsonResponse(req, { error: "Could not initialize Razorpay payment. Try again." }, 502);
      }

      const rzpData = await rzpRes.json();
      razorpayOrderId = rzpData.id;
    }

    // Save order in Postgres (always payment_status = 'pending' initially)
    const { data: createdOrder, error: orderErr } = await supabase
      .from("orders")
      .insert({
        order_code: orderCode,
        idempotency_key: idempotencyKey,
        customer_name: String(customer.fullName).trim(),
        phone,
        email: customer.email ? String(customer.email).trim() : null,
        house_no: String(customer.houseNo).trim(),
        street: String(customer.street).trim(),
        area: String(customer.area).trim(),
        city: String(customer.city).trim(),
        state: String(customer.state).trim(),
        pincode: String(customer.pincode).trim(),
        delivery_instructions: String(customer.deliveryInstructions || "").trim(),
        payment_method: paymentMethod,
        payment_status: "pending",
        order_status: paymentMethod === "cod" ? "confirmed" : "new",
        razorpay_order_id: razorpayOrderId,
        subtotal: Number(regularSubtotal.toFixed(2)),
        bulk_discount: bulkDiscount,
        spinner_discount: spinnerDiscount,
        spinner_coupon_code: validCouponCode,
        spinner_prize_label: spinnerPrizeLabel,
        final_amount: finalAmount,
        total_sets: totalSets,
      })
      .select("id, order_code, payment_status, final_amount, razorpay_order_id")
      .single();

    if (orderErr || !createdOrder) {
      console.error("Order insert failed:", orderErr);
      return jsonResponse(req, { error: "Could not save order." }, 500);
    }

    await supabase.from("order_items").insert(
      orderItemsData.map((oi) => ({
        ...oi,
        order_id: createdOrder.id,
      }))
    );

    if (paymentMethod === "cod") {
      if (validCouponCode) {
        await supabase
          .from("spin_claims")
          .update({ is_used: true, used_order_id: createdOrder.id })
          .eq("coupon_code", validCouponCode);
      }
      await sendOrderEmailIfConfigured({
        to: customer.email || null,
        orderCode: createdOrder.order_code,
        customerName: String(customer.fullName).trim(),
        finalAmount,
        paymentMethod: "COD",
        paymentStatus: "pending",
      });
    }

    return jsonResponse(req, {
      orderId: createdOrder.id,
      orderCode: createdOrder.order_code,
      paymentMethod,
      paymentStatus: "pending",
      finalAmount: Number(createdOrder.final_amount),
      razorpayOrderId: createdOrder.razorpay_order_id,
      razorpayKeyId: paymentMethod === "razorpay" ? razorpayKeyId : null,
      amountPaise: Math.round(finalAmount * 100),
    });
  } catch (err) {
    console.error("create-order error:", err);
    return jsonResponse(req, { error: "Unexpected error creating order." }, 500);
  }
});
