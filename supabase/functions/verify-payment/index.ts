import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import {
  getCorsHeaders,
  jsonResponse,
  sendOrderEmailIfConfigured,
} from "../_shared/cors.ts";

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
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
    const razorpayKeySecret = Deno.env.get("RAZORPAY_KEY_SECRET") || "";

    if (!razorpayKeySecret) {
      return jsonResponse(req, { error: "Payment verification secret not configured." }, 503);
    }

    const body = await req.json();
    const orderId = String(body.orderId || "").trim();
    const razorpayOrderId = String(body.razorpay_order_id || "").trim();
    const razorpayPaymentId = String(body.razorpay_payment_id || "").trim();
    const razorpaySignature = String(body.razorpay_signature || "").trim();

    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return jsonResponse(req, { error: "Missing payment verification fields." }, 400);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { data: order, error: fetchErr } = await supabase
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .eq("razorpay_order_id", razorpayOrderId)
      .single();

    if (fetchErr || !order) {
      return jsonResponse(req, { error: "Matching order not found." }, 404);
    }

    // Prevent duplicate verification/processing
    if (order.payment_status === "paid") {
      return jsonResponse(req, {
        verified: true,
        alreadyProcessed: true,
        orderCode: order.order_code,
        paymentStatus: "paid",
      });
    }

    // Cryptographic HMAC-SHA256 verification on the server
    const expectedSignature = await hmacSha256Hex(
      razorpayKeySecret,
      `${razorpayOrderId}|${razorpayPaymentId}`
    );

    if (!timingSafeEqualHex(expectedSignature.toLowerCase(), razorpaySignature.toLowerCase())) {
      await supabase
        .from("orders")
        .update({ payment_status: "failed" })
        .eq("id", order.id)
        .eq("payment_status", "pending");

      return jsonResponse(req, { error: "Invalid payment signature. Order not marked paid." }, 400);
    }

    const { data: updated, error: updErr } = await supabase
      .from("orders")
      .update({
        payment_status: "paid",
        order_status: "confirmed",
        razorpay_payment_id: razorpayPaymentId,
      })
      .eq("id", order.id)
      .eq("payment_status", "pending")
      .select("id, order_code, payment_status, final_amount, customer_name, email, spinner_coupon_code")
      .single();

    if (updErr || !updated) {
      return jsonResponse(req, { error: "Payment already processed or could not be updated." }, 409);
    }

    if (updated.spinner_coupon_code) {
      await supabase
        .from("spin_claims")
        .update({ is_used: true, used_order_id: updated.id })
        .eq("coupon_code", updated.spinner_coupon_code);
    }

    await sendOrderEmailIfConfigured({
      to: updated.email,
      orderCode: updated.order_code,
      customerName: updated.customer_name,
      finalAmount: Number(updated.final_amount),
      paymentMethod: "Razorpay / UPI",
      paymentStatus: "paid",
    });

    return jsonResponse(req, {
      verified: true,
      orderCode: updated.order_code,
      paymentStatus: "paid",
    });
  } catch (err) {
    console.error("verify-payment error:", err);
    return jsonResponse(req, { error: "Unexpected error verifying payment." }, 500);
  }
});
