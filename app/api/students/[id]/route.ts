
import { NextRequest } from "next/server";
import {
  updateStudentController,
  deleteStudentController,
} from "@/modules/students/students.controller";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return updateStudentController(req, id);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return deleteStudentController(req, id);
}