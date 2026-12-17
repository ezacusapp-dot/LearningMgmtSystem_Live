import { z } from "zod";
import { isValidCheque } from "@/lib/subscription-pricing";

const isoDate = z
  .string()
  .min(1, "Date is required")
  .refine((v) => !isNaN(new Date(v).getTime()), "Invalid date");

export const createSchoolSubscriptionSchema = z
  .object({
    startDate: isoDate,
    endDate: isoDate,
    remark: z.string().trim().max(500, "Remark is too long").optional().default(""),
    grades: z
      .array(
        z.object({
          grade: z.string().trim().min(1, "Select a grade"),
          quantity: z
            .number({ message: "Enter students" })
            .int("Students must be a whole number")
            .positive("Enter students"),
        })
      )
      .min(1, "Add at least one grade"),
    paymentMode: z.enum(["online", "offline"], { message: "Select a payment mode" }),
    chequeNumber: z.string().trim().optional(),
    paymentStatus: z.enum(["PENDING", "COMPLETED"]).optional().default("PENDING"),
  })
  .superRefine((d, ctx) => {
    if (new Date(d.endDate) < new Date(d.startDate)) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date must be after start date",
      });
    }
    const names = d.grades.map((g) => g.grade);
    if (new Set(names).size !== names.length) {
      ctx.addIssue({
        code: "custom",
        path: ["grades"],
        message: "Each grade can only be added once",
      });
    }
    if (d.paymentMode === "offline" && !isValidCheque(d.chequeNumber ?? "")) {
      ctx.addIssue({
        code: "custom",
        path: ["chequeNumber"],
        message: "A valid 6-digit cheque number is required for offline payment",
      });
    }
  });

export const updatePaymentStatusSchema = z.object({
  status: z.enum(["PENDING", "COMPLETED"], { message: "Invalid status" }),
});

export type CreateSchoolSubscriptionDTO = z.infer<typeof createSchoolSubscriptionSchema>;
// The edit form sends the same fields as create
export type UpdateSchoolSubscriptionDTO = CreateSchoolSubscriptionDTO;

export const validateCreateSchoolSubscription = (data: unknown) =>
  createSchoolSubscriptionSchema.parse(data);

export const validateUpdateSchoolSubscription = (data: unknown) =>
  createSchoolSubscriptionSchema.parse(data);

export const validateUpdatePaymentStatus = (data: unknown) =>
  updatePaymentStatusSchema.parse(data);