// students.service.ts
import bcrypt from "bcrypt";
import {
  createStudentRepo,
  findStudentByUsernameRepo,
  findStudentByIdRepo,
  getStudentRepo,
  countStudentRepo,
  updateStudentRepo,
  deleteStudentRepo,
  findSchoolByIdRepo,
  findCourseByIdRepo,
} from "./students.repository";
import { assertCanAddStudents } from "@/lib/school-access";

const SALT_ROUNDS = 10;

// Strip the password and flatten the single enrollment into courseId / course
const excludePassword = (student: any) => {
  if (!student) return student;
  const { password, enrollments, ...rest } = student;
  const c = enrollments?.[0]?.course;
  return { ...rest, courseId: c?.id ?? "", course: c?.title ?? "" };
};

// Every student must point to an existing, active school
const assertSchoolValid = async (schoolId?: string) => {
  if (!schoolId) throw new Error("School is required");
  const school = await findSchoolByIdRepo(schoolId);
  if (!school) throw new Error("Selected school does not exist");
  if (!school.active) throw new Error("Selected school is inactive");
};

// Every student must point to an existing, published course
const assertCourseValid = async (courseId?: string) => {
  if (!courseId) throw new Error("Course is required");
  const course = await findCourseByIdRepo(courseId);
  if (!course) throw new Error("Selected course does not exist");
  if (course.status !== "Published") throw new Error("Selected course is inactive");
};

/* ═══ CREATE ═══ */
// export const createStudentService = async (data: any) => {

//   const existingUsername = await findStudentByUsernameRepo(data.username);
//   if (existingUsername) {
//     throw new Error("Username already exists. Please choose another.");
//   }

//   await assertSchoolValid(data.schoolId);
//   await assertCourseValid(data.courseId);

//   const hashedPassword = await bcrypt.hash(data.password, SALT_ROUNDS);

//   const created = await createStudentRepo({
//     ...data,
//     password: hashedPassword,
//     role: "STUDENT",
//   });

//   return excludePassword(created);
// };

/* ═══ CREATE ═══ */
export const createStudentService = async (data: any) => {
  const existingUsername = await findStudentByUsernameRepo(data.username);
  if (existingUsername) {
    throw new Error("Username already exists. Please choose another.");
  }

  await assertSchoolValid(data.schoolId);
  await assertCourseValid(data.courseId);
  await assertCanAddStudents(data.schoolId); // ← NEW: plan limit

  const hashedPassword = await bcrypt.hash(data.password, SALT_ROUNDS);

  const created = await createStudentRepo({
    ...data,
    password: hashedPassword,
    role: "STUDENT",
  });

  return excludePassword(created);
};
/* ═══ GET LIST ═══ */
export const getStudentService = async (query: any) => {
  const { page, limit, search, standard, courseId, schoolId } = query;

  const skip = (page - 1) * limit;
  const where: any = {};

  if (search) {
    where.OR = [
      { firstName: { contains: search, mode: "insensitive" } },
      { lastName: { contains: search, mode: "insensitive" } },
      { username: { contains: search, mode: "insensitive" } },
      { studentEmail: { contains: search, mode: "insensitive" } },
      { parentMobile: { contains: search } },
    ];
  }

  if (standard) where.standard = standard;
  if (courseId) where.enrollments = { some: { courseId } };
  if (schoolId) where.schoolId = schoolId;

  const total = await countStudentRepo(where);
  const rows = await getStudentRepo(where, skip, limit);

  return {
    data: rows.map(excludePassword),
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

/* ═══ UPDATE ═══
   callerSchoolId: the caller's schoolId to enforce ownership (school-admin
   route), or null to bypass the check (super-admin route). */
export const updateStudentService = async (
  id: string,
  data: any,
  callerSchoolId: string | null
) => {
  const numId = parseInt(id);
  const existing: any = await findStudentByIdRepo(numId);
  if (!existing) throw new Error("Student not found");

  if (callerSchoolId !== null && existing.schoolId !== callerSchoolId) {
    throw new Error("Student not found");
  }

  if (data.username && data.username !== existing.username) {
    const taken = await findStudentByUsernameRepo(data.username);
    if (taken) throw new Error("Username already exists. Please choose another.");
  }

  const updateData: any = { ...data };

  if (updateData.password) {
    updateData.password = await bcrypt.hash(updateData.password, SALT_ROUNDS);
  } else {
    delete updateData.password; // blank = keep current
  }

  // Only re-check the course when it actually changes
  const currentCourseId = existing.enrollments?.[0]?.course?.id;
  if (updateData.courseId && updateData.courseId !== currentCourseId) {
    await assertCourseValid(updateData.courseId);
  }

  if (callerSchoolId !== null) {
    // School-admin: schoolId can never be reassigned through this route
    delete updateData.schoolId;
  } else if (updateData.schoolId && updateData.schoolId !== existing.schoolId) {
    // Super-admin: may reassign, but only to a real, active school
    await assertSchoolValid(updateData.schoolId);
     await assertCanAddStudents(updateData.schoolId); 
  }

  const updated = await updateStudentRepo(numId, updateData, existing.schoolId);
  return excludePassword(updated);
};

/* ═══ DELETE ═══ */
export const deleteStudentService = async (id: string, callerSchoolId: string | null) => {
  const numId = parseInt(id);
  const existing = await findStudentByIdRepo(numId);
  if (!existing) throw new Error("Student not found");

  if (callerSchoolId !== null && existing.schoolId !== callerSchoolId) {
    throw new Error("Student not found");
  }

  await deleteStudentRepo(numId, existing.schoolId);
};

/* ═══ GET BY ID ═══ */
export const getStudentByIdService = async (id: string) => {
  const student = await findStudentByIdRepo(parseInt(id));
  if (!student) throw new Error("Student not found");
  return excludePassword(student);
};

/* ═══ LOGIN ═══ */
export const loginStudentService = async (username: string, password: string) => {
  const student = await findStudentByUsernameRepo(username);
  if (!student) throw new Error("Invalid username or password");

  const ok = await bcrypt.compare(password, student.password);
  if (!ok) throw new Error("Invalid username or password");

  return excludePassword(student);
};