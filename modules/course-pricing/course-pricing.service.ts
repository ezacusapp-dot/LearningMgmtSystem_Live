import { Prisma } from "@prisma/client";
import { coursePricingRepository as repo } from "./course-pricing.repository";
import { calculatePrice } from "lib/course-pricing";
import type { CoursePricing, CoursePricingInput, PricingListQuery } from "./course-pricing.types";

export class ServiceError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

type Row = NonNullable<Awaited<ReturnType<typeof repo.findById>>>;

const toDto = ({ course, ...r }: Row): CoursePricing => ({
  id: r.id,
  courseId: r.courseId,
  courseTitle: course.title,
  price: Number(r.price),
  discountType: r.discountType,
  discountValue: Number(r.discountValue),
  startDate: r.startDate?.toISOString().slice(0, 10) ?? null,
  endDate: r.endDate?.toISOString().slice(0, 10) ?? null,
  isActive: r.isActive,
  createdAt: r.createdAt.toISOString(),
  ...calculatePrice(r),
});

async function guard<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2002") throw new ServiceError("This course already has a price. Edit it instead.", 409);
      if (e.code === "P2003") throw new ServiceError("Course not found", 404);
      if (e.code === "P2025") throw new ServiceError("Pricing not found", 404);
    }
    throw e;
  }
}

export const coursePricingService = {
  async list(q: PricingListQuery) {
    const [rows, total] = await repo.findMany(q);
    return { data: rows.map(toDto), total, page: q.page, limit: q.limit };
  },
  async get(id: string) {
    const row = await repo.findById(id);
    if (!row) throw new ServiceError("Pricing not found", 404);
    return toDto(row);
  },
  create: (d: CoursePricingInput) => guard(async () => toDto(await repo.create(d))),
  update: (id: string, d: CoursePricingInput) => guard(async () => toDto(await repo.update(id, d))),
  remove: (id: string) => guard(async () => void (await repo.delete(id))),
};
