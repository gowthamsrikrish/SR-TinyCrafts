export default function PoliciesPage() {
  return (
    <div className="min-h-screen bg-[#FFFDF5] py-12">
      <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6">
        <div className="text-center">
          <h1 className="font-heading text-3xl font-bold text-[#1E1B4B] sm:text-4xl">
            Store Policies
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Transparent shipping, return, and privacy information for SR Tiny Crafts parents.
          </p>
        </div>

        <section
          id="shipping"
          className="rounded-3xl border-2 border-sky-100 bg-white p-6 shadow-xs"
        >
          <h2 className="font-heading text-xl font-bold text-[#1D4ED8]">
            Shipping & 1-Hour Local Delivery
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            In-stock DIY kits qualify for <strong>1-hour local delivery</strong> around
            Prime Titania Apartments, Mokila, Hyderabad. For customised birthday hampers
            and bulk school orders (25+ sets), please allow 2–5 days depending on order
            size. Outstation orders ship via trusted courier partners across India.
          </p>
        </section>

        <section
          id="returns"
          className="rounded-3xl border-2 border-pink-100 bg-white p-6 shadow-xs"
        >
          <h2 className="font-heading text-xl font-bold text-[#DB2777]">
            Returns & Refund Policy
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Every figurine and paint kit is inspected and bubble-wrapped before packing.
            If any item arrives damaged, please share an unboxing photo/video on WhatsApp
            (<strong>+91 99666 35247</strong>) within 24 hours of delivery for a free
            replacement or refund. Customised/name-tagged bulk orders are non-returnable
            once printed and packed.
          </p>
        </section>

        <section
          id="privacy"
          className="rounded-3xl border-2 border-emerald-100 bg-white p-6 shadow-xs"
        >
          <h2 className="font-heading text-xl font-bold text-[#0D9488]">
            Privacy Policy
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Customer name, phone number, optional email, and delivery address are collected
            strictly to fulfil your orders, verify Lucky Spin eligibility, and share order
            updates. We never sell customer data to third parties. Online payments are
            processed securely by Razorpay and verified server-side.
          </p>
        </section>

        <section
          id="terms"
          className="rounded-3xl border-2 border-violet-100 bg-white p-6 shadow-xs"
        >
          <h2 className="font-heading text-xl font-bold text-[#7C3AED]">
            Terms & Conditions
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            All DIY kits are recommended for children aged 3+ under adult supervision.
            Bulk Lucky Spin rewards apply once per eligible customer/phone number on
            orders with 25+ sets and cannot be exchanged for cash. Prices are subject to
            change without prior notice, though confirmed orders retain their checkout price.
          </p>
        </section>
      </div>
    </div>
  );
}
