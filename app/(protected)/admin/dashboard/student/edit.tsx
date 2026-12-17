"use client";
import StudentFormModal, { StudentFormModalProps } from "./StudentFormModal";

export default function EditModal(props: Omit<StudentFormModalProps, "mode">) {
  return <StudentFormModal mode="edit" {...props} />;
}