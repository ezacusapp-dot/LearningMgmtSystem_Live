// app/api/enroll/route.ts  (public: no login needed)
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { z, ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { calculatePrice } from "@/lib/course-pricing";
import { razorpay, activate } from "@/lib/razorpay";
import { createStudentSchema } from "@/modules/students/students.validation";

const enrollSchema = createStudentSchema
  .pick({
    firstName: true, lastName: true, studentEmail: true, studentMobile: true,
    parentMobile: true, username: true, password: true, standard: true,
  })
  .extend({ courseIds: z.array(z.string().min(1)).min(1).max(10) });

const fail = (message: string, status: number) =>
  NextResponse.json({ success: false, message }, { status });

export async function POST(req: NextRequest) {
  try {
    const { courseIds, password, ...data } = enrollSchema.parse(await req.json());
    const ids = [...new Set(courseIds)];

    const courses = await prisma.courses.findMany({
      where: { id: { in: ids }, status: "Published", pricing: { is: { isActive: true } } },
      include: { pricing: true },
    });
    if (courses.length !== ids.length) return fail("A selected course is no longer available", 400);

    // The amount is always calculated here, never taken from the browser
    const day = (d: Date | null) => d?.toISOString().slice(0, 10) ?? "";
    const total = courses.reduce((sum, { pricing: p }) => sum + calculatePrice({
      price: Number(p!.price),
      discountType: p!.discountType,
      discountValue: Number(p!.discountValue),
      startDate: day(p!.startDate),
      endDate: day(p!.endDate),
      isActive: p!.isActive,
    }).finalPrice, 0);
    const amount = Math.round(total * 100); // paise

    // An unpaid registration can be retried with the same User ID and password
    let student = await prisma.student.findUnique({ where: { username: data.username } });
    if (student) {
      const same = student.status === "Inactive" && (await bcrypt.compare(password, student.password));
      if (!same) return fail("This User ID is taken. Generate another one.", 409);
    } else {
      student = await prisma.student.create({
        data: {
          ...data,
          password: await bcrypt.hash(password, 10),
          schoolYear: String(new Date().getFullYear()),
          status: "Inactive",
        },
      });
    }

    if (amount === 0) {
      await activate(student.id, ids);
      return NextResponse.json({ success: true, free: true });
    }

    const order = await razorpay("/orders", {
      amount,
      currency: "INR",
      receipt: `stu_${student.id}_${Date.now()}`,
      notes: {
        studentId: String(student.id),
        ...Object.fromEntries(ids.map((id, i) => [`course${i}`, id])),
      },
    });

    return NextResponse.json({
      success: true,
      orderId: order.id,
      amount,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    if (err instanceof ZodError) return fail(err.issues[0].message, 400);
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002")
      return fail("This User ID is taken. Generate another one.", 409);
    console.error("[enroll]", err);
    return fail("Something went wrong", 500);
  }
}