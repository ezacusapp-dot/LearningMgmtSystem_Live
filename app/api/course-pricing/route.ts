import { NextRequest } from "next/server";
import { coursePricingController as c } from "../../../modules/course-pricing/course-pricing.controller";


export const GET = (req: NextRequest) => c.list(req);
export const POST = (req: NextRequest) => c.create(req);
