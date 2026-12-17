// app/api/schools/[id]/subscription/[subId]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getAdminFromToken } from "@/lib/auth-admin";
import {
  getSchoolSubscriptionController,
  updateSchoolSubscriptionController,
  updatePaymentStatusController,
} from "modules/school-subscription/school-subscription.controller";

type Ctx = { params: Promise<{ id: string; subId: string }> };

// Returns a 403 response if the caller is not a super admin, otherwise null.
const requireSuperAdmin = async (req: NextRequest) => {
  let admin: any = null;
  try {
    admin = await getAdminFromToken(req);
  } catch {
    /* treated as unauthorized below */
  }
  if (!admin || admin.schoolId !== null) {
    return NextResponse.json(
      { success: false, message: "Only a super admin can do this" },
      { status: 403 }
    );
  }
  return null;
};

// GET one subscription (used to prefill the edit form)
export const GET = async (req: NextRequest, { params }: Ctx) => {
  const denied = await requireSuperAdmin(req);
  if (denied) return denied;
  const { id, subId } = await params;
  return getSchoolSubscriptionController(id, subId);
};

// PUT: update the whole subscription
export const PUT = async (req: NextRequest, { params }: Ctx) => {
  const denied = await requireSuperAdmin(req);
  if (denied) return denied;
  const { id, subId } = await params;
  return updateSchoolSubscriptionController(req, id, subId);
};

// PATCH: payment status only (quick toggle)
export const PATCH = async (req: NextRequest, { params }: Ctx) => {
  const denied = await requireSuperAdmin(req);
  if (denied) return denied;
  const { id, subId } = await params;
  return updatePaymentStatusController(req, id, subId);
};