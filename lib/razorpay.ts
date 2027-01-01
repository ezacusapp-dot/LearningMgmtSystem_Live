// lib/razorpay.ts  (server only)
import { prisma } from "@/lib/prisma";

export async function razorpay(path: string, body?: object) {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
    cache: "no-store",
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error?.description || "Razorpay request failed");
  return json;
}

export async function activate(studentId: number, courseIds: string[]) {
  await prisma.$transaction([
    prisma.student.update({ where: { id: studentId }, data: { status: "Active" } }),
    ...courseIds.map((courseId) =>
      prisma.studentCourseEnrollment.upsert({
        where: { studentId_courseId: { studentId, courseId } },
        update: { isActive: true },
       create: { studentId, courseId, isActive: true },
      })
    ),
  ]);
}