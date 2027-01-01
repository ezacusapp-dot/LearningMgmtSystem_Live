import { NextRequest } from "next/server";
import { coursePricingController as c } from "../../../../modules/course-pricing/course-pricing.controller";

type Ctx = { params: Promise<{ id: string }> };

// TODO: protect with your SUPER_ADMIN session check.
export const GET = async (_: NextRequest, { params }: Ctx) => c.get((await params).id);
export const PUT = async (req: NextRequest, { params }: Ctx) => c.update(req, (await params).id);
export const DELETE = async (_: NextRequest, { params }: Ctx) => c.remove((await params).id);
