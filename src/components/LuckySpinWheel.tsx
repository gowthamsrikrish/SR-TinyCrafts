"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Gift, Lock, PartyPopper, Sparkles } from "lucide-react";
import confetti from "canvas-confetti";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { SpinnerPrize } from "@/lib/types";
import { useCart } from "./CartProvider";
import { useStore } from "./StoreProvider";

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export function LuckySpinWheel() {
  const { spinnerConfig } = useStore();
  const { totals, appliedReward, applySpinReward } = useCart();

  const [phone, setPhone] = useState("");
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [resultMessage, setResultMessage] = useState<string | null>(null);

  if (!spinnerConfig.is_enabled) return null;

  const prizes = spinnerConfig.prizes;
  const sliceAngle = 360 / Math.max(1, prizes.length);
  const isEligible = totals.totalSets >= spinnerConfig.min_sets;

  const triggerConfetti = () => {
    try {
      void confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.65 },
        colors: ["#DB2777", "#FACC15", "#1D4ED8", "#10B981", "#7C3AED"],
      });
    } catch {
      // ignore if canvas unavailable
    }
  };

  const handleSpin = async () => {
    setError(null);
    setResultMessage(null);

    if (!isEligible) {
      setError(`Add at least ${spinnerConfig.min_sets} sets to your cart to unlock your Lucky Spin!`);
      return;
    }

    const digits = phone.replace(/\D/g, "").slice(-10);
    if (digits.length !== 10) {
      setError("Please enter a valid 10-digit mobile number to claim your one-time spin.");
      return;
    }

    setSpinning(true);

    try {
      let prizeIndex = 0;
      let winningPrize: SpinnerPrize = prizes[0];
      let couponCode = "";

      if (isSupabaseConfigured && supabase) {
        const { data, error: fnErr } = await supabase.functions.invoke("spin-wheel", {
          body: { phone: digits, totalSets: totals.totalSets },
        });
        if (fnErr || data?.error) {
          setError(data?.error || fnErr?.message || "Could not process spin right now.");
          setSpinning(false);
          return;
        }
        prizeIndex = Number(data.prizeIndex ?? 0);
        winningPrize = data.prize as SpinnerPrize;
        couponCode = String(data.couponCode);
      } else {
        // Preview mode (when Supabase env keys are not yet attached)
        const storageKey = `sr_preview_spin_${digits}`;
        const prev = localStorage.getItem(storageKey);
        if (prev && spinnerConfig.one_spin_per_phone) {
          setError("Preview mode: this mobile number has already spun once.");
          setSpinning(false);
          return;
        }
        const totalWeight = prizes.reduce((s, p) => s + Math.max(0, p.weight), 0);
        let target = Math.random() * totalWeight;
        for (let i = 0; i < prizes.length; i++) {
          target -= Math.max(0, prizes[i].weight);
          if (target <= 0) {
            prizeIndex = i;
            winningPrize = prizes[i];
            break;
          }
        }
        couponCode = `STC-DEMO-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
        localStorage.setItem(storageKey, couponCode);
      }

      // Compute final rotation so winning slice lands directly under top pointer (0 deg)
      const sliceCenter = prizeIndex * sliceAngle + sliceAngle / 2;
      const targetMod = (360 - sliceCenter) % 360;
      const currentMod = rotation % 360;
      const delta = (targetMod - currentMod + 360) % 360;
      const finalRotation = rotation + 360 * 5 + delta;

      setRotation(finalRotation);

      window.setTimeout(() => {
        setSpinning(false);
        applySpinReward({ couponCode, phone: digits, prize: winningPrize });
        if (winningPrize.type === "none") {
          setResultMessage(`Aww! "${winningPrize.label}" — thanks for ordering bulk with us!`);
        } else {
          triggerConfetti();
          setResultMessage(
            `Woohoo! You won "${winningPrize.label}"! Coupon ${couponCode} is auto-applied to your cart & checkout.`
          );
        }
      }, 4200);
    } catch {
      setError("Something went wrong while spinning. Please try again.");
      setSpinning(false);
    }
  };

  return (
    <section
      id="lucky-spin"
      className="relative overflow-hidden bg-gradient-to-br from-[#FEFCE8] via-[#FDF2F8] to-[#EFF6FF] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-center gap-10 rounded-[2.5rem] border-4 border-white bg-white/85 p-6 shadow-xl shadow-pink-200/50 backdrop-blur-sm sm:p-10 lg:grid-cols-12">
          {/* Wheel Graphic */}
          <div className="flex flex-col items-center lg:col-span-6">
            <div className="relative flex h-72 w-72 items-center justify-center sm:h-84 sm:w-84">
              {/* Pointer triangle */}
              <div
                className="absolute -top-3 left-1/2 z-20 -translate-x-1/2"
                aria-hidden="true"
              >
                <svg width="36" height="36" viewBox="0 0 36 36">
                  <polygon
                    points="18,34 4,4 32,4"
                    fill="#DB2777"
                    stroke="#FFFFFF"
                    strokeWidth="3"
                  />
                </svg>
              </div>

              {/* Rotating SVG Wheel */}
              <div
                className="h-full w-full rounded-full border-8 border-[#FACC15] shadow-2xl"
                style={{
                  transform: `rotate(${rotation}deg)`,
                  transition: spinning
                    ? "transform 4s cubic-bezier(0.17, 0.67, 0.12, 0.99)"
                    : "none",
                }}
              >
                <svg viewBox="0 0 300 300" className="h-full w-full">
                  {prizes.map((prize, idx) => {
                    const start = idx * sliceAngle;
                    const end = start + sliceAngle;
                    const mid = start + sliceAngle / 2;
                    const labelPos = polarToCartesian(150, 150, 92, mid);
                    return (
                      <g key={prize.id}>
                        <path
                          d={describeSlice(150, 150, 150, start, end)}
                          fill={prize.color}
                          stroke="#FFFFFF"
                          strokeWidth="3"
                        />
                        <text
                          x={labelPos.x}
                          y={labelPos.y}
                          fill="#1E1B4B"
                          fontSize="13"
                          fontWeight="800"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          transform={`rotate(${mid}, ${labelPos.x}, ${labelPos.y})`}
                        >
                          {prize.label}
                        </text>
                      </g>
                    );
                  })}
                  <circle cx="150" cy="150" r="24" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="4" />
                  <text
                    x="150"
                    y="151"
                    fill="#FEF08A"
                    fontSize="11"
                    fontWeight="800"
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    SPIN
                  </text>
                </svg>
              </div>
            </div>
          </div>

          {/* Copy & Controls */}
          <div className="space-y-5 lg:col-span-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3.5 py-1 text-xs font-extrabold text-amber-900">
              <Gift className="h-4 w-4 text-[#DB2777]" aria-hidden="true" />
              Bulk Order Reward Wheel
            </span>

            <h2 className="font-heading text-3xl font-bold leading-tight text-[#1E1B4B] sm:text-4xl">
              Lucky Spin for{" "}
              <span className="text-[#DB2777]">{spinnerConfig.min_sets}+ Sets!</span>
            </h2>

            <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
              Ordering return gifts for a birthday or school event? Add at least{" "}
              <strong>{spinnerConfig.min_sets} sets</strong> to your cart and spin the
              wheel once to win <strong>One Free Set</strong>, <strong>5% Off</strong>,
              or <strong>10% Off</strong>!
            </p>

            {/* Prize Pills */}
            <div className="flex flex-wrap gap-2">
              {prizes.map((p) => (
                <span
                  key={p.id}
                  style={{ backgroundColor: p.color }}
                  className="rounded-full border border-white px-3 py-1 text-xs font-extrabold text-[#1E1B4B] shadow-xs"
                >
                  {p.label}
                </span>
              ))}
            </div>

            {/* Eligibility Box */}
            {!isEligible ? (
              <div className="rounded-2xl border-2 border-dashed border-sky-200 bg-sky-50/70 p-4">
                <div className="flex items-start gap-3">
                  <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#1D4ED8]" />
                  <div>
                    <p className="text-sm font-bold text-[#1E1B4B]">
                      Currently in cart: {totals.totalSets} / {spinnerConfig.min_sets} sets
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Add{" "}
                      <strong className="text-[#DB2777]">
                        {totals.setsNeededForSpinner} more sets
                      </strong>{" "}
                      to unlock your Lucky Spin!
                    </p>
                    <Link
                      href="/products/"
                      className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#1D4ED8] px-4 py-2 text-xs font-bold text-white hover:bg-[#1E3A8A]"
                    >
                      Add Bulk Sets Now
                    </Link>
                  </div>
                </div>
              </div>
            ) : appliedReward ? (
              <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-4">
                <div className="flex items-start gap-3">
                  <PartyPopper className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                  <div className="space-y-1">
                    <p className="text-sm font-extrabold text-emerald-900">
                      Reward Claimed: {appliedReward.prize.label}
                    </p>
                    <p className="text-xs text-emerald-800">
                      Code: <strong>{appliedReward.couponCode}</strong> (auto-applied to
                      your cart & WhatsApp order!)
                    </p>
                    <Link
                      href="/checkout/"
                      className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#DB2777] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#BE185D]"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Go to Checkout
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-2xl border-2 border-emerald-200 bg-emerald-50/70 p-4">
                <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-800">
                  <Sparkles className="h-4 w-4" />
                  Unlocked! ({totals.totalSets} sets in cart)
                </p>
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter 10-digit mobile number"
                    aria-label="Mobile number for Lucky Spin"
                    className="min-h-12 flex-1 rounded-full border-2 border-emerald-200 bg-white px-4 text-sm font-semibold text-[#1E1B4B] focus:border-[#1D4ED8] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSpin}
                    disabled={spinning}
                    className="min-h-12 rounded-full bg-gradient-to-r from-[#DB2777] to-[#7C3AED] px-7 text-sm font-extrabold text-white shadow-md transition-transform hover:scale-105 disabled:opacity-60 cursor-pointer"
                  >
                    {spinning ? "Spinning..." : "Spin the Wheel!"}
                  </button>
                </div>
                {!isSupabaseConfigured && (
                  <p className="text-[11px] font-semibold text-slate-500">
                    Preview mode: spin result is simulated locally until Supabase Edge Functions are connected.
                  </p>
                )}
              </div>
            )}

            {error && (
              <p className="rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700" role="alert">
                {error}
              </p>
            )}
            {resultMessage && (
              <p className="rounded-xl bg-emerald-100 px-3.5 py-2.5 text-xs font-bold text-emerald-900" role="status">
                {resultMessage}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
