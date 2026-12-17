import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "modules/school-subscription-master/subscription.type";
import {
  createSchoolSubscriptionService,
  listSchoolSubscriptionsService,
  getSchoolSubscriptionService,
  updateSchoolSubscriptionService,
  updatePaymentStatusService,
} from "./school-subscription.service";
import {
  validateCreateSchoolSubscription,
  validateUpdateSchoolSubscription,
  validateUpdatePaymentStatus,
} from "./school-subscription.validation";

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
  console.error("[school-subscription]", err);
  return NextResponse.json(
    { success: false, message: "Internal server error" },
    { status: 500 }
  );
};

// CREATE
export const createSchoolSubscriptionController = async (
  req: Request,
  schoolId: string
) => {
  try {
    const data = validateCreateSchoolSubscription(await req.json());
    const result = await createSchoolSubscriptionService(schoolId, data);
    return NextResponse.json(
      { success: true, status: true, data: result, message: "Subscription added" },
      { status: 201 }
    );
  } catch (err) {
    return handleError(err);
  }
};

// LIST
export const listSchoolSubscriptionsController = async (schoolId: string) => {
  try {
    const data = await listSchoolSubscriptionsService(schoolId);
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return handleError(err);
  }
};

// GET ONE
export const getSchoolSubscriptionController = async (
  schoolId: string,
  subId: string
) => {
  try {
    const data = await getSchoolSubscriptionService(schoolId, subId);
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return handleError(err);
  }
};

// UPDATE (whole form)
export const updateSchoolSubscriptionController = async (
  req: Request,
  schoolId: string,
  subId: string
) => {
  try {
    const data = validateUpdateSchoolSubscription(await req.json());
    const result = await updateSchoolSubscriptionService(schoolId, subId, data);
    return NextResponse.json({
      success: true,
      status: true,
      data: result,
      message: "Subscription updated",
    });
  } catch (err) {
    return handleError(err);
  }
};

// PAYMENT STATUS
export const updatePaymentStatusController = async (
  req: Request,
  schoolId: string,
  subId: string
) => {
  try {
    const { status } = validateUpdatePaymentStatus(await req.json());
    const result = await updatePaymentStatusService(schoolId, subId, status);
    return NextResponse.json({
      success: true,
      data: result,
      message: `Marked ${status.toLowerCase()}`,
    });
  } catch (err) {
    return handleError(err);
  }
};