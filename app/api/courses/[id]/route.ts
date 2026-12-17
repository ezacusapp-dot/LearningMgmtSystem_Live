
import {
  getCourseForEditController,
  updateCourseController,
  deleteCourseController,
} from "@/modules/courses/courses.controller";

/** GET /api/courses/[id]  — full nested data for edit page */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return getCourseForEditController(id);
}

/** PUT /api/courses/[id]  — full replacement (modules + grades) */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return updateCourseController(req, id);
}

/** DELETE /api/courses/[id] */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return deleteCourseController(id);
}