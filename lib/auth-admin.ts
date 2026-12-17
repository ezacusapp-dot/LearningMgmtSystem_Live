// lib/auth-admin.ts
// Auth for admin-side APIs (e.g. /api/students used by the school's student list).
// Your existing getStudentFromToken only accepts role === "STUDENT", so a
// SCHOOL_ADMIN or SUPER_ADMIN is rejected with 401 -> "session expired".
//
// ASSUMPTION: the admin token payload has { id, role } and, for SCHOOL_ADMIN,
// the school's id in `schoolId` (or `id`, since School.role = SCHOOL_ADMIN).
// Adjust the SCHOOL_ID line below if your login puts it elsewhere.

import { NextRequest } from "next/server";
import { verifyToken } from "@/lib/paseto";

export type AdminRole = "SUPER_ADMIN" | "SCHOOL_ADMIN";

export interface AdminAuth {
  id: string;
  role: AdminRole;
  schoolId: string | null; // null for SUPER_ADMIN (sees every school)
}

const readToken = (req: NextRequest) => {
  const cookie = req.cookies.get("token")?.value;
  if (cookie) return cookie;
  const h = req.headers.get("authorization");
  return h?.toLowerCase().startsWith("bearer ") ? h.slice(7).trim() : null;
};

export async function getAdminFromToken(req: NextRequest): Promise<AdminAuth | null> {
  try {
    const token = readToken(req);
    if (!token) return null;

    const p = (await verifyToken(token)) as unknown as Record<string, any>;
    if (p.role !== "SUPER_ADMIN" && p.role !== "SCHOOL_ADMIN") return null;

    return {
      id: String(p.id),
      role: p.role,
      // SCHOOL_ID: change if your token stores it under another key
      schoolId: p.role === "SCHOOL_ADMIN" ? String(p.schoolId ?? p.id) : null,
    };
  } catch (e) {
    console.error("[auth-admin]", e);
    return null;
  }
}

/*
  USE IT in app/api/students/route.ts (GET):

    const admin = await getAdminFromToken(req);
    if (!admin) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const where: Prisma.StudentWhereInput = {
      ...(admin.schoolId ? { schoolId: admin.schoolId } : {}),   // school sees only its students
      ...(search ? { OR: [
        { firstName:   { contains: search, mode: "insensitive" } },
        { lastName:    { contains: search, mode: "insensitive" } },
        { studentEmail:{ contains: search, mode: "insensitive" } },
        { studentMobile:{ contains: search } },
      ] } : {}),
      ...(grade ? { standard: grade } : {}),
    };
*/