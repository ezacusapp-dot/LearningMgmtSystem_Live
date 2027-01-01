import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { CoursePricingInput, PricingListQuery } from "./course-pricing.types";

const include = { course: { select: { title: true } } } satisfies Prisma.CoursePricingInclude;

const toData = (d: CoursePricingInput) => ({
  ...d,
  startDate: d.startDate ? new Date(d.startDate) : null,
  endDate: d.endDate ? new Date(d.endDate) : null,
});

export const coursePricingRepository = {
  async findMany({ page, limit, search }: PricingListQuery) {
    const where: Prisma.CoursePricingWhereInput = search
      ? { course: { title: { contains: search, mode: "insensitive" } } }
      : {};
    return prisma.$transaction([
      prisma.coursePricing.findMany({
        where,
        include,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.coursePricing.count({ where }),
    ]);
  },
  findById: (id: string) => prisma.coursePricing.findUnique({ where: { id }, include }),
  create: (d: CoursePricingInput) =>
    prisma.coursePricing.create({ data: toData(d), include }),
  update: (id: string, d: CoursePricingInput) =>
    prisma.coursePricing.update({ where: { id }, data: toData(d), include }),
  delete: (id: string) => prisma.coursePricing.delete({ where: { id } }),
};
