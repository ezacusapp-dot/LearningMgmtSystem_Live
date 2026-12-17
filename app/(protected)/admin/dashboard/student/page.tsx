"use client";
import { useState, useEffect, useCallback, useRef, ReactNode } from "react";
import AddModal from "./add";
import EditModal from "./edit";
import ViewModal from "./view";
import DeleteModal from "./delete";
import { Option, StudentFormData, gpaColor, attColor } from "./studentForm.shared";

// ─── Types ────────────────────────────────────────────────────────────────────
interface StudentQueryParams {
  page?: number | string;
  limit?: number | string;
  search?: string;
  grade?: string;
}

interface Student {
  id: string;
  name: string;
  age: number;
  email: string;
  phone: string;
  gender: string;
  gradeId: string;
  grade: string;
  courseId: string;
  course: string;
  school: string;
  schoolId: string;
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  address: string;
  gpa: number;
  attendance: number;
  status: "active" | "inactive";
  enrolled: string;
  subjects: string[];
  username: string;
}

// ─── Constants & helpers ──────────────────────────────────────────────────────
const AVATAR_PALETTE = [
  { bg: "#1e293b", fg: "#a78bfa" },
  { bg: "#064e3b", fg: "#6ee7b7" },
  { bg: "#4c0519", fg: "#f9a8d4" },
  { bg: "#0c4a6e", fg: "#93c5fd" },
  { bg: "#451a03", fg: "#fcd34d" },
  { bg: "#2e1065", fg: "#c4b5fd" },
];

const ALL_GRADES = "All Grades";
const GENDERS = ["All Genders", "Male", "Female", "Other"];
const STATUSES = ["All Status", "Active", "Inactive"];
const GRADE_FALLBACK = ["8th", "9th", "10th", "11th", "12th"];

const initials = (name = "") =>
  name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

const toOptions = (list: any, labelKeys: string[]): Option[] =>
  (Array.isArray(list) ? list : []).map((x: any) => {
    const value = String(x.id ?? x._id ?? x.value);
    const label = labelKeys.map((k) => x[k]).find(Boolean) ?? value;
    return { value, label: String(label) };
  });

function formToDTO(f: StudentFormData) {
  const [firstName, ...rest] = f.name.trim().split(/\s+/);
  return {
    firstName: firstName || "",
    lastName: rest.join(" "),
    age: Number(f.age),
    username: f.username.trim(),
    password: f.password,
    studentEmail: f.email.trim(),
    studentMobile: f.phone,
    parentMobile: f.parentPhone,
    parentEmail: f.parentEmail.trim(),
    standard: f.gradeId,
    courseId: f.courseId, // exactly one course
    schoolId: f.schoolId,
    schoolYear: f.schoolYear,
    address: f.address.trim(),
    status: f.status === "active" ? "Active" : "Inactive",
  };
}

function dtoToDisplay(s: any): Student {
  return {
    id: String(s.id),
    name: `${s.firstName || ""} ${s.lastName || ""}`.trim(),
    age: Number(s.age) || 0,
    email: s.studentEmail || "",
    phone: s.studentMobile || "",
    gender: s.gender || "Male",
    gradeId: s.standard || "",
    grade: s.standard || "",
    courseId: s.courseId || "",
    course: s.course || "",
    school: typeof s.school === "string" ? s.school : s.school?.name || s.schoolName || "",
    schoolId: s.schoolId || s.school?.id || "",
    parentName: s.parentName || "",
    parentPhone: s.parentMobile || "",
    parentEmail: s.parentEmail || "",
    address: s.address || "",
    gpa: parseFloat(s.gpa) || 0,
    attendance: parseInt(s.attendance) || 0,
    status: (s.status || "").toLowerCase() === "active" ? "active" : "inactive",
    enrolled: s.createdAt ? s.createdAt.slice(0, 10) : "",
    subjects: s.subjects || [],
    username: s.username || "",
  };
}

const defaultForm: StudentFormData = {
  name: "",
  age: "",
  email: "",
  phone: "",
  gender: "Male",
  grade: "",
  gradeId: "",
  courseId: "",
  school: "",
  schoolId: "",
  parentName: "",
  parentPhone: "",
  parentEmail: "",
  address: "",
  gpa: 0,
  attendance: 0,
  status: "active",
  schoolYear: new Date().getFullYear().toString(),
  username: "",
  password: "",
  confirmPassword: "",
};

// ─── API layer ────────────────────────────────────────────────────────────────
const jsonHeaders = { "Content-Type": "application/json" };

const API = {
  async getStudents(params: StudentQueryParams = {}) {
    const q = new URLSearchParams();
    if (params.page) q.set("page", String(params.page));
    if (params.limit) q.set("limit", String(params.limit));
    if (params.search) q.set("search", params.search);
    if (params.grade && params.grade !== ALL_GRADES) q.set("grade", params.grade);

    const res = await fetch(`/api/admin/students?${q}`, { credentials: "include" });
    if (!res.ok) throw new Error("Failed to fetch students");
    return res.json();
  },

  async getGrades() {
    const res = await fetch("/api/grade");
    if (!res.ok) throw new Error("Failed to fetch grades");
    return res.json();
  },

  async getSchools() {
    const res = await fetch("/api/schools");
    if (!res.ok) throw new Error("Failed to fetch schools");
    return res.json();
  },

  // ⚠️ Change this URL if your courses endpoint is different.
  // Expected response: { data: [{ id, title }] }
  async getCourses() {
    const res = await fetch("/api/courses", { credentials: "include" });
    if (!res.ok) throw new Error("Failed to fetch courses");
    return res.json();
  },

  async createStudent(data: any) {
    const res = await fetch("/api/admin/students", {
      method: "POST",
      headers: jsonHeaders,
      credentials: "include",
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message || "Failed to create student");
    return json.data;
  },

  async updateStudent(id: string, data: any) {
    const res = await fetch(`/api/admin/students/${id}`, {
      method: "PUT",
      headers: jsonHeaders,
      credentials: "include",
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message || "Failed to update student");
    return json.data;
  },

  async deleteStudent(id: string) {
    const res = await fetch(`/api/admin/students/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message || "Failed to delete student");
    return json;
  },
};

// ─── Icons ────────────────────────────────────────────────────────────────────
const S = ({ size = 14, sw = 2, stroke = "currentColor", children }: { size?: number; sw?: number; stroke?: string; children: ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={sw}>{children}</svg>
);
const Ic = {
  Plus: () => <S sw={2.5}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></S>,
  Search: () => <S stroke="#64748b"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></S>,
  X: () => <S size={12} sw={2.5}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></S>,
  Eye: () => <S size={13}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></S>,
  Edit: () => <S size={13}><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" /></S>,
  Trash: () => <S size={13}><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" /><path d="M10 11v6M14 11v6M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" /></S>,
  Users: () => <S size={18} sw={1.8}><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" /></S>,
  Check: () => <S size={18} sw={1.8}><path d="M22 11.08V12a10 10 0 11-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></S>,
  Trend: () => <S size={18} sw={1.8}><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" /></S>,
  Star: () => <S size={18} sw={1.8}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></S>,
  Warn: () => <S size={22} stroke="#ef4444"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></S>,
  Refresh: () => <S size={12} sw={2.2}><polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10" /></S>,
  Loader: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: "spin 0.8s linear infinite" }}>
      <path d="M21 12a9 9 0 11-6.219-8.56" />
    </svg>
  ),
};

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ msg, type = "success" }: { msg: string; type?: "success" | "error" }) {
  if (!msg) return null;
  const c = type === "error"
    ? { bg: "#2a0d0d", border: "#991b1b", color: "#fca5a5" }
    : { bg: "#1a2d12", border: "#639922", color: "#c0dd97" };
  return (
    <div style={{ position: "fixed", top: "1.5rem", right: "1.5rem", background: c.bg, border: `1px solid ${c.border}`, borderRadius: 10, padding: "0.75rem 1.2rem", color: c.color, fontSize: "0.875rem", fontWeight: 500, zIndex: 200, animation: "fadeIn 0.2s ease", maxWidth: 320 }}>
      {msg}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function StudentsManagement() {
  const [students, setStudents] = useState<Student[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 20;

  const [search, setSearch] = useState("");
  const [grade, setGrade] = useState(ALL_GRADES); // holds the grade VALUE (id), not the label
  const [gender, setGender] = useState("All Genders");
  const [status, setStatus] = useState("All Status");

  const [gradeOptions, setGradeOptions] = useState<Option[]>([]);
  const [schoolOptions, setSchoolOptions] = useState<Option[]>([]);
  const [courseOptions, setCourseOptions] = useState<Option[]>([]);

  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" }>({ msg: "", type: "success" });
  const [viewIdx, setViewIdx] = useState<number | null>(null);
  const [delStudent, setDelStudent] = useState<Student | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"add" | "edit">("add");
  const [editId, setEditId] = useState<string | null>(null);
  const [formData, setFormData] = useState<StudentFormData>(defaultForm);

  const [listLoading, setListLoading] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [delLoading, setDelLoading] = useState(false);
  const [listError, setListError] = useState("");

  const optionsLoadedRef = useRef(false);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: "", type: "success" }), 3500);
  };

  // ── Load grade / school / course options once ───────────────────────────
  useEffect(() => {
    if (optionsLoadedRef.current) return;
    optionsLoadedRef.current = true;

    (async () => {
      const [g, s, c] = await Promise.allSettled([API.getGrades(), API.getSchools(), API.getCourses()]);

      const grades = g.status === "fulfilled" ? toOptions(g.value?.data, ["name", "gradeName", "label"]) : [];
      setGradeOptions(grades.length ? grades : GRADE_FALLBACK.map((x) => ({ value: x, label: x })));

      if (s.status === "fulfilled") setSchoolOptions(toOptions(s.value?.data, ["name", "schoolName", "label"]));
      else console.warn("⚠️ Schools API failed:", s.reason?.message);

      if (c.status === "fulfilled") setCourseOptions(toOptions(c.value?.data, ["title", "name"]));
      else console.warn("⚠️ Courses API failed:", c.reason?.message);
    })();
  }, []);

  // ── Fetch students ──────────────────────────────────────────────────────
  const fetchStudents = useCallback(async () => {
    setListLoading(true);
    setListError("");
    try {
      const params: StudentQueryParams = { page, limit, search };
      if (grade !== ALL_GRADES) params.grade = grade;
      const res = await API.getStudents(params);
      const rows = (res.data || []).map(dtoToDisplay);
      setStudents(rows);
      setTotal(res.meta?.total || rows.length);
    } catch (e: any) {
      setListError(e.message || "Failed to load students");
    } finally {
      setListLoading(false);
    }
  }, [page, search, grade]);

  useEffect(() => { fetchStudents(); }, [fetchStudents]);

  const filtered = students.filter(
    (s) =>
      (gender === "All Genders" || s.gender === gender) &&
      (status === "All Status" || (s.status === "active" ? "Active" : "Inactive") === status)
  );

  const stats = {
    total,
    active: students.filter((s) => s.status === "active").length,
    avgGpa: students.length ? (students.reduce((a, s) => a + s.gpa, 0) / students.length).toFixed(1) : "0.0",
    avgAtt: students.length ? Math.round(students.reduce((a, s) => a + s.attendance, 0) / students.length) : 0,
  };

  const clearFilters = () => {
    setSearch("");
    setGrade(ALL_GRADES);
    setGender("All Genders");
    setStatus("All Status");
    setPage(1);
  };

  // ── Add / edit / delete ─────────────────────────────────────────────────
  const openAdd = () => {
    setFormData(defaultForm);
    setFormMode("add");
    setEditId(null);
    setFormOpen(true);
  };

  const openEdit = (s: Student) => {
    const gradeOpt = gradeOptions.find((g) => g.value === s.gradeId || g.label === s.grade);
    const schoolOpt = schoolOptions.find((sc) => sc.value === s.schoolId || sc.label === s.school);
    setFormData({
      name: s.name,
      age: s.age > 0 ? String(s.age) : "",
      email: s.email,
      phone: s.phone,
      gender: s.gender,
      grade: gradeOpt?.label || s.grade || "",
      gradeId: gradeOpt?.value || s.gradeId || "",
      courseId: s.courseId,
      school: schoolOpt?.label || s.school || "",
      schoolId: schoolOpt?.value || s.schoolId || "",
      parentName: s.parentName,
      parentPhone: s.parentPhone,
      parentEmail: s.parentEmail || "",
      address: s.address,
      gpa: s.gpa,
      attendance: s.attendance,
      status: s.status,
      schoolYear: new Date().getFullYear().toString(),
      username: s.username || "",
      password: "",
      confirmPassword: "",
    });
    setFormMode("edit");
    setEditId(s.id);
    setFormOpen(true);
  };

  const handleSave = async () => {
    setFormLoading(true);
    try {
      const { password, ...withoutPassword } = formToDTO(formData);
      if (formMode === "add") {
        await API.createStudent({ ...withoutPassword, password });
        showToast("Student added successfully");
      } else {
        // blank password on edit = keep current password
        await API.updateStudent(editId!, password ? { ...withoutPassword, password } : withoutPassword);
        showToast("Student updated successfully");
      }
      setFormOpen(false);
      fetchStudents();
    } catch (e: any) {
      showToast(e.message || "Something went wrong", "error");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!delStudent) return;
    setDelLoading(true);
    try {
      await API.deleteStudent(delStudent.id);
      setDelStudent(null);
      showToast("Student deleted successfully");
      fetchStudents();
    } catch (e: any) {
      showToast(e.message || "Failed to delete student", "error");
    } finally {
      setDelLoading(false);
    }
  };

  const totalPages = Math.ceil(total / limit);

  const gradeName = (s: Student) =>
    gradeOptions.find((g) => g.value === s.gradeId || g.value === s.grade)?.label || s.grade || "—";

  const filterSelects: { val: string; set: (v: string) => void; opts: Option[] }[] = [
    { val: grade, set: (v) => { setGrade(v); setPage(1); }, opts: [{ value: ALL_GRADES, label: ALL_GRADES }, ...gradeOptions] },
    { val: gender, set: (v) => { setGender(v); setPage(1); }, opts: GENDERS.map((g) => ({ value: g, label: g })) },
    { val: status, set: (v) => { setStatus(v); setPage(1); }, opts: STATUSES.map((g) => ({ value: g, label: g })) },
  ];

  return (
    <div style={{ padding: "2rem 2.5rem", minHeight: "100vh", background: "#0f1117", color: "#e2e8f0", fontFamily: "'DM Sans','Segoe UI',sans-serif" }}>
      <style>{`
        @keyframes fadeIn  { from{opacity:0}to{opacity:1} }
        @keyframes slideUp { from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)} }
        @keyframes spin    { from{transform:rotate(0deg)}to{transform:rotate(360deg)} }
        * { box-sizing:border-box; }
        input::placeholder,textarea::placeholder{color:#3a4460}
        select option{background:#161b27}
        ::-webkit-scrollbar{width:5px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:#2d3448;border-radius:4px}
        .row-hover:hover{background:rgba(99,153,34,0.04)!important}
        .stat-card:hover{transform:translateY(-2px)}
        .add-btn:hover{background:#27500a!important}
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 style={{ margin: "0 0 3px", fontSize: "1.6rem", fontWeight: 700, color: "#f1f5f9", letterSpacing: "-0.4px" }}>Students Management</h1>
          <p style={{ margin: 0, fontSize: "0.83rem", color: "#64748b" }}>Manage student profiles, courses, and attendance</p>
        </div>
        <button className="add-btn" onClick={openAdd}
          style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "0.58rem 1.2rem", background: "#3b6d11", border: "1px solid #639922", borderRadius: 9, color: "#c0dd97", fontSize: "0.875rem", fontWeight: 600, cursor: "pointer", transition: "background 0.15s", whiteSpace: "nowrap" }}>
          <Ic.Plus />Add New Student
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: "1.5rem" }}>
        {[
          { label: "Total Students", value: stats.total, color: "#7dd3fc", bg: "rgba(55,138,221,0.08)", icon: <Ic.Users /> },
          { label: "Active Students", value: stats.active, color: "#c0dd97", bg: "rgba(99,153,34,0.08)", icon: <Ic.Check /> },
          { label: "Average GPA", value: `${stats.avgGpa}/10`, color: "#fbbf24", bg: "rgba(245,158,11,0.08)", icon: <Ic.Star /> },
          { label: "Avg Attendance", value: `${stats.avgAtt}%`, color: "#60a5fa", bg: "rgba(59,130,246,0.08)", icon: <Ic.Trend /> },
        ].map((s) => (
          <div key={s.label} className="stat-card" style={{ background: "#161b27", border: "1px solid #2d3448", borderRadius: 12, padding: "1.1rem 1.2rem", transition: "transform 0.15s" }}>
            <div style={{ width: 38, height: 38, borderRadius: 9, background: s.bg, color: s.color, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 10 }}>{s.icon}</div>
            <div style={{ fontSize: "1.55rem", fontWeight: 700, lineHeight: 1, marginBottom: 4, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 500 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div style={{ background: "#161b27", border: "1px solid #2d3448", borderRadius: 12, padding: "1rem 1.2rem", display: "flex", alignItems: "center", gap: 10, marginBottom: "1.5rem", flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
          <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}><Ic.Search /></span>
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search by name, email or username…"
            style={{ width: "100%", padding: "0.55rem 2.4rem 0.55rem 2.5rem", background: "#0f1117", border: "1px solid #2d3448", borderRadius: 9, color: "#e2e8f0", fontSize: "0.855rem", outline: "none", fontFamily: "inherit" }} />
          {search && (
            <button onClick={() => { setSearch(""); setPage(1); }} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", color: "#64748b", cursor: "pointer", display: "flex", padding: 2 }}>
              <Ic.X />
            </button>
          )}
        </div>

        {filterSelects.map((sel, i) => (
          <div key={i} style={{ position: "relative" }}>
            <select value={sel.val} onChange={(e) => sel.set(e.target.value)}
              style={{ padding: "0.55rem 2rem 0.55rem 0.85rem", background: "#0f1117", border: "1px solid #2d3448", borderRadius: 9, color: "#94a3b8", fontSize: "0.82rem", outline: "none", cursor: "pointer", appearance: "none", fontFamily: "inherit", minWidth: 130 }}>
              {sel.opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <span style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", color: "#475569", pointerEvents: "none", fontSize: "0.7rem" }}>▾</span>
          </div>
        ))}

        <button onClick={fetchStudents} title="Refresh" style={{ padding: "0.55rem 0.75rem", background: "transparent", border: "1px solid #2d3448", borderRadius: 9, color: "#64748b", cursor: "pointer", display: "flex", alignItems: "center" }}>
          <Ic.Refresh />
        </button>
        <button onClick={clearFilters} style={{ padding: "0.5rem 1.1rem", background: "transparent", border: "1px solid #2d3448", borderRadius: 8, color: "#64748b", fontSize: "0.875rem", cursor: "pointer", fontFamily: "inherit" }}>
          Clear filters
        </button>
      </div>

      {/* Table */}
      <div style={{ background: "#161b27", border: "1px solid #2d3448", borderRadius: 12, overflow: "hidden" }}>
        {listError && (
          <div style={{ padding: "1rem 1.2rem", background: "rgba(127,29,29,0.15)", borderBottom: "1px solid #7f1d1d", display: "flex", alignItems: "center", gap: 8 }}>
            <Ic.Warn />
            <span style={{ fontSize: "0.85rem", color: "#fca5a5" }}>{listError}</span>
            <button onClick={fetchStudents} style={{ marginLeft: "auto", padding: "0.3rem 0.7rem", background: "transparent", border: "1px solid #991b1b", borderRadius: 6, color: "#fca5a5", fontSize: "0.8rem", cursor: "pointer" }}>Retry</button>
          </div>
        )}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.83rem" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #2d3448" }}>
                {["STUDENT", "CONTACT", "SCHOOL · GRADE · COURSE", "GPA", "ATTENDANCE", "STATUS", "ACTIONS"].map((h) => (
                  <th key={h} style={{ padding: "0.85rem 1rem", textAlign: "left", color: "#64748b", fontWeight: 600, fontSize: "0.74rem", letterSpacing: "0.05em", textTransform: "uppercase", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {listLoading ? (
                <tr><td colSpan={7} style={{ padding: "4rem 1rem", textAlign: "center" }}>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, color: "#475569" }}>
                    <Ic.Loader />
                    <span style={{ fontSize: "0.88rem" }}>Loading students…</span>
                  </div>
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} style={{ padding: "4rem 1rem", textAlign: "center" }}>
                  <p style={{ margin: "0 0 6px", fontSize: "1rem", fontWeight: 600, color: "#475569" }}>No students found</p>
                  <p style={{ margin: "0 0 1.2rem", fontSize: "0.83rem", color: "#3a4460" }}>Try adjusting your filters or search terms</p>
                  <button onClick={clearFilters} style={{ padding: "0.5rem 1.1rem", background: "transparent", border: "1px solid #2d3448", borderRadius: 8, color: "#64748b", fontSize: "0.875rem", cursor: "pointer", fontFamily: "inherit" }}>
                    Clear filters
                  </button>
                </td></tr>
              ) : filtered.map((s, idx) => {
                const av = AVATAR_PALETTE[idx % AVATAR_PALETTE.length];
                const gc = gpaColor(s.gpa), ac = attColor(s.attendance);
                return (
                  <tr key={s.id} className="row-hover" style={{ borderBottom: "1px solid rgba(45,52,72,0.5)", transition: "background 0.12s" }}>
                    <td style={{ padding: "0.9rem 1rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 40, height: 40, borderRadius: 11, background: av.bg, color: av.fg, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: "0.88rem", flexShrink: 0 }}>{initials(s.name)}</div>
                        <div>
                          <div style={{ fontWeight: 600, color: "#f1f5f9", fontSize: "0.88rem" }}>{s.name}</div>
                          <div style={{ fontSize: "0.72rem", color: "#3a4460" }}>{s.id} · {s.gender}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: "0.9rem 1rem" }}>
                      <div style={{ fontWeight: 500, color: "#e2e8f0", fontSize: "0.84rem" }}>{s.email}</div>
                      <div style={{ fontSize: "0.72rem", color: "#475569" }}>{s.phone}</div>
                    </td>
                    <td style={{ padding: "0.9rem 1rem" }}>
                      <div style={{ fontSize: "0.84rem", color: "#e2e8f0", marginBottom: 3 }}>{s.school || "—"}</div>
                      <span style={{ padding: "1px 7px", background: "rgba(99,153,34,0.1)", border: "1px solid rgba(99,153,34,0.2)", borderRadius: 20, fontSize: "0.68rem", fontWeight: 600, color: "#c0dd97" }}>
                        {gradeName(s)}
                      </span>
                      <div style={{ fontSize: "0.72rem", color: s.course ? "#7dd3fc" : "#3a4460", marginTop: 4 }}>
                        {s.course || "No course assigned"}
                      </div>
                    </td>
                    <td style={{ padding: "0.9rem 1rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 90 }}>
                        <div style={{ flex: 1, height: 6, background: "#2d3448", borderRadius: 3, overflow: "hidden" }}>
                          <div style={{ height: "100%", width: `${(s.gpa / 10) * 100}%`, background: `linear-gradient(90deg,${gc}66,${gc})`, borderRadius: 3 }} />
                        </div>
                        <span style={{ fontSize: "0.8rem", fontWeight: 700, color: gc, minWidth: 28 }}>{s.gpa.toFixed(1)}</span>
                      </div>
                    </td>
                    <td style={{ padding: "0.9rem 1rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 90 }}>
                        <div style={{ flex: 1, height: 6, background: "#2d3448", borderRadius: 3, overflow: "hidden" }}>
                          <div style={{ height: "100%", width: `${s.attendance}%`, background: `linear-gradient(90deg,${ac}66,${ac})`, borderRadius: 3 }} />
                        </div>
                        <span style={{ fontSize: "0.8rem", fontWeight: 700, color: ac, minWidth: 34 }}>{s.attendance}%</span>
                      </div>
                    </td>
                    <td style={{ padding: "0.9rem 1rem" }}>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.82rem", fontWeight: 500, color: s.status === "active" ? "#c0dd97" : "#64748b" }}>
                        <span style={{ width: 8, height: 8, borderRadius: "50%", background: s.status === "active" ? "#639922" : "#64748b", boxShadow: s.status === "active" ? "0 0 5px rgba(99,153,34,0.5)" : "none" }} />
                        {s.status === "active" ? "Active" : "Inactive"}
                      </div>
                    </td>
                    <td style={{ padding: "0.9rem 1rem" }}>
                      <div style={{ display: "flex", gap: 5 }}>
                        {[
                          { title: "View", color: "#7dd3fc", hbg: "#0c1a2e", onClick: () => setViewIdx(idx), icon: <Ic.Eye /> },
                          { title: "Edit", color: "#c0dd97", hbg: "rgba(99,153,34,0.1)", onClick: () => openEdit(s), icon: <Ic.Edit /> },
                          { title: "Delete", color: "#f87171", hbg: "#2a0d0d", onClick: () => setDelStudent(s), icon: <Ic.Trash /> },
                        ].map((btn) => (
                          <button key={btn.title} title={btn.title} onClick={btn.onClick}
                            style={{ width: 30, height: 30, borderRadius: 8, border: "1px solid #2d3448", background: "transparent", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", padding: 0, color: btn.color, transition: "background 0.12s" }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = btn.hbg)}
                            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                            {btn.icon}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {!listLoading && filtered.length > 0 && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.9rem 1.2rem", borderTop: "1px solid #2d3448" }}>
            <span style={{ fontSize: "0.78rem", color: "#475569" }}>
              Showing <strong style={{ color: "#64748b" }}>{filtered.length}</strong> of <strong style={{ color: "#64748b" }}>{total}</strong> student{total !== 1 ? "s" : ""}
            </span>
            {totalPages > 1 && (
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                  style={{ padding: "0.35rem 0.7rem", background: "transparent", border: "1px solid #2d3448", borderRadius: 7, color: page === 1 ? "#3a4460" : "#94a3b8", cursor: page === 1 ? "not-allowed" : "pointer", fontSize: "0.8rem" }}>← Prev</button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  // sliding window so pages beyond 5 are reachable
                  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
                  const p = start + i;
                  return (
                    <button key={p} onClick={() => setPage(p)}
                      style={{ padding: "0.35rem 0.65rem", background: page === p ? "rgba(99,153,34,0.15)" : "transparent", border: `1px solid ${page === p ? "rgba(99,153,34,0.4)" : "#2d3448"}`, borderRadius: 7, color: page === p ? "#c0dd97" : "#94a3b8", cursor: "pointer", fontSize: "0.8rem" }}>{p}</button>
                  );
                })}
                <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                  style={{ padding: "0.35rem 0.7rem", background: "transparent", border: "1px solid #2d3448", borderRadius: 7, color: page === totalPages ? "#3a4460" : "#94a3b8", cursor: page === totalPages ? "not-allowed" : "pointer", fontSize: "0.8rem" }}>Next →</button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      {viewIdx !== null && filtered[viewIdx] && (
        <ViewModal student={{ ...filtered[viewIdx], grade: gradeName(filtered[viewIdx]) }} idx={viewIdx} onClose={() => setViewIdx(null)} />
      )}
      {delStudent && (
        <DeleteModal student={delStudent} onCancel={() => setDelStudent(null)} onConfirm={handleDelete} loading={delLoading} />
      )}
      {formOpen && (formMode === "add" ? (
        <AddModal formData={formData} setFormData={setFormData} onSave={handleSave} onClose={() => setFormOpen(false)} loading={formLoading}
          gradeOptions={gradeOptions} schoolOptions={schoolOptions} courseOptions={courseOptions} />
      ) : (
        <EditModal formData={formData} setFormData={setFormData} onSave={handleSave} onClose={() => setFormOpen(false)} loading={formLoading}
          gradeOptions={gradeOptions} schoolOptions={schoolOptions} courseOptions={courseOptions} />
      ))}
      <Toast msg={toast.msg} type={toast.type} />
    </div>
  );
}