// lib/subscription-pricing.ts
// Shared by the subscription page (display) and the API (source of truth).

export type DiscountType = "NONE" | "PERCENT" | "FLAT";

export interface PlanLite {
  id: string;
  name: string;
  minStudents: number;
  maxStudents: number;
  price: number;
  discountType: DiscountType;
  discountValue: number;
  isActive: boolean;
}

/**
 * PER_STUDENT : final = (price - discount per student) x students
 * FLAT_PLAN   : price is one fee for the whole range (students count is ignored)
 */
export const PRICE_MODE: "PER_STUDENT" | "FLAT_PLAN" = "PER_STUDENT";

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Active plan whose [min, max] range contains the student count. */
export const findPlanForStudents = <T extends PlanLite>(
  plans: T[],
  students: number
): T | null =>
  students > 0
    ? plans.find(
        (p) => p.isActive && students >= p.minStudents && students <= p.maxStudents
      ) ?? null
    : null;

export interface Pricing {
  unitPrice: number;
  unitDiscount: number;
  qty: number;
  subtotal: number;
  discountAmount: number;
  finalAmount: number;
}

export const calcPricing = (plan: PlanLite, students: number): Pricing => {
  const unitPrice = plan.price;
  const unitDiscount =
    plan.discountType === "PERCENT"
      ? (unitPrice * plan.discountValue) / 100
      : plan.discountType === "FLAT"
      ? Math.min(plan.discountValue, unitPrice)
      : 0;

  const qty = PRICE_MODE === "PER_STUDENT" ? students : 1;
  const subtotal = round2(unitPrice * qty);
  const discountAmount = round2(unitDiscount * qty);
  const finalAmount = Math.max(0, round2(subtotal - discountAmount));

  return {
    unitPrice,
    unitDiscount: round2(unitDiscount),
    qty,
    subtotal,
    discountAmount,
    finalAmount,
  };
};

export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(n);

/** Indian cheque numbers are 6 digits. Loosen this if yours differ. */
export const isValidCheque = (v: string) => /^\d{6}$/.test((v ?? "").trim());