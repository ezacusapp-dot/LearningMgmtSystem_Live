"use client";

import React, { useEffect, useRef, useState } from "react";
import { X, Loader2, Copy, Check, RefreshCcw, AlertCircle } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
// ⚠️ Adjust this path to wherever you place studentForm.shared.ts
import {
  Option, RE, sanitize, generateUsername, generatePassword,
  passwordChecks, passwordError,
} from"app/(protected)/admin/dashboard/student/studentForm.shared"

// The login token lives in the auth store (set by login()), not necessarily in
// localStorage["token"]. Try the store first, then storage. The fake
// "school-demo-token" is never sent, so cookie-based auth still works.
export const authHeaders = (): HeadersInit => {
  if (typeof window === "undefined") return {};
  const storeToken = (useAuthStore.getState() as { token?: string }).token;
  const token =
    storeToken || localStorage.getItem("token") || sessionStorage.getItem("token");
  return token && token !== "school-demo-token" ? { Authorization: `Bearer ${token}` } : {};
};

/* ================= TYPES ================= */
export interface StudentRow {
  id: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  age: number;
  studentEmail?: string;
  studentMobile?: string;
  username?: string;
  parentMobile: string;
  parentEmail?: string;
  standard: string;
  courseId?: string;
  course?: string;
  status: string;
  schoolYear: string;
  address?: string;
  createdAt: string;
}

export type FormState = {
  firstName: string;
  middleName: string;
  lastName: string;
  age: string;
  studentEmail: string;
  studentMobile: string;
  parentMobile: string;
  parentEmail: string;
  address: string;
  standard: string;
  courseId: string; // exactly ONE course per student
  schoolYear: string;
  status: string;
  username: string;
  password: string;
};

export type FieldErrors = Partial<Record<keyof FormState | "general", string>>;

/* ================= CONSTANTS & MAPPERS ================= */
const currentYear = new Date().getFullYear();
// 4-digit years — matches the schoolYear rule in the API / DB
const YEAR_OPTIONS: Option[] = Array.from({ length: 5 }, (_, i) => {
  const y = String(currentYear - 3 + i);
  return { value: y, label: y };
});

export const getEmptyForm = (defaultGrade = ""): FormState => ({
  firstName: "",
  middleName: "",
  lastName: "",
  age: "",
  studentEmail: "",
  studentMobile: "",
  parentMobile: "",
  parentEmail: "",
  address: "",
  standard: defaultGrade,
  courseId: "",
  schoolYear: String(currentYear),
  status: "Active",
  username: "",
  password: "",
});

export const studentToForm = (s: StudentRow, defaultGrade = ""): FormState => {
  const year = (s.schoolYear || "").slice(0, 4); // legacy "2023-24" → "2023"
  return {
    firstName: s.firstName || "",
    middleName: s.middleName || "",
    lastName: s.lastName || "",
    age: s.age > 0 ? String(s.age) : "",
    studentEmail: s.studentEmail || "",
    studentMobile: s.studentMobile || "",
    parentMobile: s.parentMobile || "",
    parentEmail: s.parentEmail || "",
    address: s.address || "",
    standard: s.standard || defaultGrade,
    courseId: s.courseId || "",
    schoolYear: RE.year.test(year) ? year : String(currentYear),
    status: s.status === "Active" ? "Active" : "Inactive",
    username: s.username || "",
    password: "", // never returned by the API; blank = keep current
  };
};

/* ================= VALIDATION ================= */
const usernameError = (u: string): string => {
  if (!u) return "Enter a username.";
  if (u.length < 6) return "Use at least 6 characters.";
  if (u.length > 20) return "Use 20 characters or fewer.";
  if (!/^[a-z]/.test(u)) return "Start with a lowercase letter.";
  if (!/^[a-z0-9.]+$/.test(u)) return "Use only lowercase letters, numbers and dots.";
  if (!/[a-z0-9]$/.test(u)) return "Don't end with a dot.";
  return "";
};

// Order here = visual order in the form (used to focus the first error)
export const validate = (f: FormState, isEdit: boolean): FieldErrors => {
  const e: FieldErrors = {};

  if (!f.firstName.trim()) e.firstName = "Enter the first name.";
  else if (!RE.name.test(f.firstName.trim())) e.firstName = "Use letters only.";
  if (f.middleName.trim() && !RE.name.test(f.middleName.trim())) e.middleName = "Use letters only.";
  if (!f.lastName.trim()) e.lastName = "Enter the last name.";
  else if (!RE.name.test(f.lastName.trim())) e.lastName = "Use letters only.";

  const age = Number(f.age);
  if (!f.age.trim()) e.age = "Enter the age.";
  else if (!Number.isInteger(age) || age < 3 || age > 100) e.age = "Enter 3 to 100.";

  if (!f.studentEmail.trim()) e.studentEmail = "Enter the student's email.";
  else if (!RE.email.test(f.studentEmail.trim())) e.studentEmail = "Enter a valid email, like name@school.edu.";

  if (!f.studentMobile) e.studentMobile = "Enter the student's mobile number.";
  else if (!RE.phone.test(f.studentMobile)) e.studentMobile = "Mobile numbers have exactly 10 digits.";

  if (!f.parentMobile) e.parentMobile = "Enter the parent's mobile number.";
  else if (!RE.phone.test(f.parentMobile)) e.parentMobile = "Mobile numbers have exactly 10 digits.";

  if (f.parentEmail.trim() && !RE.email.test(f.parentEmail.trim()))
    e.parentEmail = "Enter a valid email, like parent@email.com.";

  const addr = f.address.trim();
  if (!addr) e.address = "Enter the home address.";
  else if (addr.length < 5) e.address = "That address is too short.";

  if (!f.standard) e.standard = "Choose a grade.";
  if (!f.courseId) e.courseId = "Choose a course.";
  if (!RE.year.test(f.schoolYear)) e.schoolYear = "Choose a school year.";

  const uErr = usernameError(f.username);
  if (uErr) e.username = uErr;

  if (!isEdit || f.password) {
    if (!f.password) e.password = "Enter a password.";
    else {
      const pErr = passwordError(f.password);
      if (pErr) e.password = pErr;
    }
  }

  return e;
};

// Block invalid characters while typing
const SANITIZERS: Partial<Record<keyof FormState, (v: string) => string>> = {
  firstName: sanitize.name,
  middleName: sanitize.name,
  lastName: sanitize.name,
  age: (v) => sanitize.digits(v, 3),
  studentMobile: (v) => sanitize.digits(v, 10),
  parentMobile: (v) => sanitize.digits(v, 10),
  studentEmail: sanitize.email,
  parentEmail: sanitize.email,
  username: sanitize.username,
  password: sanitize.password,
};

/* ================= DRAWER ================= */
interface DrawerProps {
  mode: "add" | "edit" | "view";
  studentId: string | null;
  initial: FormState;
  gradeOptions: Option[];
  courseOptions: Option[];
  coursesLoading: boolean;
  coursesError: string;
  onClose: () => void;
  onSaved: () => void;
}

export default function StudentDrawer({
  mode, studentId, initial, gradeOptions, courseOptions, coursesLoading, coursesError, onClose, onSaved,
}: DrawerProps) {
  const isView = mode === "view";
  const isEdit = mode === "edit";

  const [form, setForm] = useState<FormState>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [attempted, setAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const animateOut = (cb: () => void) => {
    setShown(false);
    setTimeout(cb, 180);
  };
  const requestClose = () => animateOut(onClose);

  // slide in, lock page scroll, close on Escape
  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") requestClose(); };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initials = `${form.firstName.charAt(0)}${form.lastName.charAt(0)}`.toUpperCase();
  const fullName = [form.firstName, form.middleName, form.lastName].filter((p) => p.trim()).join(" ");
  const errorCount = Object.entries(errors).filter(([k, v]) => k !== "general" && v).length;
  const pwChecks = passwordChecks(form.password);

  /* ── handlers ── */
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const name = e.target.name as keyof FormState;
    const clean = SANITIZERS[name] ? SANITIZERS[name]!(e.target.value) : e.target.value;
    setForm((p) => ({ ...p, [name]: clean }));
    setErrors((p) => (p[name] ? { ...p, [name]: "" } : p));
  };

  // check a field when the user leaves it (empty fields are reported on Save)
  const handleBlur = (
    e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const name = e.target.name as keyof FormState;
    if (!e.target.value) return;
    const err = validate(form, isEdit)[name] || "";
    setErrors((p) => ({ ...p, [name]: err }));
  };

  const generateCredentials = () => {
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setErrors((p) => ({ ...p, general: "Enter the first and last name first." }));
      return;
    }
    setForm((p) => ({
      ...p,
      username: generateUsername(`${p.firstName} ${p.lastName}`),
      password: generatePassword(), // always exactly 8 characters
    }));
    setErrors((p) => ({ ...p, general: "", username: "", password: "" }));
  };

  const copy = async (text: string, key: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 1800);
    } catch { /* clipboard unavailable */ }
  };

  const handleSubmit = async () => {
    const errs = validate(form, isEdit);
    setErrors(errs);
    setAttempted(true);
    setServerError("");

    const firstBad = (Object.keys(errs) as (keyof FieldErrors)[]).find((k) => errs[k]);
    if (firstBad) {
      const el = bodyRef.current?.querySelector<HTMLElement>(`[data-field="${firstBad}"]`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.querySelector<HTMLElement>("input,select,textarea")?.focus({ preventScroll: true });
      return;
    }

    setSubmitting(true);
    try {
      const body: Record<string, unknown> = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        age: Number(form.age),
        studentEmail: form.studentEmail.trim(),
        studentMobile: form.studentMobile,
        parentMobile: form.parentMobile,
        address: form.address.trim(),
        standard: form.standard,
        courseId: form.courseId, // one course per student
        schoolYear: form.schoolYear,
        username: form.username.trim(),
        status: isEdit ? form.status : "Active",
      };
      if (form.middleName.trim()) body.middleName = form.middleName.trim();
      if (form.parentEmail.trim()) body.parentEmail = form.parentEmail.trim();
      if (form.password) body.password = form.password; // blank on edit = keep current

      const res = await fetch(isEdit ? `/api/students/${studentId}` : "/api/students", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message ?? "The student couldn't be saved.");

      animateOut(onSaved);
    } catch (e: any) {
      setServerError(e.message || "The student couldn't be saved. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  /* ── render ── */
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="student-drawer-title">
      {/* backdrop */}
      <div
        onClick={requestClose}
        className={`absolute inset-0 bg-black/60 backdrop-blur-[2px] transition-opacity duration-200 motion-reduce:transition-none ${shown ? "opacity-100" : "opacity-0"}`}
      />

      {/* panel */}
      <aside
        className={`absolute right-0 top-0 h-full w-full max-w-[700px] bg-[#161b27] border-l border-white/10 shadow-2xl flex flex-col transition-transform duration-200 ease-out motion-reduce:transition-none ${shown ? "translate-x-0" : "translate-x-full"}`}
      >
        {/* header */}
        <header className="flex items-center gap-4 px-7 py-5 border-b border-white/[0.08]">
          <div
            aria-hidden
            className="h-11 w-11 shrink-0 rounded-full bg-[#3b6d11]/30 text-[#c0dd97] grid place-items-center text-sm font-semibold"
          >
            {initials || "+"}
          </div>
          <div className="min-w-0 flex-1">
            <h2 id="student-drawer-title" className="text-lg font-semibold text-white truncate">
              {fullName || "New student"}
            </h2>
            <p className="text-xs text-white/45">
              {isView ? "Student details" : isEdit ? "Editing student" : "Adding a student"}
            </p>
          </div>
          <button
            onClick={requestClose}
            aria-label="Close"
            className="p-2 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7fb23a]/60"
          >
            <X size={18} />
          </button>
        </header>

        {/* body */}
        <div ref={bodyRef} className="flex-1 overflow-y-auto px-7 py-7 space-y-9">
          {/* About the student */}
          <Section title="About the student">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <TextField name="firstName" label="First name" placeholder="Aisha" autoFocus={mode === "add"}
                value={form.firstName} error={errors.firstName} onChange={handleChange} onBlur={handleBlur} disabled={isView} />
              <TextField name="middleName" label="Middle name" optional placeholder="Kumar"
                value={form.middleName} error={errors.middleName} onChange={handleChange} onBlur={handleBlur} disabled={isView} />
              <TextField name="lastName" label="Last name" placeholder="Tendulkar"
                value={form.lastName} error={errors.lastName} onChange={handleChange} onBlur={handleBlur} disabled={isView} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[88px_1fr_1fr] gap-4">
              <TextField name="age" label="Age" placeholder="14" inputMode="numeric" maxLength={3}
                value={form.age} error={errors.age} onChange={handleChange} onBlur={handleBlur} disabled={isView} />
              <TextField name="studentEmail" label="Email" type="email" placeholder="aisha@school.edu"
                value={form.studentEmail} error={errors.studentEmail} onChange={handleChange} onBlur={handleBlur} disabled={isView} />
              <TextField name="studentMobile" label="Mobile" type="tel" inputMode="numeric" maxLength={10} placeholder="10 digits"
                value={form.studentMobile} error={errors.studentMobile} onChange={handleChange} onBlur={handleBlur} disabled={isView} />
            </div>
          </Section>

          {/* Parent or guardian */}
          <Section title="Parent or guardian" note="We use these to reach the family.">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextField name="parentMobile" label="Mobile" type="tel" inputMode="numeric" maxLength={10} placeholder="10 digits"
                value={form.parentMobile} error={errors.parentMobile} onChange={handleChange} onBlur={handleBlur} disabled={isView} />
              <TextField name="parentEmail" label="Email" optional type="email" placeholder="parent@email.com"
                value={form.parentEmail} error={errors.parentEmail} onChange={handleChange} onBlur={handleBlur} disabled={isView} />
            </div>
            <div data-field="address" className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between">
                <label htmlFor="address" className="text-[13px] text-white/70">Home address</label>
                <span className="text-[11px] text-white/35">{form.address.length}/200</span>
              </div>
              <textarea
                id="address" name="address" rows={3} maxLength={200}
                placeholder="House no., street, city, state, PIN"
                value={form.address} onChange={handleChange} onBlur={handleBlur} disabled={isView}
                aria-invalid={!!errors.address}
                className={`${inputCls(errors.address)} resize-none`}
              />
              <FieldError error={errors.address} />
            </div>
          </Section>

          {/* Placement */}
          <Section title="Grade and course" note="Each student is placed in one course.">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SelectField name="standard" label="Grade" options={gradeOptions} placeholder="Choose a grade"
                value={form.standard} error={errors.standard} onChange={handleChange} disabled={isView} />
              <SelectField name="courseId" label="Course" options={courseOptions}
                placeholder={coursesLoading ? "Loading courses…" : courseOptions.length ? "Choose a course" : "No courses available"}
                value={form.courseId} error={errors.courseId || coursesError} onChange={handleChange}
                disabled={isView || coursesLoading} />
              <SelectField name="schoolYear" label="School year" options={YEAR_OPTIONS}
                value={form.schoolYear} error={errors.schoolYear} onChange={handleChange} disabled={isView} />
              {(isEdit || isView) && (
                <SelectField name="status" label="Status"
                  options={[{ value: "Active", label: "Active" }, { value: "Inactive", label: "Inactive" }]}
                  value={form.status} onChange={handleChange} disabled={isView} />
              )}
            </div>
          </Section>

          {/* Login slip */}
          <section>
            <div className="rounded-xl border border-dashed border-[#7fb23a]/45 bg-[#7fb23a]/[0.05] p-5 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-[15px] font-semibold text-white">Student login</h3>
                  <p className="text-xs text-white/50 mt-0.5 max-w-[34ch]">
                    {isEdit
                      ? "Leave the password blank to keep the current one."
                      : isView
                      ? "Passwords are never shown after saving."
                      : "Share these with the student. The password can't be viewed again after saving."}
                  </p>
                </div>
                {!isView && (
                  <button
                    type="button"
                    onClick={generateCredentials}
                    className="shrink-0 inline-flex items-center gap-2 rounded-lg bg-[#3b6d11] hover:bg-[#4a8a15] px-3.5 py-2 text-sm font-medium text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7fb23a]/60"
                  >
                    <RefreshCcw size={14} />
                    {isEdit ? "Reset password" : "Generate"}
                  </button>
                )}
              </div>

              {errors.general && (
                <p className="flex items-center gap-1.5 text-xs text-amber-300">
                  <AlertCircle size={13} /> {errors.general}
                </p>
              )}

              <div className={`grid gap-4 ${isView ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"}`}>
                <div data-field="username" className="flex flex-col gap-1.5">
                  <label htmlFor="username" className="text-[13px] text-white/70">Username</label>
                  <div className="relative">
                    <input
                      id="username" name="username" type="text" maxLength={20} autoComplete="off"
                      placeholder="aisha.tendulkar123"
                      value={form.username} onChange={handleChange} onBlur={handleBlur} disabled={isView}
                      aria-invalid={!!errors.username}
                      className={`${inputCls(errors.username)} pr-10 font-mono`}
                    />
                    <CopyBtn active={copied === "username"} onClick={() => copy(form.username, "username")} label="Copy username" />
                  </div>
                  <FieldError error={errors.username} />
                </div>

                {!isView && (
                  <div data-field="password" className="flex flex-col gap-1.5">
                    <label htmlFor="password" className="text-[13px] text-white/70">
                      Password{isEdit && <span className="ml-1 text-white/35">optional</span>}
                    </label>
                    <div className="relative">
                      <input
                        id="password" name="password" type="text" maxLength={8} autoComplete="new-password"
                        placeholder={isEdit ? "Keep current" : "8 characters"}
                        value={form.password} onChange={handleChange} onBlur={handleBlur}
                        aria-invalid={!!errors.password}
                        className={`${inputCls(errors.password)} pr-10 font-mono`}
                      />
                      <CopyBtn active={copied === "password"} onClick={() => copy(form.password, "password")} label="Copy password" />
                    </div>
                    {form.password && (
                      <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                        {pwChecks.map((c) => (
                          <li key={c.key} className={`flex items-center gap-1 ${c.ok ? "text-[#a6d96a]" : "text-white/40"}`}>
                            {c.ok ? <Check size={11} /> : <span aria-hidden className="inline-block w-[11px] text-center">·</span>}
                            {c.label}
                          </li>
                        ))}
                      </ul>
                    )}
                    <FieldError error={errors.password} />
                  </div>
                )}
              </div>

              {!isView && form.username && form.password && (
                <button
                  type="button"
                  onClick={() => copy(`Username: ${form.username}\nPassword: ${form.password}`, "both")}
                  className="inline-flex items-center gap-2 text-sm text-[#c0dd97] hover:text-white transition focus-visible:outline-none focus-visible:underline"
                >
                  {copied === "both" ? <Check size={14} /> : <Copy size={14} />}
                  {copied === "both" ? "Copied" : "Copy login details"}
                </button>
              )}
            </div>
          </section>
        </div>

        {/* footer */}
        <footer className="border-t border-white/[0.08] bg-[#131824] px-7 py-4">
          {serverError && (
            <p role="alert" className="mb-3 flex items-start gap-2 rounded-lg bg-red-500/10 border border-red-500/25 px-3 py-2 text-sm text-red-200">
              <AlertCircle size={15} className="mt-0.5 shrink-0" /> {serverError}
            </p>
          )}
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs text-red-300 min-h-[1rem]" aria-live="polite">
              {attempted && errorCount > 0 ? `${errorCount} ${errorCount === 1 ? "field needs" : "fields need"} attention` : ""}
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={requestClose}
                className="rounded-lg px-4 py-2.5 text-sm text-white/70 hover:text-white hover:bg-white/10 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7fb23a]/60"
              >
                {isView ? "Close" : "Cancel"}
              </button>
              {!isView && (
                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#3b6d11] hover:bg-[#4a8a15] disabled:opacity-60 px-5 py-2.5 text-sm font-semibold text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7fb23a]/60"
                >
                  {submitting && <Loader2 size={14} className="animate-spin" />}
                  {isEdit ? "Save changes" : "Add student"}
                </button>
              )}
            </div>
          </div>
        </footer>
      </aside>
    </div>
  );
}

/* ================= SMALL PIECES ================= */
const inputCls = (error?: string) =>
  `w-full rounded-lg bg-[#1e2435] border px-3.5 py-2.5 text-sm text-white placeholder-white/25 outline-none transition focus:ring-2 disabled:opacity-60 ${
    error
      ? "border-red-400/60 focus:ring-red-400/25"
      : "border-white/10 focus:border-[#7fb23a] focus:ring-[#7fb23a]/25"
  }`;

const FieldError = ({ error }: { error?: string }) =>
  error ? (
    <p role="alert" className="flex items-center gap-1.5 text-xs text-red-300">
      <AlertCircle size={12} className="shrink-0" /> {error}
    </p>
  ) : null;

const Section = ({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) => (
  <section className="space-y-4 [&:not(:first-child)]:border-t [&:not(:first-child)]:border-white/[0.07] [&:not(:first-child)]:pt-9">
    <div>
      <h3 className="text-[15px] font-semibold text-white">{title}</h3>
      {note && <p className="text-xs text-white/45 mt-0.5">{note}</p>}
    </div>
    {children}
  </section>
);

const TextField = ({
  name, label, optional, value, error, onChange, onBlur, disabled, type = "text",
  placeholder, inputMode, maxLength, autoFocus,
}: {
  name: string; label: string; optional?: boolean; value: string; error?: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
  disabled?: boolean; type?: string; placeholder?: string; maxLength?: number; autoFocus?: boolean;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
}) => (
  <div data-field={name} className="flex flex-col gap-1.5">
    <label htmlFor={name} className="text-[13px] text-white/70">
      {label}
      {optional && <span className="ml-1 text-white/35">optional</span>}
    </label>
    <input
      id={name} name={name} type={type} value={value} placeholder={placeholder}
      onChange={onChange} onBlur={onBlur} disabled={disabled} maxLength={maxLength}
      inputMode={inputMode} autoFocus={autoFocus} aria-invalid={!!error}
      className={inputCls(error)}
    />
    <FieldError error={error} />
  </div>
);

const SelectField = ({
  name, label, options, value, error, onChange, disabled, placeholder,
}: {
  name: string; label: string; options: Option[]; value: string; error?: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  disabled?: boolean; placeholder?: string;
}) => (
  <div data-field={name} className="flex flex-col gap-1.5">
    <label htmlFor={name} className="text-[13px] text-white/70">{label}</label>
    <select
      id={name} name={name} value={value} onChange={onChange} disabled={disabled}
      aria-invalid={!!error}
      className={`${inputCls(error)} cursor-pointer`}
    >
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
    <FieldError error={error} />
  </div>
);

const CopyBtn = ({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) => (
  <button
    type="button" onClick={onClick} aria-label={label} title={label}
    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-white/35 hover:text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7fb23a]/60 rounded"
  >
    {active ? <Check size={14} className="text-[#a6d96a]" /> : <Copy size={14} />}
  </button>
);