export type DiscountType = "NONE" | "PERCENT" | "FLAT";

export interface SubscriptionPlan {
  id: string;
  name: string;
  minStudents: number;
  maxStudents: number;
  price: number;
  discountType: DiscountType;
  discountValue: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateSubscriptionPlanDTO {
  name: string;
  minStudents: number;
  maxStudents: number;
  price: number;
  discountType: DiscountType;
  discountValue: number;
  isActive: boolean;
}

export type UpdateSubscriptionPlanDTO = Partial<CreateSubscriptionPlanDTO>;

export interface SubscriptionPlanQuery {
  page: number;
  limit: number;
  search: string;
}

/** Error carrying an HTTP status so the controller can respond correctly. */
export class AppError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}