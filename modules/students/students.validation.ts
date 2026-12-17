import { z } from "zod";

// ── Reusable rules ───────────────────────────────────────────────────────────
const nameRule = /^[A-Za-z][A-Za-z .'-]*$/;

// exactly 10 digits
const mobileSchema = (label: string) =>
  z.string().trim().regex(/^\d{10}$/, `${label} must be exactly 10 digits`);

const emailSchema = (label: string) =>
  z.string().trim().toLowerCase().email(`Invalid ${label}`);

// ── Username: 6–20 chars, lowercase letters / digits / dot, starts with a letter ──
const usernameSchema = z
  .string()
  .trim()
  .min(6, "Username must be at least 6 characters")
  .max(20, "Username must be at most 20 characters")
  .regex(/^[a-z]/, "Username must start with a lowercase letter")
  .regex(/^[a-z0-9.]+$/, "Username: only lowercase letters, numbers, and dots allowed")
  .regex(/[a-z0-9]$/, "Username cannot end with a dot");

// ── Password: EXACTLY 8 chars, upper + lower + digit + special ──
const passwordSchema = z
  .string()
  .length(8, "Password must be exactly 8 characters")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/\d/, "Password must contain at least one number")
  .regex(/[@#$!%^&*]/, "Password must contain at least one special character (@#$!%^&*)");

const baseStudentSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, "First name is required")
    .max(30, "First name is too long")
    .regex(nameRule, "First name can contain only letters"),
  middleName: z
    .string()
    .trim()
    .regex(nameRule, "Middle name can contain only letters")
    .optional()
    .or(z.literal("")),
  lastName: z
    .string()
    .trim()
    .min(1, "Last name is required")
    .max(40, "Last name is too long")
    .regex(nameRule, "Last name can contain only letters"),

  age: z.coerce
    .number("Age must be a number")
    .int("Age must be a whole number")
    .min(3, "Age must be at least 3")
    .max(100, "Age must be at most 100"),

  studentEmail: emailSchema("student email"),
  studentMobile: mobileSchema("Student mobile number"),

  username: usernameSchema,
  password: passwordSchema,

  parentMobile: mobileSchema("Parent mobile number"),
  parentEmail: emailSchema("parent email").optional().or(z.literal("")),

  schoolId: z.string().min(1, "School is required"),
  standard: z.string().min(1, "Grade is required"),
  courseId: z.string().min(1, "Course is required"), // ONE course per student

  schoolYear: z.string().regex(/^(19|20)\d{2}$/, "School year must be a valid 4-digit year"),
  address: z
    .string()
    .trim()
    .min(5, "Address is too short")
    .max(200, "Address must be at most 200 characters"),
  status: z.enum(["Active", "Inactive"], "Status must be Active or Inactive").optional(),
});

// Create: everything above is required except middleName / parentEmail / status
export const createStudentSchema = baseStudentSchema;

// Update: every field optional (but still validated if sent)
export const updateStudentSchema = baseStudentSchema.partial();

export const validateCreateStudent = (data: any) => createStudentSchema.parse(data);
export const validateUpdateStudent = (data: any) => updateStudentSchema.parse(data);