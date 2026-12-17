// lib/school-access.ts
import { prisma } from "@/lib/prisma";
import { AppError } from "modules/school-subscription-master/subscription.type";

export type SchoolAccess = {
  hasActivePeriod: boolean;
  canPlay: boolean;
  studentLimit: number;
};

export type DerivedSubscription = "active" | "trial" | "expired";

// "Running" = from the start date until the end of the end date
const runningWhere = () => {
  const now = new Date();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  return { startDate: { lte: now }, endDate: { gte: startOfToday } };
};

export const getSchoolAccess = async (schoolId: string): Promise<SchoolAccess> => {
  const subs = await prisma.schoolSubscription.findMany({
    where: { schoolId, ...runningWhere() },
    select: { paymentStatus: true, totalStudents: true },
  });
  return {
    hasActivePeriod: subs.length > 0,
    canPlay: subs.some((s) => s.paymentStatus === "COMPLETED"),
    studentLimit: subs.reduce((sum, s) => sum + s.totalStudents, 0),
  };
};

// active = paid and running, trial = running but pending, expired = nothing running
export const getSubscriptionStatusMap = async (
  schoolIds: string[]
): Promise<Map<string, DerivedSubscription>> => {
  const map = new Map<string, DerivedSubscription>();
  schoolIds.forEach((id) => map.set(id, "expired"));
  if (schoolIds.length === 0) return map;

  const subs = await prisma.schoolSubscription.findMany({
    where: { schoolId: { in: schoolIds }, ...runningWhere() },
    select: { schoolId: true, paymentStatus: true },
  });

  for (const s of subs) {
    if (s.paymentStatus === "COMPLETED") map.set(s.schoolId, "active");
    else if (map.get(s.schoolId) !== "active") map.set(s.schoolId, "trial");
  }
  return map;
};

// The running subscription of each school (newest one if none is running).
// Used by the schools list for the Payment column and the pay button.
export const getLatestSubscriptionMap = async (schoolIds: string[]) => {
  const map = new Map<string, any>();
  if (schoolIds.length === 0) return map;

  const subs = await prisma.schoolSubscription.findMany({
    where: { schoolId: { in: schoolIds } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      schoolId: true,
      startDate: true,
      endDate: true,
      planName: true,
      totalStudents: true,
      finalAmount: true,
      paymentMode: true,
      paymentStatus: true,
      chequeNumber: true,
    },
  });

  const now = Date.now();
  const startOfToday = new Date().setHours(0, 0, 0, 0);
  const isRunning = (s: any) =>
    new Date(s.startDate).getTime() <= now && new Date(s.endDate).getTime() >= startOfToday;

  for (const s of subs) {
    const cur = map.get(s.schoolId);
    if (!cur) map.set(s.schoolId, s);
    else if (!isRunning(cur) && isRunning(s)) map.set(s.schoolId, s);
  }
  return map;
};

// Prisma filters for the schools list (?subscription=active|trial|expired)
export const subscriptionWhere = (status: string) => {
  const running = runningWhere();
  if (status === "active")
    return { subscriptions: { some: { ...running, paymentStatus: "COMPLETED" as const } } };
  if (status === "trial")
    return {
      AND: [
        { subscriptions: { some: { ...running, paymentStatus: "PENDING" as const } } },
        { subscriptions: { none: { ...running, paymentStatus: "COMPLETED" as const } } },
      ],
    };
  if (status === "expired") return { subscriptions: { none: running } };
  return {};
};

// Student create / bulk import. `adding` = how many students are being added.
export const assertCanAddStudents = async (schoolId: string, adding = 1) => {
  const access = await getSchoolAccess(schoolId);
  if (!access.hasActivePeriod) {
    throw new AppError("No active subscription. Add a subscription first.", 403);
  }
  const current = await prisma.student.count({ where: { schoolId } });
  if (current + adding > access.studentLimit) {
    throw new AppError(
      `Student limit reached (${current}/${access.studentLimit}). Upgrade the subscription to add more.`,
      403
    );
  }
};

// Every endpoint that serves lesson files, quizzes or exams
export const assertCanPlay = async (studentId: number) => {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: { schoolId: true },
  });
  if (!student?.schoolId) return;
  const access = await getSchoolAccess(student.schoolId);
  if (!access.hasActivePeriod) throw new AppError("Subscription not active", 403);
  if (!access.canPlay) throw new AppError("Payment pending. Course is locked.", 403);
};