"use client";
import StudentFormModal, { StudentFormModalProps } from "./StudentFormModal";

export default function AddModal(props: Omit<StudentFormModalProps, "mode">) {
  return <StudentFormModal mode="add" {...props} />;
}