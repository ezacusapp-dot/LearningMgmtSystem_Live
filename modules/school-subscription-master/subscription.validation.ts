import { z } from "zod";
import {
  AppError,
  CreateSubscriptionPlanDTO,
} from "./subscription.type";

const baseShape = {
  name: z.string().trim().min(1, "Plan name is required"),
  minStudents: z
    .number({ message: "Min students is required" })
    .int("Min students must be a whole number")
    .min(0, "Student range cannot be negative"),
  maxStudents: z
    .number({ message: "Max students is required" })
    .int("Max students must be a whole number")
    .min(0, "Student range cannot be negative"),
  price: z
    .number({ message: "Valid price is required" })
    .min(0, "Valid price is required"),
  discountType: z.enum(["NONE", "PERCENT", "FLAT"]).default("NONE"),
  discountValue: z.number().min(0, "Enter a valid discount value").default(0),
  isActive: z.boolean().default(true),
};

export const createSubscriptionPlanSchema = z.object(baseShape);

export const updateSubscriptionPlanSchema = z
  .object(baseShape)
  .partial()
  // partial() keeps the defaults, which would silently overwrite fields on
  // update — so strip them by re-declaring without defaults:
  .extend({
    discountType: z.enum(["NONE", "PERCENT", "FLAT"]).optional(),
    discountValue: z.number().min(0, "Enter a valid discount value").optional(),
    isActive: z.boolean().optional(),
  });

/** Cross-field rules. Run on the FINAL merged object (create or update). */
export const assertPlanRules = (p: CreateSubscriptionPlanDTO) => {
  if (p.minStudents > p.maxStudents) {
    throw new AppError("Min students cannot be greater than max students");
  }
  if (p.discountType === "NONE") return;

  if (p.discountType === "PERCENT" && p.discountValue > 100) {
    throw new AppError("Percentage discount cannot exceed 100");
  }
  if (p.discountType === "FLAT" && p.discountValue > p.price) {
    throw new AppError("Flat discount cannot exceed the price");
  }
};

export const validateCreateSubscriptionPlan = (data: unknown) =>
  createSubscriptionPlanSchema.parse(data);

export const validateUpdateSubscriptionPlan = (data: unknown) =>
  updateSubscriptionPlanSchema.parse(data);