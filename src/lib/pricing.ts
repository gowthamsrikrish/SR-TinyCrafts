import type { AppliedSpinReward, CartItem, Product } from "./types.ts";

export interface LinePricing {
  regularUnitPrice: number;
  effectiveUnitPrice: number;
  isOfferApplied: boolean;
  isBulkApplied: boolean;
  lineRegularTotal: number;
  lineTotal: number;
  lineSavings: number;
  discountPercent: number;
}

export interface CartTotals {
  totalSets: number;
  regularSubtotal: number;
  effectiveSubtotal: number;
  bulkAndOfferSavings: number;
  spinnerDiscount: number;
  finalAmount: number;
  eligibleForSpinner: boolean;
  setsNeededForSpinner: number;
}

export function getProductUnitPricing(product: Product, quantity: number): LinePricing {
  const regular = Number(product.regular_price) || 0;
  const offer =
    product.offer_price !== null && product.offer_price !== undefined
      ? Number(product.offer_price)
      : regular;
  const bulkThreshold = Number(product.bulk_threshold) || 25;
  const hasBulk =
    product.bulk_order_price !== null &&
    product.bulk_order_price !== undefined &&
    Number(product.bulk_order_price) < offer;
  const isBulkApplied = hasBulk && quantity >= bulkThreshold;
  const effective = isBulkApplied ? Number(product.bulk_order_price) : offer;
  const isOfferApplied = !isBulkApplied && offer < regular;

  const lineRegularTotal = roundMoney(regular * quantity);
  const lineTotal = roundMoney(effective * quantity);
  const lineSavings = Math.max(0, roundMoney(lineRegularTotal - lineTotal));
  const discountPercent =
    regular > 0 && effective < regular
      ? Math.round(((regular - effective) / regular) * 100)
      : 0;

  return {
    regularUnitPrice: regular,
    effectiveUnitPrice: effective,
    isOfferApplied,
    isBulkApplied,
    lineRegularTotal,
    lineTotal,
    lineSavings,
    discountPercent,
  };
}

export function calculateCartTotals(
  items: CartItem[],
  appliedReward: AppliedSpinReward | null,
  minSpinnerSets = 25
): CartTotals {
  let totalSets = 0;
  let regularSubtotal = 0;
  let effectiveSubtotal = 0;
  let cheapestUnitPrice = Infinity;

  for (const item of items) {
    const qty = Math.max(0, Math.floor(item.quantity));
    if (qty === 0) continue;
    const pricing = getProductUnitPricing(item.product, qty);
    totalSets += qty;
    regularSubtotal += pricing.lineRegularTotal;
    effectiveSubtotal += pricing.lineTotal;
    cheapestUnitPrice = Math.min(cheapestUnitPrice, pricing.effectiveUnitPrice);
  }

  regularSubtotal = roundMoney(regularSubtotal);
  effectiveSubtotal = roundMoney(effectiveSubtotal);
  const bulkAndOfferSavings = Math.max(
    0,
    roundMoney(regularSubtotal - effectiveSubtotal)
  );

  const eligibleForSpinner = totalSets >= minSpinnerSets;
  let spinnerDiscount = 0;

  if (eligibleForSpinner && appliedReward) {
    if (appliedReward.prize.type === "percent") {
      spinnerDiscount = roundMoney(
        (effectiveSubtotal * Number(appliedReward.prize.value)) / 100
      );
    } else if (
      appliedReward.prize.type === "free_set" &&
      Number.isFinite(cheapestUnitPrice)
    ) {
      spinnerDiscount = roundMoney(cheapestUnitPrice);
    }
  }

  const finalAmount = Math.max(
    0,
    roundMoney(effectiveSubtotal - spinnerDiscount)
  );

  return {
    totalSets,
    regularSubtotal,
    effectiveSubtotal,
    bulkAndOfferSavings,
    spinnerDiscount,
    finalAmount,
    eligibleForSpinner,
    setsNeededForSpinner: Math.max(0, minSpinnerSets - totalSets),
  };
}

export function formatINR(amount: number): string {
  const num = Number(amount) || 0;
  return `₹${num.toLocaleString("en-IN", {
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  })}`;
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
