import { Prisma } from "@prisma/client";
import {
  createSubscriptionPlanRepo,
  findSubscriptionPlanByNameRepo,
  findSubscriptionPlanByIdRepo,
  findOverlappingPlanRepo,
  getSubscriptionPlanRepo,
  countSubscriptionPlanRepo,
  updateSubscriptionPlanRepo,
  deleteSubscriptionPlanRepo,
} from "./subscription.repository";
import {
  AppError,
  CreateSubscriptionPlanDTO,
  SubscriptionPlanQuery,
  UpdateSubscriptionPlanDTO,
} from "./subscription.type";
import { assertPlanRules } from "./subscription.validation";

const normalise = <T extends CreateSubscriptionPlanDTO>(d: T): T =>
  d.discountType === "NONE" ? { ...d, discountValue: 0 } : d;

const assertNoOverlap = async (
  d: CreateSubscriptionPlanDTO,
  excludeId?: string
) => {
  if (!d.isActive) return; // inactive plans may overlap
  const clash = await findOverlappingPlanRepo(
    d.minStudents,
    d.maxStudents,
    excludeId
  );
  if (clash) {
    throw new AppError(
      `Student range overlaps with an existing plan "${clash.name}" (${clash.minStudents}–${clash.maxStudents})`,
      409
    );
  }
};

// CREATE
export const createSubscriptionPlanService = async (
  input: CreateSubscriptionPlanDTO
) => {
  const data = normalise(input);
  assertPlanRules(data);

  if (await findSubscriptionPlanByNameRepo(data.name)) {
    throw new AppError("Plan name already exists", 409);
  }
  await assertNoOverlap(data);

  return createSubscriptionPlanRepo(data);
};

// LIST
export const getSubscriptionPlanService = async (
  query: SubscriptionPlanQuery
) => {
  const { page, limit, search } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.SubscriptionPlanWhereInput = search
    ? { name: { contains: search, mode: "insensitive" } }
    : {};

  const [total, data] = await Promise.all([
    countSubscriptionPlanRepo(where),
    getSubscriptionPlanRepo(where, skip, limit),
  ]);

  // Flat shape — matches what the frontend page reads (json.total etc.)
  return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
};

// GET ONE
export const getSubscriptionPlanByIdService = async (id: string) => {
  const plan = await findSubscriptionPlanByIdRepo(id);
  if (!plan) throw new AppError("Plan not found", 404);
  return plan;
};

// UPDATE
export const updateSubscriptionPlanService = async (
  id: string,
  input: UpdateSubscriptionPlanDTO
) => {
  const existing = await findSubscriptionPlanByIdRepo(id);
  if (!existing) throw new AppError("Plan not found", 404);

  // Merge so cross-field rules are checked against the final state
  const merged = normalise({
    name: input.name ?? existing.name,
    minStudents: input.minStudents ?? existing.minStudents,
    maxStudents: input.maxStudents ?? existing.maxStudents,
    price: input.price ?? existing.price,
    discountType: input.discountType ?? existing.discountType,
    discountValue: input.discountValue ?? existing.discountValue,
    isActive: input.isActive ?? existing.isActive,
  } as CreateSubscriptionPlanDTO);

  assertPlanRules(merged);

  if (merged.name.toLowerCase() !== existing.name.toLowerCase()) {
    if (await findSubscriptionPlanByNameRepo(merged.name)) {
      throw new AppError("Plan name already exists", 409);
    }
  }
  await assertNoOverlap(merged, id);

  return updateSubscriptionPlanRepo(id, merged);
};

// DELETE
export const deleteSubscriptionPlanService = async (id: string) => {
  const existing = await findSubscriptionPlanByIdRepo(id);
  if (!existing) throw new AppError("Plan not found", 404);
  return deleteSubscriptionPlanRepo(id);
};