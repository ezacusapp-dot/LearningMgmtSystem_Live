// app/api/schools/[id]/subscription/route.ts
import {
  createSchoolSubscriptionController,
  listSchoolSubscriptionsController,
} from "modules/school-subscription/school-subscription.controller";

type Ctx = { params: Promise<{ id: string }> };

export const GET = async (_req: Request, { params }: Ctx) => {
  const { id } = await params;
  return listSchoolSubscriptionsController(id);
};

export const POST = async (req: Request, { params }: Ctx) => {
  const { id } = await params;
  return createSchoolSubscriptionController(req, id);
};