import assert from "node:assert/strict";
import {
  calculateCartTotals,
  formatINR,
  getProductUnitPricing,
} from "../src/lib/pricing.ts";
import { buildCartWhatsAppMessage, buildWhatsAppLink } from "../src/lib/whatsapp.ts";
import type { AppliedSpinReward, Product } from "../src/lib/types.ts";

const sampleKit: Product = {
  id: "p1",
  sku: "STC-SPC-001",
  name: "Astronaut Space Theme DIY Kit",
  slug: "astronaut-space-theme-diy-kit",
  description: "Space kit",
  category_id: "cat-space",
  images: [],
  regular_price: 100,
  offer_price: 80,
  min_order_qty: 1,
  bulk_threshold: 25,
  bulk_order_price: 68,
  stock: 100,
  status: "active",
  is_featured: true,
  is_most_ordered: true,
  is_upcoming: false,
  is_customisable: true,
  includes: [],
};

// 1. Regular offer price for qty < 25
const single = getProductUnitPricing(sampleKit, 5);
assert.equal(single.effectiveUnitPrice, 80);
assert.equal(single.isBulkApplied, false);
assert.equal(single.isOfferApplied, true);
assert.equal(single.lineTotal, 400);
assert.equal(single.discountPercent, 20);

// 2. Bulk price applied for qty >= 25
const bulk = getProductUnitPricing(sampleKit, 25);
assert.equal(bulk.effectiveUnitPrice, 68);
assert.equal(bulk.isBulkApplied, true);
assert.equal(bulk.lineTotal, 1700);
assert.equal(bulk.lineSavings, 800);

// 3. Spinner 10% discount on eligible 25+ sets cart
const reward10: AppliedSpinReward = {
  couponCode: "STC-SPIN-ABC123",
  phone: "9966635247",
  prize: { id: "pct-10", label: "10% Discount", type: "percent", value: 10, weight: 15, color: "#FBCFE8" },
};
const totals10 = calculateCartTotals([{ product: sampleKit, quantity: 25 }], reward10, 25);
assert.equal(totals10.eligibleForSpinner, true);
assert.equal(totals10.spinnerDiscount, 170);
assert.equal(totals10.finalAmount, 1530);

// 4. Spinner NOT applied when qty < 25
const totalsIneligible = calculateCartTotals([{ product: sampleKit, quantity: 10 }], reward10, 25);
assert.equal(totalsIneligible.eligibleForSpinner, false);
assert.equal(totalsIneligible.spinnerDiscount, 0);
assert.equal(totalsIneligible.setsNeededForSpinner, 15);

// 5. One Free Set discount deducts cheapest unit price
const rewardFree: AppliedSpinReward = {
  couponCode: "STC-SPIN-FREE1",
  phone: "9966635247",
  prize: { id: "free-set", label: "One Free Set", type: "free_set", value: 1, weight: 20, color: "#BBF7D0" },
};
const totalsFree = calculateCartTotals([{ product: sampleKit, quantity: 25 }], rewardFree, 25);
assert.equal(totalsFree.spinnerDiscount, 68);
assert.equal(totalsFree.finalAmount, 1632);

// 6. WhatsApp message & INR formatting
assert.equal(formatINR(1700), "₹1,700");
const msg = buildCartWhatsAppMessage({
  items: [{ product: sampleKit, quantity: 25 }],
  appliedReward: reward10,
});
assert.ok(msg.includes("Astronaut Space Theme DIY Kit"));
assert.ok(msg.includes("Bulk Rate"));
assert.ok(msg.includes("STC-SPIN-ABC123"));
const link = buildWhatsAppLink("9966635247", msg);
assert.ok(link.startsWith("https://wa.me/919966635247?text="));

console.log("ALL PRICING & WHATSAPP TESTS PASSED!");
