// modules/students/students.repository.ts
// DATABASE ONLY. This file must contain Prisma queries, not controller code.
import { prisma } from "@/lib/prisma";

// Every read includes the school (id + name) and the student's single
// (latest) course enrollment.
const withSchool = {
  school: { select: { id: true, name: true } },
  enrollments: {
    orderBy: { enrolledAt: "desc" as const },
    take: 1,
    select: { course: { select: { id: true, title: true } } },
  },
};

/* ═══ SCHOOL LOOKUP ═══ */
export const findSchoolByIdRepo = async (id: string) =>
  prisma.school.findUnique({
    where: { id },
    select: { id: true, name: true, active: true },
  });

/* ═══ COURSE LOOKUP ═══ */
export const findCourseByIdRepo = async (id: string) =>
  prisma.courses.findUnique({
    where: { id },
    select: { id: true, title: true, status: true },
  });

/* ═══ CREATE (student + enrollment + school counter, atomic) ═══ */
export const createStudentRepo = async (data: any) => {
  const { courseId, ...studentData } = data;

  return prisma.$transaction(async (tx) => {
    const student = await tx.student.create({
      data: {
        ...studentData,
        enrollments: { create: { courseId } },
      },
      include: withSchool,
    });

    await tx.school.update({
      where: { id: studentData.schoolId },
      data: { students: { increment: 1 } },
    });

    return student;
  });
};

/* ═══ FINDERS ═══ */
export const findStudentByIdRepo = async (id: number) =>
  prisma.student.findUnique({ where: { id }, include: withSchool });

export const findStudentByUsernameRepo = async (username: string) =>
  prisma.student.findUnique({ where: { username } });

export const findStudentByMobileRepo = async (studentMobile: string) =>
  prisma.student.findFirst({ where: { studentMobile } });

export const findStudentByEmailRepo = async (studentEmail: string) =>
  prisma.student.findFirst({ where: { studentEmail } });

/* ═══ LIST + COUNT ═══ */
export const getStudentRepo = async (where: any, skip: number, limit: number) =>
  prisma.student.findMany({
    where,
    skip,
    take: limit,
    orderBy: { createdAt: "desc" },
    include: withSchool,
  });

export const countStudentRepo = async (where: any) => prisma.student.count({ where });

/* ═══ UPDATE (keeps ONE course + moves school counters if school changed) ═══ */
export const updateStudentRepo = async (
  id: number,
  data: any,
  oldSchoolId?: string | null
) => {
  const { courseId, ...studentData } = data;

  return prisma.$transaction(async (tx) => {
    await tx.student.update({ where: { id }, data: studentData });

    if (courseId) {
      // one course per student: drop any other enrollment, keep/create this one
      await tx.studentCourseEnrollment.deleteMany({
        where: { studentId: id, courseId: { not: courseId } },
      });
      await tx.studentCourseEnrollment.upsert({
        where: { studentId_courseId: { studentId: id, courseId } },
        update: { isActive: true },
        create: { studentId: id, courseId },
      });
    }

    if (studentData.schoolId && studentData.schoolId !== oldSchoolId) {
      if (oldSchoolId) {
        await tx.school.update({
          where: { id: oldSchoolId },
          data: { students: { decrement: 1 } },
        });
      }
      await tx.school.update({
        where: { id: studentData.schoolId },
        data: { students: { increment: 1 } },
      });
    }

    return tx.student.findUniqueOrThrow({ where: { id }, include: withSchool });
  });
};

/* ═══ DELETE ═══ */
export const deleteStudentRepo = async (id: number, schoolId?: string | null) =>
  prisma.$transaction(async (tx) => {
    await tx.student.delete({ where: { id } });

    if (schoolId) {
      await tx.school.update({
        where: { id: schoolId },
        data: { students: { decrement: 1 } },
      });
    }
  });