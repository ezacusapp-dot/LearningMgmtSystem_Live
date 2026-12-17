// app/api/school-subscription-master/route.ts
import {
  createSubscriptionPlanController,
  getSubscriptionPlanController,
} from "modules/school-subscription-master/subscription.controller";

export const GET = (req: Request) => getSubscriptionPlanController(req);
export const POST = (req: Request) => createSubscriptionPlanController(req);