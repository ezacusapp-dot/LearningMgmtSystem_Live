// app/api/enroll/verify/route.ts
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { razorpay, activate } from "@/lib/razorpay";

const fail = (message: string, status: number) =>
  NextResponse.json({ success: false, message }, { status });

export async function POST(req: NextRequest) {
  try {
    const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } =
      await req.json();

    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");
    const a = Buffer.from(expected);
    const b = Buffer.from(String(signature));
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return fail("Payment verification failed", 400);

    const order = await razorpay(`/orders/${encodeURIComponent(orderId)}`);
    if (order.status !== "paid") return fail("Payment is not captured yet. Try again in a moment.", 409);

    const { studentId, ...courses } = order.notes;
    await activate(Number(studentId), Object.values(courses) as string[]);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[enroll/verify]", err);
    return fail("Couldn't confirm your payment. Retry, and you won't be charged again.", 500);
  }
}