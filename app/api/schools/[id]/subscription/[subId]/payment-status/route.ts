// app/api/schools/[id]/subscription/[subId]/payment-status/route.ts
// Admin-only: you mark a subscription Pending -> Completed here.
// TODO: wrap with your existing admin auth check before using in production.
import { updatePaymentStatusController } from "modules/school-subscription/school-subscription.controller";

type Ctx = { params: Promise<{ id: string; subId: string }> };

export const PATCH = async (req: Request, { params }: Ctx) => {
  const { id, subId } = await params;
  return updatePaymentStatusController(req, id, subId);
};