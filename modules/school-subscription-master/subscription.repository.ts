import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export const createSubscriptionPlanRepo = (
  data: Prisma.SubscriptionPlanCreateInput
) => prisma.subscriptionPlan.create({ data });

export const findSubscriptionPlanByNameRepo = (name: string) =>
  prisma.subscriptionPlan.findFirst({
    where: { name: { equals: name, mode: "insensitive" } },
  });

export const findSubscriptionPlanByIdRepo = (id: string) =>
  prisma.subscriptionPlan.findUnique({ where: { id } });

/**
 * Finds an ACTIVE plan whose [min, max] range intersects [min, max].
 * Two ranges overlap when: existing.min <= new.max AND existing.max >= new.min
 */
export const findOverlappingPlanRepo = (
  min: number,
  max: number,
  excludeId?: string
) =>
  prisma.subscriptionPlan.findFirst({
    where: {
      isActive: true,
      minStudents: { lte: max },
      maxStudents: { gte: min },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });

export const getSubscriptionPlanRepo = (
  where: Prisma.SubscriptionPlanWhereInput,
  skip: number,
  limit: number
) =>
  prisma.subscriptionPlan.findMany({
    where,
    skip,
    take: limit,
    orderBy: [{ minStudents: "asc" }, { createdAt: "desc" }],
  });

export const countSubscriptionPlanRepo = (
  where: Prisma.SubscriptionPlanWhereInput
) => prisma.subscriptionPlan.count({ where });

export const updateSubscriptionPlanRepo = (
  id: string,
  data: Prisma.SubscriptionPlanUpdateInput
) => prisma.subscriptionPlan.update({ where: { id }, data });

export const deleteSubscriptionPlanRepo = (id: string) =>
  prisma.subscriptionPlan.delete({ where: { id } });