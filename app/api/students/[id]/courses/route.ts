
// // app/api/students/[id]/courses/route.ts
// // CHANGE: the student now sees ONLY the courses assigned to them
// // (an active StudentCourseEnrollment row), not every course of their grade.
// import { prisma } from "@/lib/prisma";
// import { NextRequest, NextResponse } from "next/server";
// import { verifyToken } from "@/lib/paseto";
// import { checkAndIssueCertificate } from "modules/certificate-issuance/certificateIssuance.service";

// // Verifies the token and returns the authenticated student's id.
// async function getStudentIdFromToken(req: NextRequest): Promise<number | null> {
//   let token = req.headers.get("authorization")?.replace("Bearer ", "");

//   if (!token) {
//     token = req.cookies.get("token")?.value;
//   }

//   if (!token) return null;

//   try {
//     const payload = await verifyToken(token);
//     if (!payload || payload.id === undefined || payload.id === null) return null;

//     const studentId =
//       typeof payload.id === "number" ? payload.id : parseInt(String(payload.id), 10);

//     return isNaN(studentId) ? null : studentId;
//   } catch (error) {
//     console.error("Token verification failed:", error);
//     return null;
//   }
// }

// export async function GET(
//   req: NextRequest,
//   { params }: { params: Promise<{ id: string }> }
// ) {
//   try {
//     const { id } = await params;

//     if (!id) {
//       return NextResponse.json(
//         { status: false, message: "Student ID is required" },
//         { status: 400 }
//       );
//     }

//     const studentIdNumber = parseInt(id, 10);
//     if (isNaN(studentIdNumber)) {
//       return NextResponse.json(
//         { status: false, message: "Invalid student ID" },
//         { status: 400 }
//       );
//     }

//     // The student may only ask about themselves
//     const authStudentId = await getStudentIdFromToken(req);
//     if (!authStudentId || authStudentId !== studentIdNumber) {
//       return NextResponse.json(
//         { status: false, message: "Unauthorized" },
//         { status: 401 }
//       );
//     }

//     // ── Find student ──────────────────────────────────────────────────────────
//     const student = await prisma.student.findUnique({
//       where: { id: studentIdNumber },
//       select: {
//         standard: true,
//         status: true,
//         firstName: true,
//         lastName: true,
//       },
//     });

//     if (!student) {
//       return NextResponse.json(
//         { status: false, message: "Student not found" },
//         { status: 404 }
//       );
//     }

//     if (student.status !== "Active") {
//       return NextResponse.json(
//         { status: false, message: "Student account is not active" },
//         { status: 403 }
//       );
//     }

//     // ── Query params ──────────────────────────────────────────────────────────
//     const { searchParams } = new URL(req.url);
//     const page           = Math.max(1, parseInt(searchParams.get("page")  || "1", 10));
//     const limit          = Math.max(1, parseInt(searchParams.get("limit") || "9", 10));
//     const search         = searchParams.get("search")?.trim() || "";
//     const progressFilter = searchParams.get("status") || "all";
//     const skip           = (page - 1) * limit;

//     // ── Build where clause ────────────────────────────────────────────────────
//     // Only published courses that are ASSIGNED to this student.
//     const AND: any[] = [
//       { status: "Published" },
//       {
//         enrollments: {
//           some: {
//             studentId: studentIdNumber,
//             isActive: true,
//           },
//         },
//       },
//     ];

//     if (search) {
//       AND.push({
//         OR: [
//           { title:       { contains: search, mode: "insensitive" } },
//           { description: { contains: search, mode: "insensitive" } },
//         ],
//       });
//     }

//     // ── Fetch courses with module/lesson data for progress calculation ────────
//     const [courses, total] = await Promise.all([
//       prisma.courses.findMany({
//         where: { AND },
//         skip,
//         take: limit,
//         orderBy: { createdAt: "desc" },
//         include: {
//           courseCategory: { select: { id: true, name: true } },
//           courseLevel:    { select: { id: true, name: true } },
//           durationType:   { select: { value: true, unit: true } },
//           modules: {
//             where: { isActive: true },
//             include: {
//               lessons: {
//                 where: { isActive: true },
//                 select: { id: true, title: true },
//               },
//               quiz: { select: { id: true } },
//             },
//           },
//         },
//       }),
//       prisma.courses.count({ where: { AND } }),
//     ]);

//     // ── Completed lessons for this student ────────────────────────────────────
//     const completedLessons = await prisma.studentLessonProgress.findMany({
//       where: {
//         studentId: studentIdNumber,
//         isCompleted: true,
//       },
//       select: { lessonId: true },
//     });

//     const completedLessonIds = new Set(completedLessons.map((l) => l.lessonId));

//     // ── This student's enrollments (every listed course has one) ──────────────
//     const enrollments = await prisma.studentCourseEnrollment.findMany({
//       where: {
//         studentId: studentIdNumber,
//         isActive: true,
//       },
//       select: {
//         id: true,
//         courseId: true,
//         startDate: true,
//         endDate: true,
//         enrolledAt: true,
//       },
//     });

//     const enrollmentMap = new Map(enrollments.map((e) => [e.courseId, e]));

//     // ── Certificates already issued to this student ───────────────────────────
//     const certificates = await prisma.certificate.findMany({
//       where: {
//         studentId: studentIdNumber,
//         status: "Issued",
//       },
//       select: { courseId: true, id: true, certificateNumber: true, pdfUrl: true },
//     });

//     const certificateMap = new Map(certificates.map((c) => [c.courseId, c]));

//     // ── Calculate progress for each course ────────────────────────────────────
//     const formattedCourses = await Promise.all(
//       courses.map(async (course) => {
//         const totalLessons = course.modules.reduce(
//           (sum, m) => sum + m.lessons.length,
//           0
//         );

//         let completedCount = 0;
//         for (const module of course.modules) {
//           for (const lesson of module.lessons) {
//             if (completedLessonIds.has(lesson.id)) completedCount++;
//           }
//         }

//         const progress =
//           totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

//         const enrollment = enrollmentMap.get(course.id);

//         // Course status (enrollment always exists now, so no auto-enrolling)
//         let courseStatus: "Not Started" | "In Progress" | "Completed" = "Not Started";
//         if (enrollment?.endDate) {
//           courseStatus = "Completed";
//         } else if (enrollment?.startDate || completedCount > 0) {
//           courseStatus = "In Progress";
//         }

//         // Auto-complete when every lesson is done
//         let certificate = certificateMap.get(course.id) ?? null;

//         if (progress === 100 && courseStatus !== "Completed") {
//           courseStatus = "Completed";
//           if (enrollment && !enrollment.endDate) {
//             await prisma.studentCourseEnrollment
//               .update({
//                 where: { id: enrollment.id },
//                 data: { endDate: new Date() },
//               })
//               .catch(console.error);
//           }

//           // checkAndIssueCertificate is idempotent, so calling it again is safe
//           if (!certificate) {
//             try {
//               const issued = await checkAndIssueCertificate(studentIdNumber, course.id);
//               if (issued) {
//                 certificate = {
//                   courseId: course.id,
//                   id: issued.id,
//                   certificateNumber: issued.certificateNumber,
//                   pdfUrl: issued.pdfUrl,
//                 };
//               }
//             } catch (err) {
//               console.error(`Certificate issuance failed for course ${course.id}:`, err);
//             }
//           }
//         }

//         const duration = course.durationType
//           ? `${course.durationType.value} ${course.durationType.unit}`
//           : "Self-paced";

//         return {
//           id: course.id,
//           title: course.title,
//           description: course.description ?? "",
//           thumbnail: course.thumbnailUrl ?? null,
//           totalLessons,
//           completedLessons: completedCount,
//           progress,
//           status: courseStatus,
//           category: course.courseCategory
//             ? { id: course.courseCategory.id, name: course.courseCategory.name }
//             : null,
//           level: course.courseLevel
//             ? { id: course.courseLevel.id, name: course.courseLevel.name }
//             : null,
//           duration,
//           certificate: certificate
//             ? {
//                 id: certificate.id,
//                 certificateNumber: certificate.certificateNumber,
//                 downloadUrl: `/api/student/certificates/${certificate.id}/download`,
//               }
//             : null,
//         };
//       })
//     );

//     // Progress filter on the formatted list
//     let filtered = formattedCourses;
//     if (progressFilter !== "all") {
//       filtered = formattedCourses.filter((c) => {
//         if (progressFilter === "in-progress") return c.status === "In Progress";
//         if (progressFilter === "completed")   return c.status === "Completed";
//         if (progressFilter === "not-started") return c.status === "Not Started";
//         return true;
//       });
//     }

//     return NextResponse.json({
//       status: true,
//       data: filtered,
//       pagination: {
//         page,
//         limit,
//         total,
//         totalPages: Math.ceil(total / limit),
//       },
//       student: {
//         id: studentIdNumber,
//         name: `${student.firstName} ${student.lastName}`,
//         gradeId: student.standard,
//       },
//     });
//   } catch (err: any) {
//     console.error("Courses API Error:", err);
//     return NextResponse.json(
//       { status: false, message: err.message || "Internal server error" },
//       { status: 500 }
//     );
//   }
// }

// app/api/students/[id]/courses/route.ts
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/paseto";
import { checkAndIssueCertificate } from "modules/certificate-issuance/certificateIssuance.service";
import { getSchoolAccess } from "@/lib/school-access"; // ← NEW

async function getStudentIdFromToken(req: NextRequest): Promise<number | null> {
  let token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) token = req.cookies.get("token")?.value;
  if (!token) return null;

  try {
    const payload = await verifyToken(token);
    if (!payload || payload.id === undefined || payload.id === null) return null;
    const studentId =
      typeof payload.id === "number" ? payload.id : parseInt(String(payload.id), 10);
    return isNaN(studentId) ? null : studentId;
  } catch (error) {
    console.error("Token verification failed:", error);
    return null;
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json({ status: false, message: "Student ID is required" }, { status: 400 });
    }

    const studentIdNumber = parseInt(id, 10);
    if (isNaN(studentIdNumber)) {
      return NextResponse.json({ status: false, message: "Invalid student ID" }, { status: 400 });
    }

    const authStudentId = await getStudentIdFromToken(req);
    if (!authStudentId || authStudentId !== studentIdNumber) {
      return NextResponse.json({ status: false, message: "Unauthorized" }, { status: 401 });
    }

    const student = await prisma.student.findUnique({
      where: { id: studentIdNumber },
      select: {
        standard: true,
        status: true,
        firstName: true,
        lastName: true,
        schoolId: true, // ← NEW
      },
    });

    if (!student) {
      return NextResponse.json({ status: false, message: "Student not found" }, { status: 404 });
    }

    if (student.status !== "Active") {
      return NextResponse.json(
        { status: false, message: "Student account is not active" },
        { status: 403 }
      );
    }

    // ── Query params ──────────────────────────────────────────────────────────
    const { searchParams } = new URL(req.url);
    const page           = Math.max(1, parseInt(searchParams.get("page")  || "1", 10));
    const limit          = Math.max(1, parseInt(searchParams.get("limit") || "9", 10));
    const search         = searchParams.get("search")?.trim() || "";
    const progressFilter = searchParams.get("status") || "all";
    const skip           = (page - 1) * limit;

    const studentInfo = {
      id: studentIdNumber,
      name: `${student.firstName} ${student.lastName}`,
      gradeId: student.standard,
    };

    // ── NEW: school subscription gate ─────────────────────────────────────────
    // No running subscription  -> courses hidden
    // Running + PENDING        -> courses visible but locked (no play)
    // Running + COMPLETED      -> courses visible and playable
    let locked = false;
    if (student.schoolId) {
      const access = await getSchoolAccess(student.schoolId);

      if (!access.hasActivePeriod) {
        return NextResponse.json({
          status: true,
          data: [],
          pagination: { page, limit, total: 0, totalPages: 0 },
          student: studentInfo,
          subscription: {
            active: false,
            locked: true,
            message: "Your school's subscription is not active.",
          },
        });
      }
      locked = !access.canPlay;
    }

    // ── Build where clause ────────────────────────────────────────────────────
    const AND: any[] = [
      { status: "Published" },
      { enrollments: { some: { studentId: studentIdNumber, isActive: true } } },
    ];

    if (search) {
      AND.push({
        OR: [
          { title:       { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
        ],
      });
    }

    const [courses, total] = await Promise.all([
      prisma.courses.findMany({
        where: { AND },
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          courseCategory: { select: { id: true, name: true } },
          courseLevel:    { select: { id: true, name: true } },
          durationType:   { select: { value: true, unit: true } },
          modules: {
            where: { isActive: true },
            include: {
              lessons: { where: { isActive: true }, select: { id: true, title: true } },
              quiz: { select: { id: true } },
            },
          },
        },
      }),
      prisma.courses.count({ where: { AND } }),
    ]);

    const completedLessons = await prisma.studentLessonProgress.findMany({
      where: { studentId: studentIdNumber, isCompleted: true },
      select: { lessonId: true },
    });
    const completedLessonIds = new Set(completedLessons.map((l) => l.lessonId));

    const enrollments = await prisma.studentCourseEnrollment.findMany({
      where: { studentId: studentIdNumber, isActive: true },
      select: { id: true, courseId: true, startDate: true, endDate: true, enrolledAt: true },
    });
    const enrollmentMap = new Map(enrollments.map((e) => [e.courseId, e]));

    const certificates = await prisma.certificate.findMany({
      where: { studentId: studentIdNumber, status: "Issued" },
      select: { courseId: true, id: true, certificateNumber: true, pdfUrl: true },
    });
    const certificateMap = new Map(certificates.map((c) => [c.courseId, c]));

    const formattedCourses = await Promise.all(
      courses.map(async (course) => {
        const totalLessons = course.modules.reduce((sum, m) => sum + m.lessons.length, 0);

        let completedCount = 0;
        for (const module of course.modules) {
          for (const lesson of module.lessons) {
            if (completedLessonIds.has(lesson.id)) completedCount++;
          }
        }

        const progress = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;
        const enrollment = enrollmentMap.get(course.id);

        let courseStatus: "Not Started" | "In Progress" | "Completed" = "Not Started";
        if (enrollment?.endDate) courseStatus = "Completed";
        else if (enrollment?.startDate || completedCount > 0) courseStatus = "In Progress";

        let certificate = certificateMap.get(course.id) ?? null;

        if (progress === 100 && courseStatus !== "Completed") {
          courseStatus = "Completed";
          if (enrollment && !enrollment.endDate) {
            await prisma.studentCourseEnrollment
              .update({ where: { id: enrollment.id }, data: { endDate: new Date() } })
              .catch(console.error);
          }
          if (!certificate) {
            try {
              const issued = await checkAndIssueCertificate(studentIdNumber, course.id);
              if (issued) {
                certificate = {
                  courseId: course.id,
                  id: issued.id,
                  certificateNumber: issued.certificateNumber,
                  pdfUrl: issued.pdfUrl,
                };
              }
            } catch (err) {
              console.error(`Certificate issuance failed for course ${course.id}:`, err);
            }
          }
        }

        const duration = course.durationType
          ? `${course.durationType.value} ${course.durationType.unit}`
          : "Self-paced";

        return {
          id: course.id,
          title: course.title,
          description: course.description ?? "",
          thumbnail: course.thumbnailUrl ?? null,
          totalLessons,
          completedLessons: completedCount,
          progress,
          status: courseStatus,
          locked, // ← NEW: true = show "Payment pending", disable Play
          category: course.courseCategory
            ? { id: course.courseCategory.id, name: course.courseCategory.name }
            : null,
          level: course.courseLevel
            ? { id: course.courseLevel.id, name: course.courseLevel.name }
            : null,
          duration,
          certificate: certificate
            ? {
                id: certificate.id,
                certificateNumber: certificate.certificateNumber,
                downloadUrl: `/api/student/certificates/${certificate.id}/download`,
              }
            : null,
        };
      })
    );

    let filtered = formattedCourses;
    if (progressFilter !== "all") {
      filtered = formattedCourses.filter((c) => {
        if (progressFilter === "in-progress") return c.status === "In Progress";
        if (progressFilter === "completed")   return c.status === "Completed";
        if (progressFilter === "not-started") return c.status === "Not Started";
        return true;
      });
    }

    return NextResponse.json({
      status: true,
      data: filtered,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      student: studentInfo,
      subscription: {
        active: true,
        locked,
        message: locked ? "Payment pending. Courses are locked until payment is confirmed." : "",
      },
    });
  } catch (err: any) {
    console.error("Courses API Error:", err);
    return NextResponse.json(
      { status: false, message: err.message || "Internal server error" },
      { status: 500 }
    );
  }
}