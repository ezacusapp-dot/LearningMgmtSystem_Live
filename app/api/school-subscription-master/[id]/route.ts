// app/api/school-subscription-master/[id]/route.ts
import {
  getSubscriptionPlanByIdController,
  updateSubscriptionPlanController,
  deleteSubscriptionPlanController,
} from "modules/school-subscription-master/subscription.controller";

type Ctx = { params: Promise<{ id: string }> };

export const GET = async (_req: Request, { params }: Ctx) =>
  getSubscriptionPlanByIdController((await params).id);

export const PUT = async (req: Request, { params }: Ctx) =>
  updateSubscriptionPlanController(req, (await params).id);

export const DELETE = async (_req: Request, { params }: Ctx) =>
  deleteSubscriptionPlanController((await params).id);