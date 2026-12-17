import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { AppError } from "modules/school-subscription-master/subscription.type";
import { calcPricing, findPlanForStudents } from "@/lib/subscription-pricing";
import type {
  CreateSchoolSubscriptionDTO,
  UpdateSchoolSubscriptionDTO,
} from "./school-subscription.validation";

// CREATE: the price is ALWAYS recalculated here; the browser's numbers are ignored.
export const createSchoolSubscriptionService = async (
  schoolId: string,
  input: CreateSchoolSubscriptionDTO
) => {
  const totalStudents = input.grades.reduce((s, g) => s + g.quantity, 0);

  const plans = await prisma.subscriptionPlan.findMany({ where: { isActive: true } });
  const plan = findPlanForStudents(plans, totalStudents);
  if (!plan) {
    throw new AppError(`No active plan covers ${totalStudents} students`, 400);
  }

  const p = calcPricing(plan, totalStudents);
  const isOffline = input.paymentMode === "offline";
  const isPaid = input.paymentStatus === "COMPLETED";

  try {
    return await prisma.schoolSubscription.create({
      data: {
        schoolId,
        startDate: new Date(input.startDate),
        endDate: new Date(input.endDate),
        remark: input.remark || null,
        grades: input.grades,
        totalStudents,

        planId: plan.id,
        planName: plan.name,
        unitPrice: p.unitPrice,
        subtotal: p.subtotal,
        discountType: plan.discountType,
        discountValue: plan.discountValue,
        discountAmount: p.discountAmount,
        finalAmount: p.finalAmount,

        paymentMode: input.paymentMode,
        chequeNumber: isOffline ? input.chequeNumber!.trim() : null,
        paymentStatus: input.paymentStatus, // PENDING or COMPLETED, chosen in the form
        paidAt: isPaid ? new Date() : null,
      },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2003") {
      throw new AppError("School not found", 404);
    }
    throw e;
  }
};

// LIST: all subscriptions of one school (newest first)
export const listSchoolSubscriptionsService = (schoolId: string) =>
  prisma.schoolSubscription.findMany({
    where: { schoolId },
    orderBy: { createdAt: "desc" },
  });

// GET ONE
export const getSchoolSubscriptionService = async (schoolId: string, subId: string) => {
  const sub = await prisma.schoolSubscription.findFirst({
    where: { id: subId, schoolId },
  });
  if (!sub) throw new AppError("Subscription not found", 404);
  return sub;
};

// UPDATE: the whole form (dates, remark, grades, payment mode, cheque, status).
// Price is re-calculated ONLY when the total student count changes; otherwise the
// old price snapshot is kept so editing a plan later never changes old subscriptions.
export const updateSchoolSubscriptionService = async (
  schoolId: string,
  subId: string,
  input: UpdateSchoolSubscriptionDTO
) => {
  const existing = await prisma.schoolSubscription.findFirst({
    where: { id: subId, schoolId },
  });
  if (!existing) throw new AppError("Subscription not found", 404);

  const totalStudents = input.grades.reduce((s, g) => s + g.quantity, 0);

  let priceData: Prisma.SchoolSubscriptionUpdateInput = {};
  if (totalStudents !== existing.totalStudents) {
    const plans = await prisma.subscriptionPlan.findMany({ where: { isActive: true } });
    const plan = findPlanForStudents(plans, totalStudents);
    if (!plan) {
      throw new AppError(`No active plan covers ${totalStudents} students`, 400);
    }
    const p = calcPricing(plan, totalStudents);
    priceData = {
      planId: plan.id,
      planName: plan.name,
      unitPrice: p.unitPrice,
      subtotal: p.subtotal,
      discountType: plan.discountType,
      discountValue: plan.discountValue,
      discountAmount: p.discountAmount,
      finalAmount: p.finalAmount,
    };
  }

  const isOffline = input.paymentMode === "offline";
  const isPaid = input.paymentStatus === "COMPLETED";
  // Keep the original paid date if it was already paid; clear it when moved back to pending
  const paidAt = isPaid ? existing.paidAt ?? new Date() : null;

  return prisma.schoolSubscription.update({
    where: { id: subId },
    data: {
      startDate: new Date(input.startDate),
      endDate: new Date(input.endDate),
      remark: input.remark || null,
      grades: input.grades,
      totalStudents,
      ...priceData,
      paymentMode: input.paymentMode,
      chequeNumber: isOffline ? input.chequeNumber!.trim() : null,
      paymentStatus: input.paymentStatus,
      paidAt,
    },
  });
};

// PAYMENT STATUS: Pending <-> Completed
export const updatePaymentStatusService = async (
  schoolId: string,
  subId: string,
  status: "PENDING" | "COMPLETED"
) => {
  const existing = await prisma.schoolSubscription.findFirst({
    where: { id: subId, schoolId },
  });
  if (!existing) throw new AppError("Subscription not found", 404);

  return prisma.schoolSubscription.update({
    where: { id: subId },
    data: {
      paymentStatus: status,
      paidAt: status === "COMPLETED" ? new Date() : null,
    },
  });
};