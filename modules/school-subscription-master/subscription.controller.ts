import { NextResponse } from "next/server";
import { ZodError } from "zod";
import {
  createSubscriptionPlanService,
  getSubscriptionPlanService,
  getSubscriptionPlanByIdService,
  updateSubscriptionPlanService,
  deleteSubscriptionPlanService,
} from "./subscription.service";
import {
  validateCreateSubscriptionPlan,
  validateUpdateSubscriptionPlan,
} from "./subscription.validation";
import { AppError } from "./subscription.type";

const handleError = (err: unknown) => {
  if (err instanceof ZodError) {
    return NextResponse.json(
      { success: false, message: err.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  if (err instanceof AppError) {
    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.status }
    );
  }
  console.error("[school-subscription-master]", err);
  return NextResponse.json(
    { success: false, message: "Internal server error" },
    { status: 500 }
  );
};

// CREATE
export const createSubscriptionPlanController = async (req: Request) => {
  try {
    const data = validateCreateSubscriptionPlan(await req.json());
    const result = await createSubscriptionPlanService(data);
    return NextResponse.json(
      { success: true, data: result, message: "Plan Added Successfully" },
      { status: 201 }
    );
  } catch (err) {
    return handleError(err);
  }
};

// LIST
export const getSubscriptionPlanController = async (req: Request) => {
  try {
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 10));
    const search = (searchParams.get("search") || "").trim();

    const result = await getSubscriptionPlanService({ page, limit, search });
    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    return handleError(err);
  }
};

// GET ONE
export const getSubscriptionPlanByIdController = async (id: string) => {
  try {
    const result = await getSubscriptionPlanByIdService(id);
    return NextResponse.json({ success: true, data: result });
  } catch (err) {
    return handleError(err);
  }
};

// UPDATE
export const updateSubscriptionPlanController = async (
  req: Request,
  id: string
) => {
  try {
    const data = validateUpdateSubscriptionPlan(await req.json());
    const result = await updateSubscriptionPlanService(id, data);
    return NextResponse.json({
      success: true,
      data: result,
      message: "Plan Updated Successfully",
    });
  } catch (err) {
    return handleError(err);
  }
};

// DELETE
export const deleteSubscriptionPlanController = async (id: string) => {
  try {
    await deleteSubscriptionPlanService(id);
    return NextResponse.json({
      success: true,
      message: "Plan Deleted Successfully",
    });
  } catch (err) {
    return handleError(err);
  }
};