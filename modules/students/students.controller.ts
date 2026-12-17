// students.controller.ts  (same folder as students.service.ts)
import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { getSchoolIdFromSession } from "@/lib/auth";
import { getAdminFromToken } from "@/lib/auth-admin"; // file from my earlier reply
import {
  createStudentService,
  getStudentService,
  updateStudentService,
  deleteStudentService,
} from "./students.service";
import { validateCreateStudent, validateUpdateStudent } from "./students.validation";
import { AppError } from "modules/school-subscription-master/subscription.type";

/* ───────────── errors → HTTP status ───────────── */
const fail = (err: any) => {
  if (err instanceof AppError) {
    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.status }
    );
  }

  // Database errors get a readable message instead of a bare 500
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return NextResponse.json(
        { success: false, message: "A record with this value already exists" },
        { status: 409 }
      );
    }
    if (err.code === "P2025") {
      return NextResponse.json(
        { success: false, message: "Student not found" },
        { status: 404 }
      );
    }
    if (err.code === "P2003") {
      return NextResponse.json(
        { success: false, message: "Invalid school or course selected" },
        { status: 400 }
      );
    }
  }

  const msg: string = err?.message || "Something went wrong";
  const status = /unauthorized/i.test(msg)
    ? 401
    : /not found/i.test(msg)
    ? 404
    : /already exists|required|inactive|does not exist/i.test(msg)
    ? 400
    : 500;

  // Always log the real cause so the terminal shows why a 500 happened
  if (status === 500) console.error("[students]", err);

  return NextResponse.json({ success: false, message: msg }, { status });
};

/* ───────────── who is calling? ─────────────
   schoolId = a string  -> school admin, locked to that school
   schoolId = null      -> super admin, may act on any school            */
type Caller = { schoolId: string | null };

const resolveCaller = async (req: NextRequest): Promise<Caller> => {
  // 1) the existing school-login session (unchanged behaviour)
  try {
    const schoolId = await getSchoolIdFromSession(req);
    if (schoolId) return { schoolId };
  } catch {
    /* fall through to the admin check */
  }

  // 2) SUPER_ADMIN (or a school admin token the session helper didn't read)
  const admin = await getAdminFromToken(req);
  if (admin) return { schoolId: admin.schoolId };

  throw new Error("Unauthorized: missing or invalid session");
};

// On update, a blank password means "keep the current one".
// Without this, the 8-character password rule rejects the empty field.
const cleanUpdateBody = (body: Record<string, any>) => {
  const out = { ...body };
  if (typeof out.password === "string" && out.password.trim() === "") {
    delete out.password;
  }
  return out;
};

/* ───────────── CREATE ───────────── */
export const createStudentController = async (req: NextRequest) => {
  try {
    const caller = await resolveCaller(req);

    const body = await req.json();
    // School admin: always their own school. Super admin: school comes from the form.
    const schoolId = caller.schoolId ?? body.schoolId ?? "";
    const data = validateCreateStudent({ ...body, schoolId });

    const result = await createStudentService(data);

    return NextResponse.json(
      { success: true, data: result, message: "Student Added Successfully" },
      { status: 201 }
    );
  } catch (err: any) {
    return fail(err);
  }
};

/* ───────────── GET LIST ───────────── */
export const getStudentController = async (req: NextRequest) => {
  try {
    const caller = await resolveCaller(req);
    const { searchParams } = new URL(req.url);

    const query = {
      page: Math.max(1, Number(searchParams.get("page") || 1)),
      limit: Math.min(100, Math.max(1, Number(searchParams.get("limit") || 10))),
      search: searchParams.get("search") || "",
      standard: searchParams.get("grade") || "",
      courseId: searchParams.get("courseId") || "",
      // School admin: always their own school, never from the URL.
      // Super admin: optional ?schoolId= filter; empty means all schools.
      schoolId: caller.schoolId ?? (searchParams.get("schoolId") || ""),
    };

    const result = await getStudentService(query);
    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    return fail(err);
  }
};

/* ───────────── UPDATE ───────────── */
export const updateStudentController = async (req: NextRequest, id: string) => {
  try {
    const caller = await resolveCaller(req);
    if (!id) throw new Error("Student ID is required");

    const body = cleanUpdateBody(await req.json());

    // School admin can never move a student to another school.
    // Super admin can (the service checks the new school is real and active).
    if (caller.schoolId !== null) delete body.schoolId;

    const data = validateUpdateStudent(body);
    const result = await updateStudentService(id, data, caller.schoolId);

    return NextResponse.json({
      success: true,
      data: result,
      message: "Student Updated Successfully",
    });
  } catch (err: any) {
    return fail(err);
  }
};

/* ───────────── DELETE ───────────── */
export const deleteStudentController = async (req: NextRequest, id: string) => {
  try {
    const caller = await resolveCaller(req);
    await deleteStudentService(id, caller.schoolId);

    return NextResponse.json({ success: true, message: "Student Deleted Successfully" });
  } catch (err: any) {
    return fail(err);
  }
};