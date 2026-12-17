"use client";
import { useState, CSSProperties, ReactNode } from "react";
import {
  Option,
  StudentFormData,
  GENDERS,
  PASSWORD_LENGTH,
  passwordChecks,
  generatePassword,
  generateUsername,
  validateStudentForm,
  sanitize,
  gpaColor,
  attColor,
} from "./studentForm.shared";

export interface StudentFormModalProps {
  mode: "add" | "edit";
  formData: StudentFormData;
  setFormData: React.Dispatch<React.SetStateAction<StudentFormData>>;
  onSave: () => void;
  onClose: () => void;
  loading: boolean;
  gradeOptions: Option[];
  schoolOptions: Option[];
  courseOptions: Option[];
}

// ─── Icons ───────────────────────────────────────────────────────────────────
const S = ({ size = 13, sw = 2, children }: { size?: number; sw?: number; children: ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw}>
    {children}
  </svg>
);
const Ic = {
  Cap: () => <S size={18} sw={1.8}><path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></S>,
  Person: () => <S><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" /></S>,
  Mail: () => <S><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></S>,
  Phone: () => <S><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.81a19.79 19.79 0 01-3.07-8.7A2 2 0 012.18 1h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.91 8.09a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" /></S>,
  Calendar: () => <S><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></S>,
  Gender: () => <S><circle cx="12" cy="8" r="5" /><path d="M12 13v8M9 18h6" /></S>,
  Building: () => <S><rect x="2" y="3" width="20" height="18" rx="2" /><path d="M8 21V9M16 21V9M3 9h18M8 3v6M16 3v6" /></S>,
  Book: () => <S><path d="M4 19.5A2.5 2.5 0 016.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" /></S>,
  Home: () => <S><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></S>,
  Star: () => <S><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></S>,
  Heart: () => <S><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" /></S>,
  Key: () => <S><circle cx="7.5" cy="15.5" r="5.5" /><path d="M21 2l-9.6 9.6M15.5 7.5L19 4M17.5 9.5L21 6" /></S>,
  Lock: () => <S><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0110 0v4" /></S>,
  Eye: () => <S><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></S>,
  EyeOff: () => <S><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94" /><path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19" /><line x1="1" y1="1" x2="23" y2="23" /></S>,
  X: () => <S size={12} sw={2.5}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></S>,
  Save: () => <S size={14}><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z" /><polyline points="17 21 17 13 7 13 7 21" /><polyline points="7 3 7 8 15 8" /></S>,
  Sparkle: () => <S><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17 5.8 21.3l2.4-7.4L2 9.4h7.6z" /></S>,
  Loader: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: "spin 0.8s linear infinite" }}>
      <path d="M21 12a9 9 0 11-6.219-8.56" />
    </svg>
  ),
};

// ─── UI primitives ───────────────────────────────────────────────────────────
const inputStyle = (err?: string, mono = false): CSSProperties => ({
  width: "100%",
  padding: "0.65rem 0.9rem",
  background: "#0f1117",
  border: `1px solid ${err ? "#7f1d1d" : "#2d3448"}`,
  borderRadius: 9,
  color: "#e2e8f0",
  fontSize: "0.875rem",
  outline: "none",
  boxSizing: "border-box",
  fontFamily: mono ? "'Fira Mono','Consolas',monospace" : "inherit",
});

const grid2: CSSProperties = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" };

function Field({
  label, icon, required, error, hint, children,
}: { label: string; icon?: ReactNode; required?: boolean; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.75rem", fontWeight: 600, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.04em" }}>
        <span style={{ color: "#639922", display: "flex" }}>{icon}</span>
        {label}
        {required && <span style={{ color: "#f87171" }}>*</span>}
        {hint && <span style={{ marginLeft: "auto", fontSize: "0.65rem", color: "#3a4460", fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>{hint}</span>}
      </label>
      {children}
      {error && <span style={{ fontSize: "0.72rem", color: "#f87171" }}>{error}</span>}
    </div>
  );
}

function Select({
  value, onChange, onBlur, options, placeholder, error,
}: {
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  options: (string | Option)[];
  placeholder?: string;
  error?: string;
}) {
  return (
    <div style={{ position: "relative" }}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        style={{ ...inputStyle(error), padding: "0.65rem 2rem 0.65rem 0.9rem", color: value ? "#e2e8f0" : "#3a4460", appearance: "none", cursor: "pointer" }}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => {
          const v = typeof o === "string" ? o : o.value;
          const l = typeof o === "string" ? o : o.label;
          return <option key={v} value={v}>{l}</option>;
        })}
      </select>
      <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", color: "#475569", pointerEvents: "none", fontSize: "0.7rem" }}>▾</span>
    </div>
  );
}

function PwInput({
  value, onChange, onBlur, show, onToggle, placeholder, error,
}: { value: string; onChange: (v: string) => void; onBlur?: () => void; show: boolean; onToggle: () => void; placeholder: string; error?: string }) {
  return (
    <div style={{ position: "relative" }}>
      <input
        type={show ? "text" : "password"}
        value={value}
        maxLength={PASSWORD_LENGTH}
        autoComplete="new-password"
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        style={{ ...inputStyle(error, true), paddingRight: "2.6rem" }}
      />
      <button
        type="button"
        onClick={onToggle}
        style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", color: "#475569", cursor: "pointer", display: "flex", padding: 3 }}
      >
        {show ? <Ic.EyeOff /> : <Ic.Eye />}
      </button>
    </div>
  );
}

function MeterBar({ value, max, color }: { value: number; max: number; color: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ flex: 1, height: 4, background: "#2d3448", borderRadius: 2, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${(value / max) * 100}%`, background: `linear-gradient(90deg,${color}66,${color})`, borderRadius: 2, transition: "width 0.3s" }} />
      </div>
      <span style={{ fontSize: "0.7rem", fontWeight: 700, color, minWidth: 28 }}>{max === 10 ? value.toFixed(1) : `${value}%`}</span>
    </div>
  );
}

// ─── Main component (used by add.tsx and edit.tsx) ───────────────────────────
export default function StudentFormModal({
  mode, formData, setFormData, onSave, onClose, loading, gradeOptions, schoolOptions, courseOptions,
}: StudentFormModalProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPw, setShowPw] = useState(false);
  const [showCp, setShowCp] = useState(false);
  const isEdit = mode === "edit";

  const clearErrors = (...keys: string[]) =>
    setErrors((p) => {
      if (!keys.some((k) => p[k])) return p;
      const n = { ...p };
      keys.forEach((k) => delete n[k]);
      return n;
    });

  const setField = <K extends keyof StudentFormData>(key: K, val: StudentFormData[K]) => {
    setFormData((p) => ({ ...p, [key]: val }));
    clearErrors(key as string);
  };

  // Validate a field when the user leaves it (only if it has a value;
  // "required" errors are shown on Save).
  const blurCheck = (...keys: (keyof StudentFormData)[]) => () => {
    const all = validateStudentForm(formData, mode);
    setErrors((p) => {
      const n = { ...p };
      keys.forEach((k) => {
        if (all[k] && String(formData[k]) !== "") n[k] = all[k];
        else delete n[k];
      });
      return n;
    });
  };

  const handleNameBlur = () => {
    if (mode === "add" && !formData.username && formData.name.trim().split(/\s+/).length >= 2) {
      setField("username", generateUsername(formData.name));
    }
    blurCheck("name")();
  };

  const handleGenerate = () => {
    if (!formData.name.trim()) {
      setErrors((p) => ({ ...p, name: "Enter the student name first" }));
      return;
    }
    const pw = generatePassword(); // always exactly 8 chars
    setFormData((p) => ({ ...p, username: generateUsername(p.name), password: pw, confirmPassword: pw }));
    clearErrors("username", "password", "confirmPassword");
    setShowPw(true);
    setShowCp(true);
  };

  const handleSave = () => {
    const errs = validateStudentForm(formData, mode);
    setErrors(errs);
    if (Object.keys(errs).length === 0) onSave();
  };

  const pwChecks = passwordChecks(formData.password);

  return (
    <div
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.72)", display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", zIndex: 100, backdropFilter: "blur(4px)", animation: "fadeIn 0.2s ease" }}
      onClick={onClose}
    >
      <div
        style={{ background: "#161b27", border: "1px solid #2d3448", borderRadius: 16, width: "100%", maxWidth: 720, maxHeight: "92vh", overflowY: "auto", display: "flex", flexDirection: "column", boxShadow: "0 24px 80px rgba(0,0,0,0.6)", animation: "slideUp 0.25s ease" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1.3rem 1.5rem", borderBottom: "1px solid #1e2535", background: "#131720", borderRadius: "16px 16px 0 0", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: "rgba(99,153,34,0.12)", border: "1px solid rgba(99,153,34,0.25)", display: "flex", alignItems: "center", justifyContent: "center", color: "#c0dd97" }}>
              <Ic.Cap />
            </div>
            <div>
              <h2 style={{ margin: "0 0 2px", fontSize: "1.05rem", fontWeight: 700, color: "#f1f5f9" }}>{isEdit ? "Edit Student" : "Add New Student"}</h2>
              <p style={{ margin: 0, fontSize: "0.76rem", color: "#475569" }}>{isEdit ? "Update student information" : "Register a new student profile"}</p>
            </div>
          </div>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: 8, border: "1px solid #2d3448", background: "transparent", color: "#64748b", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Ic.X />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: "1.4rem 1.5rem", display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          <Field label="Full Name" icon={<Ic.Person />} required error={errors.name} hint="First and last name">
            <input
              value={formData.name}
              onChange={(e) => setField("name", sanitize.name(e.target.value))}
              onBlur={handleNameBlur}
              placeholder="e.g. Aarav Sharma"
              style={inputStyle(errors.name)}
            />
          </Field>

          <div style={grid2}>
            <Field label="Email" icon={<Ic.Mail />} required error={errors.email}>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setField("email", sanitize.email(e.target.value))}
                onBlur={blurCheck("email")}
                placeholder="student@school.edu"
                style={inputStyle(errors.email)}
              />
            </Field>
            <Field label="Phone" icon={<Ic.Phone />} required error={errors.phone}>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={formData.phone}
                onChange={(e) => setField("phone", sanitize.digits(e.target.value, 10))}
                onBlur={blurCheck("phone")}
                placeholder="10-digit number"
                style={inputStyle(errors.phone)}
              />
            </Field>
          </div>

          <div style={grid2}>
            <Field label="Age" icon={<Ic.Person />} required error={errors.age}>
              <input
                type="text"
                inputMode="numeric"
                maxLength={3}
                value={formData.age}
                onChange={(e) => setField("age", sanitize.digits(e.target.value, 3))}
                onBlur={blurCheck("age")}
                placeholder="e.g. 14"
                style={inputStyle(errors.age)}
              />
            </Field>
            <Field label="Gender" icon={<Ic.Gender />}>
              <Select value={formData.gender} onChange={(v) => setField("gender", v)} options={GENDERS} />
            </Field>
          </div>

          <Field label="School" icon={<Ic.Building />} required error={errors.schoolId}>
            <Select
              value={formData.schoolId}
              error={errors.schoolId}
              onChange={(v) => {
                const found = schoolOptions.find((s) => s.value === v);
                setFormData((p) => ({ ...p, schoolId: v, school: found?.label || "" }));
                clearErrors("schoolId");
              }}
              options={schoolOptions}
              placeholder={schoolOptions.length ? "Select School" : "No schools available"}
            />
          </Field>

          <div style={grid2}>
            <Field label="Grade / Standard" icon={<Ic.Cap />} required error={errors.gradeId}>
              <Select
                value={formData.gradeId}
                error={errors.gradeId}
                onChange={(v) => {
                  const found = gradeOptions.find((g) => g.value === v);
                  setFormData((p) => ({ ...p, gradeId: v, grade: found?.label || v }));
                  clearErrors("gradeId");
                }}
                options={gradeOptions}
                placeholder="Select Grade"
              />
            </Field>
            <Field label="Course" icon={<Ic.Book />} required error={errors.courseId} hint="One course only">
              <Select
                value={formData.courseId}
                error={errors.courseId}
                onChange={(v) => setField("courseId", v)}
                options={courseOptions}
                placeholder={courseOptions.length ? "Select Course" : "No courses available"}
              />
            </Field>
          </div>

          <Field label="School Year" icon={<Ic.Calendar />} required error={errors.schoolYear}>
            <input
              inputMode="numeric"
              maxLength={4}
              value={formData.schoolYear}
              onChange={(e) => setField("schoolYear", sanitize.digits(e.target.value, 4))}
              onBlur={blurCheck("schoolYear")}
              placeholder="2026"
              style={inputStyle(errors.schoolYear)}
            />
          </Field>

          <div style={grid2}>
            <Field label="Parent / Guardian Name" icon={<Ic.Person />} error={errors.parentName}>
              <input
                value={formData.parentName}
                onChange={(e) => setField("parentName", sanitize.name(e.target.value))}
                onBlur={blurCheck("parentName")}
                placeholder="Parent full name"
                style={inputStyle(errors.parentName)}
              />
            </Field>
            <Field label="Parent Phone" icon={<Ic.Phone />} required error={errors.parentPhone}>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={formData.parentPhone}
                onChange={(e) => setField("parentPhone", sanitize.digits(e.target.value, 10))}
                onBlur={blurCheck("parentPhone")}
                placeholder="10-digit number"
                style={inputStyle(errors.parentPhone)}
              />
            </Field>
          </div>

          <Field label="Parent Email" icon={<Ic.Mail />} error={errors.parentEmail}>
            <input
              type="email"
              value={formData.parentEmail}
              onChange={(e) => setField("parentEmail", sanitize.email(e.target.value))}
              onBlur={blurCheck("parentEmail")}
              placeholder="parent@email.com"
              style={inputStyle(errors.parentEmail)}
            />
          </Field>

          <Field label="Home Address" icon={<Ic.Home />} required error={errors.address}>
            <textarea
              value={formData.address}
              maxLength={200}
              onChange={(e) => setField("address", e.target.value)}
              onBlur={blurCheck("address")}
              placeholder="Enter full home address"
              rows={2}
              style={{ ...inputStyle(errors.address), resize: "none", lineHeight: 1.5 }}
            />
          </Field>

          <div style={grid2}>
            <Field label="GPA Score (0–10)" icon={<Ic.Star />} error={errors.gpa}>
              <input
                type="number"
                value={formData.gpa}
                min="0"
                max="10"
                step="0.1"
                onChange={(e) => setField("gpa", Math.min(10, Math.max(0, parseFloat(e.target.value) || 0)))}
                style={inputStyle(errors.gpa)}
              />
              {formData.gpa > 0 && <MeterBar value={formData.gpa} max={10} color={gpaColor(formData.gpa)} />}
            </Field>
            <Field label="Attendance (%)" icon={<Ic.Heart />} error={errors.attendance}>
              <input
                type="number"
                value={formData.attendance}
                min="0"
                max="100"
                onChange={(e) => setField("attendance", Math.min(100, Math.max(0, parseInt(e.target.value) || 0)))}
                style={inputStyle(errors.attendance)}
              />
              {formData.attendance > 0 && <MeterBar value={formData.attendance} max={100} color={attColor(formData.attendance)} />}
            </Field>
          </div>

          {/* Status toggle */}
          <div
            style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}
            onClick={() => setField("status", formData.status === "active" ? "inactive" : "active")}
          >
            <div style={{ width: 44, height: 24, borderRadius: 12, background: formData.status === "active" ? "rgba(99,153,34,0.25)" : "#2d3448", border: `1px solid ${formData.status === "active" ? "rgba(99,153,34,0.5)" : "#3d4860"}`, position: "relative", transition: "all 0.2s", flexShrink: 0 }}>
              <div style={{ position: "absolute", top: 3, left: formData.status === "active" ? 22 : 3, width: 16, height: 16, borderRadius: 8, background: formData.status === "active" ? "#c0dd97" : "#64748b", transition: "left 0.2s" }} />
            </div>
            <span style={{ fontSize: "0.855rem", color: "#94a3b8" }}>
              Student is <strong style={{ color: "#e2e8f0" }}>{formData.status === "active" ? "Active" : "Inactive"}</strong>
            </span>
          </div>

          {/* Credentials */}
          <div style={{ marginTop: "0.4rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: "1rem" }}>
              <div style={{ flex: 1, height: 1, background: "#1e2535" }} />
              <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.7rem", fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", whiteSpace: "nowrap" }}>
                <Ic.Key /> Login Credentials
                {isEdit && (
                  <span style={{ fontSize: "0.65rem", color: "#3a4460", fontWeight: 500, background: "#1a2030", border: "1px solid #2d3448", borderRadius: 20, padding: "1px 7px", textTransform: "none", letterSpacing: 0 }}>
                    leave password blank to keep current
                  </span>
                )}
              </span>
              <div style={{ flex: 1, height: 1, background: "#1e2535" }} />
            </div>

            <div style={{ display: "flex", justifyContent: "center", marginBottom: "1.2rem" }}>
              <button
                type="button"
                onClick={handleGenerate}
                style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "0.6rem 1.4rem", background: "rgba(99,153,34,0.12)", border: "1px solid rgba(99,153,34,0.35)", borderRadius: 10, color: "#c0dd97", fontSize: "0.85rem", fontWeight: 700, cursor: "pointer" }}
              >
                <Ic.Sparkle /> Generate Credentials
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
              <Field label="Username" icon={<Ic.Person />} required error={errors.username} hint="6–20 chars · a-z, 0-9, dot">
                <input
                  value={formData.username}
                  maxLength={20}
                  autoComplete="off"
                  onChange={(e) => setField("username", sanitize.username(e.target.value))}
                  onBlur={blurCheck("username")}
                  placeholder="e.g. aarav.sharma123"
                  style={inputStyle(errors.username, true)}
                />
              </Field>

              <div style={grid2}>
                <Field label="Password" icon={<Ic.Lock />} required={!isEdit} error={errors.password} hint={`${PASSWORD_LENGTH} characters`}>
                  <PwInput
                    value={formData.password}
                    onChange={(v) => {
                      setField("password", sanitize.password(v));
                      clearErrors("confirmPassword");
                    }}
                    onBlur={blurCheck("password")}
                    show={showPw}
                    onToggle={() => setShowPw((v) => !v)}
                    placeholder={isEdit ? "Leave blank to keep" : `Exactly ${PASSWORD_LENGTH} characters`}
                    error={errors.password}
                  />
                  {formData.password && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 4 }}>
                      {pwChecks.map((c) => (
                        <span
                          key={c.key}
                          style={{ fontSize: "0.65rem", fontWeight: 600, padding: "2px 7px", borderRadius: 20, color: c.ok ? "#c0dd97" : "#f87171", background: c.ok ? "rgba(99,153,34,0.12)" : "rgba(248,113,113,0.1)", border: `1px solid ${c.ok ? "rgba(99,153,34,0.3)" : "rgba(248,113,113,0.25)"}` }}
                        >
                          {c.ok ? "✓" : "✗"} {c.label}
                        </span>
                      ))}
                    </div>
                  )}
                </Field>

                <Field label="Confirm Password" icon={<Ic.Lock />} required={!isEdit} error={errors.confirmPassword}>
                  <PwInput
                    value={formData.confirmPassword}
                    onChange={(v) => setField("confirmPassword", sanitize.password(v))}
                    onBlur={blurCheck("confirmPassword")}
                    show={showCp}
                    onToggle={() => setShowCp((v) => !v)}
                    placeholder="Re-enter password"
                    error={errors.confirmPassword}
                  />
                  {formData.confirmPassword && formData.password && (
                    <span style={{ fontSize: "0.72rem", fontWeight: 600, color: formData.password === formData.confirmPassword ? "#c0dd97" : "#f87171" }}>
                      {formData.password === formData.confirmPassword ? "✓ Passwords match" : "✗ Do not match"}
                    </span>
                  )}
                </Field>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10, padding: "1rem 1.5rem", borderTop: "1px solid #1e2535", background: "#131720", borderRadius: "0 0 16px 16px", flexShrink: 0 }}>
          <button onClick={onClose} disabled={loading} style={{ padding: "0.55rem 1.2rem", background: "transparent", border: "1px solid #2d3448", borderRadius: 9, color: "#94a3b8", fontSize: "0.875rem", fontWeight: 500, cursor: "pointer" }}>
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "0.58rem 1.3rem", background: loading ? "#2a3d14" : "#3b6d11", border: "1px solid #639922", borderRadius: 9, color: "#c0dd97", fontSize: "0.875rem", fontWeight: 600, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.8 : 1 }}
          >
            {loading ? (<><Ic.Loader /> Saving…</>) : (<><Ic.Save /> {isEdit ? "Save Changes" : "Add Student"}</>)}
          </button>
        </div>
      </div>
    </div>
  );
}