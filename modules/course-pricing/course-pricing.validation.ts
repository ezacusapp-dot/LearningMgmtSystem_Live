import { z } from "zod";

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date")
  .nullable()
  .default(null);

export const coursePricingSchema = z
  .object({
    courseId: z.string().min(1, "Select a course"),
    price: z.number().min(0, "Price cannot be negative").max(99999999),
    discountType: z.enum(["NONE", "PERCENT", "FLAT"]),
    discountValue: z.number().min(0, "Discount cannot be negative").default(0),
    startDate: date,
    endDate: date,
    isActive: z.boolean().default(true),
  })
  .superRefine((v, ctx) => {
    const fail = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    if (v.discountType === "PERCENT" && v.discountValue > 100)
      fail("discountValue", "Percentage cannot exceed 100");
    if (v.discountType === "FLAT" && v.discountValue > v.price)
      fail("discountValue", "Discount cannot exceed the price");
    if (v.startDate && v.endDate && v.endDate < v.startDate)
      fail("endDate", "End date must be on or after start date");
  })
  .transform((v) =>
    v.discountType === "NONE"
      ? { ...v, discountValue: 0, startDate: null, endDate: null }
      : v
  );

export const pricingListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().default(""),
});
