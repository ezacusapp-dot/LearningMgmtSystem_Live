export type DiscountType = "NONE" | "PERCENT" | "FLAT";

export interface CoursePricingInput {
  courseId: string;
  price: number;
  discountType: DiscountType;
  discountValue: number;
  startDate: string | null; // YYYY-MM-DD
  endDate: string | null;
  isActive: boolean;
}

export interface CoursePricing extends CoursePricingInput {
  id: string;
  courseTitle: string;
  discountAmount: number;
  finalPrice: number;
  createdAt: string;
}

export interface PricingListQuery {
  page: number;
  limit: number;
  search: string;
}
