import type { DiscountType } from "@/types/course-pricing.types";

interface Priceable {
  price: number | string;
  discountType: DiscountType;
  discountValue: number | string;
  startDate?: string | Date | null;
  endDate?: string | Date | null;
}

const day = (d: string | Date) => new Date(d).toISOString().slice(0, 10);

/** Single source of truth for price maths. Safe on client and server. */
export function calculatePrice(p: Priceable) {
  const price = Number(p.price);
  const value = Number(p.discountValue);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const live =
    (!p.startDate || day(p.startDate) <= today) &&
    (!p.endDate || day(p.endDate) >= today);

  let off = 0;
  if (live && p.discountType === "PERCENT") off = (price * value) / 100;
  if (live && p.discountType === "FLAT") off = value;
  const discountAmount = Math.round(Math.min(off, price) * 100) / 100;

  return { discountAmount, finalPrice: Math.round((price - discountAmount) * 100) / 100 };
}
