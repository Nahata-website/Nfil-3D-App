// Bank and payment offers shown at checkout.
//
// Add only offers that are live on your PayU account (PayU Offer Engine) or
// agreed with the bank: PayU applies and validates the discount at payment,
// and the amount here is only what the shopper sees before paying.
// While this list is empty, the Bank offers section is hidden.
export type PayMethod = "upi" | "card" | "cod";

export type BankOffer = {
  id: string;
  bank: string;               // "HDFC Bank"
  title: string;              // "10% off on HDFC credit cards"
  method: "card" | "upi";     // payment method the offer needs
  percent?: number;           // e.g. 10 for 10% off
  flat?: number;              // e.g. 100 for ₹100 off
  maxDiscount?: number;       // cap for percentage offers
  minOrder: number;           // minimum order value (₹, incl. GST)
  terms?: string;             // short condition line
  sample?: boolean;           // shows a "Sample" tag (preview only)
};

export const BANK_OFFERS: BankOffer[] = [];

/** Discount in ₹ for this offer on an order of `amount`, or 0 if it doesn't apply. */
export function offerDiscount(o: BankOffer, pay: PayMethod, amount: number): number {
  if (pay !== o.method || amount < o.minOrder) return 0;
  let d = o.flat ?? 0;
  if (o.percent) d = (amount * o.percent) / 100;
  if (o.maxDiscount != null) d = Math.min(d, o.maxDiscount);
  return Math.max(0, Math.min(d, amount));
}

export function offerSummary(o: BankOffer, inr: (n: number) => string): string {
  const what = o.percent ? `${o.percent}% off` : `${inr(o.flat ?? 0)} off`;
  const cap = o.percent && o.maxDiscount != null ? ` up to ${inr(o.maxDiscount)}` : "";
  return `${what}${cap} · min order ${inr(o.minOrder)}`;
}
