// studentForm.shared.ts
// Single source of truth for student form types, sanitizers, generators and validation.
// Used by StudentFormModal (add + edit) and the students page.

export interface Option {
  value: string;
  label: string;
}

export interface StudentFormData {
  name: string;
  age: string;
  email: string;
  phone: string;
  gender: string;
  schoolId: string;
  school: string;
  gradeId: string;
  grade: string;
  courseId: string; // exactly ONE course per student
  schoolYear: string;
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  address: string;
  gpa: number;
  attendance: number;
  status: "active" | "inactive";
  username: string;
  password: string;
  confirmPassword: string;
}

export const GENDERS = ["Male", "Female", "Other"];
export const PASSWORD_LENGTH = 8;
export const PASSWORD_SPECIALS = "@#$!%^&*"; // must match the server-side rule

// ─── Regex rules (kept identical to students.validation.ts) ──────────────────
export const RE = {
  name: /^[A-Za-z][A-Za-z .'-]*$/,
  email: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}$/,
  phone: /^\d{10}$/,
  username: /^[a-z][a-z0-9.]*[a-z0-9]$/, // 6–20 chars, checked separately
  year: /^(19|20)\d{2}$/,
};

// ─── Input sanitizers (stop invalid characters at the keyboard) ──────────────
export const sanitize = {
  digits: (v: string, max: number) => v.replace(/\D/g, "").slice(0, max),
  name: (v: string) =>
    v.replace(/[^A-Za-z .'-]/g, "").replace(/\s{2,}/g, " ").slice(0, 60),
  email: (v: string) => v.replace(/\s/g, "").toLowerCase().slice(0, 100),
  username: (v: string) => v.toLowerCase().replace(/[^a-z0-9.]/g, "").slice(0, 20),
  password: (v: string) => v.replace(/\s/g, "").slice(0, PASSWORD_LENGTH),
};

// ─── Generators ──────────────────────────────────────────────────────────────
const randInt = (max: number) => {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] % max;
};
const pick = (s: string) => s[randInt(s.length)];

/** Always exactly 8 chars: 1 upper, 1 lower, 1 digit, 1 special + 4 random. */
export function generatePassword(): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I/O (look-alikes)
  const lower = "abcdefghijkmnpqrstuvwxyz"; // no l
  const digits = "23456789"; // no 0/1
  const all = upper + lower + digits + PASSWORD_SPECIALS;

  const chars = [pick(upper), pick(lower), pick(digits), pick(PASSWORD_SPECIALS)];
  while (chars.length < PASSWORD_LENGTH) chars.push(pick(all));

  for (let i = chars.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

/** Always 6–20 chars, starts with a letter, ends with a digit. */
export function generateUsername(fullName: string): string {
  const parts = fullName
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const first = parts[0] || "student";
  const last = parts.slice(1).join("");
  let base = last ? `${first}.${last}` : first;
  base = base.slice(0, 16);
  if (base.length < 3) base += "stu";

  const num = Math.floor(100 + Math.random() * 900);
  return `${base}${num}`;
}

// ─── Password rules ──────────────────────────────────────────────────────────
export function passwordChecks(pw: string) {
  return [
    { key: "length", label: `${PASSWORD_LENGTH} chars`, ok: pw.length === PASSWORD_LENGTH },
    { key: "upper", label: "Uppercase", ok: /[A-Z]/.test(pw) },
    { key: "lower", label: "Lowercase", ok: /[a-z]/.test(pw) },
    { key: "digit", label: "Number", ok: /\d/.test(pw) },
    { key: "special", label: `Special (${PASSWORD_SPECIALS})`, ok: /[@#$!%^&*]/.test(pw) },
  ];
}

const PW_MESSAGES: Record<string, string> = {
  length: `Password must be exactly ${PASSWORD_LENGTH} characters`,
  upper: "Add at least one uppercase letter",
  lower: "Add at least one lowercase letter",
  digit: "Add at least one number",
  special: `Add at least one special character (${PASSWORD_SPECIALS})`,
};

export function passwordError(pw: string): string {
  const failed = passwordChecks(pw).find((c) => !c.ok);
  return failed ? PW_MESSAGES[failed.key] : "";
}

// ─── Colour helpers ──────────────────────────────────────────────────────────
export const gpaColor = (g: number) => (g >= 9 ? "#34d399" : g >= 7 ? "#fbbf24" : "#f87171");
export const attColor = (a: number) => (a >= 90 ? "#34d399" : a >= 75 ? "#fbbf24" : "#f87171");

// ─── Whole-form validation ───────────────────────────────────────────────────
export function validateStudentForm(
  f: StudentFormData,
  mode: "add" | "edit"
): Record<string, string> {
  const e: Record<string, string> = {};

  // Name (first + last required – the API needs both)
  const name = f.name.trim();
  if (!name) e.name = "Student name is required";
  else if (!RE.name.test(name)) e.name = "Name can contain only letters";
  else if (name.split(/\s+/).length < 2) e.name = "Enter first and last name";

  // Age
  const age = Number(f.age);
  if (!String(f.age).trim()) e.age = "Age is required";
  else if (!Number.isInteger(age) || age < 3 || age > 100)
    e.age = "Enter a valid age between 3 and 100";

  // Student email
  if (!f.email.trim()) e.email = "Email is required";
  else if (!RE.email.test(f.email.trim())) e.email = "Enter a valid email address";

  // Student mobile
  if (!f.phone) e.phone = "Phone number is required";
  else if (!RE.phone.test(f.phone)) e.phone = "Phone must be exactly 10 digits";

  // School / grade / course
  if (!f.schoolId) e.schoolId = "Please select a school";
  if (!f.gradeId) e.gradeId = "Please select a grade";
  if (!f.courseId) e.courseId = "Please select a course";

  // School year
  if (!f.schoolYear) e.schoolYear = "School year is required";
  else if (!RE.year.test(f.schoolYear)) e.schoolYear = "Enter a valid 4-digit year (e.g. 2026)";

  // Parent
  if (f.parentName.trim() && !RE.name.test(f.parentName.trim()))
    e.parentName = "Name can contain only letters";

  if (!f.parentPhone) e.parentPhone = "Parent phone is required";
  else if (!RE.phone.test(f.parentPhone)) e.parentPhone = "Parent phone must be exactly 10 digits";

  if (f.parentEmail.trim() && !RE.email.test(f.parentEmail.trim()))
    e.parentEmail = "Enter a valid email address";

  // Address
  const addr = f.address.trim();
  if (!addr) e.address = "Address is required";
  else if (addr.length < 5) e.address = "Address is too short";
  else if (addr.length > 200) e.address = "Address must be at most 200 characters";

  // GPA / attendance
  if (f.gpa < 0 || f.gpa > 10) e.gpa = "GPA must be between 0 and 10";
  if (f.attendance < 0 || f.attendance > 100) e.attendance = "Attendance must be between 0 and 100";

  // Username
  const u = f.username.trim();
  if (!u) e.username = "Username is required";
  else if (u.length < 6) e.username = "Username must be at least 6 characters";
  else if (u.length > 20) e.username = "Username must be at most 20 characters";
  else if (!/^[a-z]/.test(u)) e.username = "Username must start with a lowercase letter";
  else if (!RE.username.test(u))
    e.username = "Only lowercase letters, numbers and dots (cannot end with a dot)";

  // Password (required on add, optional on edit)
  const pwProvided = f.password.length > 0 || f.confirmPassword.length > 0;
  if (mode === "add" || pwProvided) {
    if (!f.password) e.password = "Password is required";
    else {
      const pe = passwordError(f.password);
      if (pe) e.password = pe;
    }

    if (!f.confirmPassword) e.confirmPassword = "Please confirm password";
    else if (f.password !== f.confirmPassword) e.confirmPassword = "Passwords do not match";
  }

  return e;
}