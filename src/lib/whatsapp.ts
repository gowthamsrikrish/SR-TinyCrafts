import { calculateCartTotals, formatINR, getProductUnitPricing } from "./pricing.ts";
import type { AppliedSpinReward, CartItem } from "./types.ts";

export function cleanWhatsAppNumber(raw?: string): string {
  const fallback = "919966635247";
  const digits = (raw || fallback).replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits || fallback;
}

export function buildWhatsAppLink(whatsappNumber: string, message: string): string {
  const clean = cleanWhatsAppNumber(whatsappNumber);
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

export function buildCartWhatsAppMessage(params: {
  items: CartItem[];
  appliedReward: AppliedSpinReward | null;
  minSpinnerSets?: number;
  customerNote?: string;
}): string {
  const totals = calculateCartTotals(
    params.items,
    params.appliedReward,
    params.minSpinnerSets ?? 25
  );

  const lines: string[] = [
    "Hello *SR Tiny Crafts*!",
    "I would like to order the following DIY kits:",
    "",
  ];

  params.items.forEach((item, idx) => {
    const pricing = getProductUnitPricing(item.product, item.quantity);
    const bulkTag = pricing.isBulkApplied ? " (Bulk Rate)" : "";
    lines.push(
      `${idx + 1}. *${item.product.name}* (SKU: ${item.product.sku})`,
      `   Qty: ${item.quantity} × ${formatINR(pricing.effectiveUnitPrice)}${bulkTag} = *${formatINR(pricing.lineTotal)}*`
    );
    if (item.customisationNote?.trim()) {
      lines.push(`   Custom Note: ${item.customisationNote.trim()}`);
    }
  });

  lines.push(
    "",
    `Total Sets: *${totals.totalSets}*`,
    `MRP Subtotal: ${formatINR(totals.regularSubtotal)}`
  );

  if (totals.bulkAndOfferSavings > 0) {
    lines.push(`Offer / Bulk Savings: -${formatINR(totals.bulkAndOfferSavings)}`);
  }
  if (totals.spinnerDiscount > 0 && params.appliedReward) {
    lines.push(
      `Lucky Spin Reward (${params.appliedReward.prize.label} · ${params.appliedReward.couponCode}): -${formatINR(totals.spinnerDiscount)}`
    );
  }

  lines.push(`*Final Payable Amount: ${formatINR(totals.finalAmount)}*`);

  if (totals.eligibleForSpinner) {
    lines.push("", "✨ Bulk Order (25+ sets eligible!)");
  }
  if (params.customerNote?.trim()) {
    lines.push("", `Note: ${params.customerNote.trim()}`);
  }

  lines.push("", "Please confirm availability & delivery details. Thank you!");
  return lines.join("\n");
}

export function buildOrderConfirmationWhatsAppMessage(params: {
  orderCode: string;
  customerName: string;
  phone: string;
  finalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  addressSummary: string;
}): string {
  return [
    `Hello *SR Tiny Crafts*!`,
    `I placed an order on your website.`,
    "",
    `Order ID: *${params.orderCode}*`,
    `Name: ${params.customerName}`,
    `Phone: ${params.phone}`,
    `Amount: *${formatINR(params.finalAmount)}*`,
    `Payment: ${params.paymentMethod.toUpperCase()} (${params.paymentStatus.toUpperCase()})`,
    `Delivery Address: ${params.addressSummary}`,
    "",
    "Please share the dispatch update. Thank you!",
  ].join("\n");
}
