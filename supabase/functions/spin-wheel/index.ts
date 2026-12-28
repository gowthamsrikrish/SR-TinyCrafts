import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { getCorsHeaders, jsonResponse, normalizePhone } from "../_shared/cors.ts";

interface PrizeOption {
  id: string;
  label: string;
  type: "none" | "free_set" | "percent";
  value: number;
  weight: number;
  color: string;
}

function pickWeightedPrize(prizes: PrizeOption[]): { prize: PrizeOption; index: number } {
  const totalWeight = prizes.reduce((sum, p) => sum + Math.max(0, Number(p.weight) || 0), 0);
  if (totalWeight <= 0) {
    return { prize: prizes[0], index: 0 };
  }
  const randomBuffer = new Uint32Array(1);
  crypto.getRandomValues(randomBuffer);
  let target = (randomBuffer[0] / (0xffffffff + 1)) * totalWeight;

  for (let i = 0; i < prizes.length; i++) {
    target -= Math.max(0, Number(prizes[i].weight) || 0);
    if (target <= 0) {
      return { prize: prizes[i], index: i };
    }
  }
  return { prize: prizes[prizes.length - 1], index: prizes.length - 1 };
}

function generateCouponCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes, (b) => chars[b % chars.length]).join("");
  return `STC-SPIN-${suffix}`;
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

    const body = await req.json();
    const phone = normalizePhone(String(body.phone || ""));
    const totalSets = Number(body.totalSets || 0);

    if (phone.length !== 10) {
      return jsonResponse(req, { error: "Please enter a valid 10-digit mobile number." }, 400);
    }

    const { data: config, error: cfgErr } = await supabase
      .from("spinner_config")
      .select("*")
      .eq("id", 1)
      .single();

    if (cfgErr || !config) {
      return jsonResponse(req, { error: "Spinner configuration unavailable." }, 500);
    }
    if (!config.is_enabled) {
      return jsonResponse(req, { error: "Lucky Spin is currently paused." }, 400);
    }
    if (!Number.isFinite(totalSets) || totalSets < Number(config.min_sets)) {
      return jsonResponse(
        req,
        { error: `You need at least ${config.min_sets} sets in your cart to unlock Lucky Spin.` },
        400
      );
    }

    if (config.one_spin_per_phone) {
      const { data: existing } = await supabase
        .from("spin_claims")
        .select("coupon_code, prize_id, prize_label, prize_type, prize_value, is_used")
        .eq("phone", phone)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existing) {
        return jsonResponse(req, {
          error: existing.is_used
            ? "This mobile number has already claimed and used its Lucky Spin reward."
            : `You already spun! Your reward is "${existing.prize_label}" (Code: ${existing.coupon_code}).`,
          existingClaim: existing,
        }, 409);
      }
    }

    const prizes = (config.prizes || []) as PrizeOption[];
    if (prizes.length === 0) {
      return jsonResponse(req, { error: "No prizes configured." }, 500);
    }

    const { prize, index } = pickWeightedPrize(prizes);
    const couponCode = generateCouponCode();

    const { error: insErr } = await supabase.from("spin_claims").insert({
      phone,
      coupon_code: couponCode,
      prize_id: prize.id,
      prize_label: prize.label,
      prize_type: prize.type,
      prize_value: prize.value,
      total_sets: Math.floor(totalSets),
    });

    if (insErr) {
      console.error("spin_claims insert error", insErr);
      return jsonResponse(req, { error: "Could not record spin. Please try again." }, 500);
    }

    return jsonResponse(req, {
      prizeIndex: index,
      prize,
      couponCode,
    });
  } catch (err) {
    console.error("spin-wheel error:", err);
    return jsonResponse(req, { error: "Unexpected error processing Lucky Spin." }, 500);
  }
});
