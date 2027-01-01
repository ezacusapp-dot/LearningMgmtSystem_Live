import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { coursePricingService as service, ServiceError } from "./course-pricing.service";
import { coursePricingSchema, pricingListSchema } from "./course-pricing.validation";

async function respond(run: () => Promise<object>, status = 200) {
  try {
    return NextResponse.json({ success: true, ...(await run()) }, { status });
  } catch (e) {
    const fail = (message: string, code: number) =>
      NextResponse.json({ success: false, message }, { status: code });
    if (e instanceof ZodError) return fail(e.issues[0].message, 400);
    if (e instanceof SyntaxError) return fail("Invalid request body", 400);
    if (e instanceof ServiceError) return fail(e.message, e.status);
    console.error(e);
    return fail("Something went wrong", 500);
  }
}

export const coursePricingController = {
  list: (req: NextRequest) =>
    respond(async () =>
      service.list(pricingListSchema.parse(Object.fromEntries(req.nextUrl.searchParams)))
    ),
  get: (id: string) => respond(async () => ({ data: await service.get(id) })),
  create: (req: NextRequest) =>
    respond(async () => ({ data: await service.create(coursePricingSchema.parse(await req.json())) }), 201),
  update: (req: NextRequest, id: string) =>
    respond(async () => ({ data: await service.update(id, coursePricingSchema.parse(await req.json())) })),
  remove: (id: string) =>
    respond(async () => {
      await service.remove(id);
      return {};
    }),
};
