export function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowedOrigin = Deno.env.get("ALLOWED_ORIGIN") || "*";
  const allow =
    allowedOrigin === "*" || origin === allowedOrigin ? origin || "*" : allowedOrigin;

  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
}

export function jsonResponse(
  req: Request,
  body: unknown,
  status = 200
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...getCorsHeaders(req),
      "Content-Type": "application/json",
    },
  });
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export async function sendOrderEmailIfConfigured(params: {
  to?: string | null;
  orderCode: string;
  customerName: string;
  finalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
}) {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  const fromEmail =
    Deno.env.get("RESEND_FROM_EMAIL") || "SR Tiny Crafts <orders@srtinycrafts.com>";
  if (!apiKey || !params.to) return;

  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [params.to],
        subject: `Order Confirmed: ${params.orderCode} — SR Tiny Crafts`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#FFFDF5;border:2px solid #FBCFE8;border-radius:16px;">
            <h1 style="color:#1D4ED8;margin:0 0 8px;">Thank you, ${escapeHtml(params.customerName)}!</h1>
            <p style="color:#1E1B4B;margin:0 0 16px;">We received your order at <strong>SR Tiny Crafts</strong> — Little Hands, Big Creativity!</p>
            <div style="background:#FFFFFF;padding:16px;border-radius:12px;border:1px solid #E0E7FF;">
              <p style="margin:4px 0;"><strong>Order ID:</strong> ${escapeHtml(params.orderCode)}</p>
              <p style="margin:4px 0;"><strong>Total Amount:</strong> ₹${params.finalAmount.toFixed(2)}</p>
              <p style="margin:4px 0;"><strong>Payment Method:</strong> ${escapeHtml(params.paymentMethod.toUpperCase())}</p>
              <p style="margin:4px 0;"><strong>Payment Status:</strong> ${escapeHtml(params.paymentStatus.toUpperCase())}</p>
            </div>
            <p style="color:#475569;font-size:13px;margin-top:16px;">Need help or quick Mokila delivery? WhatsApp us at <strong>+91 99666 35247</strong>.</p>
          </div>
        `,
      }),
    });
  } catch (err) {
    console.error("Email send failed:", err);
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
