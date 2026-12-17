export interface Student {
  id: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  age: number;

  username: string;
  password: string; // hashed

  studentEmail?: string;
  studentMobile?: string;

  parentMobile: string;
  parentEmail?: string;

  schoolId?: string;

  standard: string;
  courseId?: string; // the ONE course the student is enrolled in
  course?: string; // course title (read-only, returned by the API)

  status: string; // "Active" | "Inactive"
  schoolYear: string;
  address?: string;

  createdAt: Date;
}

export interface CreateStudentDTO {
  firstName: string;
  middleName?: string;
  lastName: string;
  age: number;

  username: string;
  password: string;

  studentEmail: string;
  studentMobile: string;

  parentMobile: string;
  parentEmail?: string;

  schoolId: string;
  standard: string;
  courseId: string; // required – exactly one course

  schoolYear: string;
  address: string;
  status?: string;
}

export interface UpdateStudentDTO {
  firstName?: string;
  middleName?: string;
  lastName?: string;
  age?: number;

  username?: string;
  password?: string;

  studentEmail?: string;
  studentMobile?: string;

  parentMobile?: string;
  parentEmail?: string;

  schoolId?: string;
  standard?: string;
  courseId?: string; // optional – replaces the current course
  status?: string;
  schoolYear?: string;
  address?: string;
}
