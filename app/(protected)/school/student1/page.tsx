"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Users, TrendingUp, CheckCircle, BookOpen, Search,
  Plus, Eye, Pencil, Trash2, Mail, RefreshCw, Download, Loader2,
  ChevronLeft, ChevronRight, AlertCircle,
} from "lucide-react";
// ⚠️ Adjust these paths to where you place the files
import type { Option } from "app/(protected)/admin/dashboard/student/studentForm.shared";
import StudentDrawer, {
  authHeaders, getEmptyForm, studentToForm, StudentRow,
} from "../Student/StudentDrawer";

interface Meta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface Grade {
  id: string;
  name: string;
}

type DrawerState = { mode: "add" | "edit" | "view"; student?: StudentRow } | null;

/* ================= PAGE ================= */
export default function Student() {
  const [drawer, setDrawer] = useState<DrawerState>(null);

  const [search, setSearch] = useState("");
  const [filterGrade, setFilterGrade] = useState("");
  const [filterCourse, setFilterCourse] = useState("");

  const [students, setStudents] = useState<StudentRow[]>([]);
  const [meta, setMeta] = useState<Meta>({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [grades, setGrades] = useState<Grade[]>([]);
  const [gradesLoading, setGradesLoading] = useState(true);
  const [gradesError, setGradesError] = useState("");

  const [courses, setCourses] = useState<Option[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [coursesError, setCoursesError] = useState("");

  const [deleteId, setDeleteId] = useState<string | null>(null);

  const gradeOptions: Option[] = grades.map((g) => ({ value: g.id, label: g.name }));
  const defaultGrade = grades[0]?.id || "";

  /* ─────────────── FETCH GRADES ─────────────── */
  const fetchGrades = useCallback(async () => {
    setGradesLoading(true);
    setGradesError("");
    try {
      const response = await fetch("/api/grade?page=1&limit=100");
      if (!response.ok) throw new Error(`API returned ${response.status}: ${response.statusText}`);
      const result = await response.json();
      if (result.success && result.data) setGrades(result.data);
      else throw new Error(result.message || "Failed to load grades");
    } catch (err: any) {
      setGradesError(err.message || "Network error loading grades");
    } finally {
      setGradesLoading(false);
    }
  }, []);

  /* ─────────────── FETCH COURSES ───────────────
     ⚠️ Change the URL if your courses endpoint is different.
     Expected response: { data: [{ id, title }] }                */
  const fetchCourses = useCallback(async () => {
    setCoursesLoading(true);
    setCoursesError("");
    try {
      const res = await fetch("/api/courses", { headers: authHeaders() });
      if (!res.ok) throw new Error(`Couldn't load courses (${res.status})`);
      const json = await res.json();
      const list = Array.isArray(json?.data) ? json.data : [];
      setCourses(list.map((c: any) => ({ value: String(c.id), label: String(c.title ?? c.name ?? c.id) })));
    } catch (err: any) {
      setCoursesError(err.message || "Couldn't load courses");
    } finally {
      setCoursesLoading(false);
    }
  }, []);

  /* ─────────────── FETCH STUDENTS ─────────────── */
  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        ...(search && { search }),
        ...(filterGrade && { grade: filterGrade }),
        ...(filterCourse && { courseId: filterCourse }),
      });
      const res = await fetch(`/api/students?${params}`, { headers: authHeaders() });

      let json: any = null;
      try { json = await res.json(); } catch { /* response was not JSON */ }

      if (res.status === 401) {
        setError("Your session has expired. Please log in again.");
        return;
      }
      if (!res.ok || !json?.success) {
        console.error("[students] list failed:", res.status, json);
        setError(
          json?.message
            ? `${json.message} (${res.status})`
            : `The server returned ${res.status}. Check the terminal for the error.`
        );
        return;
      }

      setStudents(json.data ?? []);
      setMeta(json.meta ?? { total: 0, page: 1, limit: 10, totalPages: 1 });
    } catch (e: any) {
      console.error("[students] request failed:", e);
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [page, search, filterGrade, filterCourse]);

  useEffect(() => { fetchGrades(); fetchCourses(); }, [fetchGrades, fetchCourses]);
  useEffect(() => { fetchStudents(); }, [fetchStudents]);
  useEffect(() => { setPage(1); }, [search, filterGrade, filterCourse]);

  /* ─────────────── DELETE ─────────────── */
  const confirmDelete = async () => {
    if (!deleteId) return;
    const id = deleteId;
    setDeleteId(null);
    try {
      const res = await fetch(`/api/students/${id}`, { method: "DELETE", headers: authHeaders() });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      fetchStudents();
    } catch (e: any) {
      alert(e.message || "Failed to delete student.");
    }
  };

  const handleMailClick = (s: StudentRow) => {
    const email = s.studentEmail?.trim();
    if (!email) return;
    const subject = encodeURIComponent("Message from School");
    const body = encodeURIComponent(`Hello ${s.firstName},\n\n`);
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
  };

  const getGradeName = (gradeId: string) => grades.find((g) => g.id === gradeId)?.name || gradeId;

  /* ================= RENDER ================= */
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f1117] to-[#0f1117] text-white">

      {/* HEADER */}
      <div className="px-10 py-8 flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold">Student Management</h1>
          <p className="opacity-60 mt-1">Manage student lifecycle, enrollment and progress</p>
        </div>
        <button
          onClick={() => setDrawer({ mode: "add" })}
          disabled={gradesLoading || !!gradesError}
          className="flex items-center gap-2 text-white font-semibold px-5 py-2.5 rounded-xl transition disabled:opacity-50 bg-[#3b6d11] hover:bg-[#2c520d]"
        >
          <Plus size={16} /> Add Student
        </button>
      </div>

      {gradesError && (
        <div className="mx-10 mb-4 flex items-center gap-3 rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          <AlertCircle size={16} />
          Grades didn't load: {gradesError}
          <button onClick={fetchGrades} className="ml-auto underline underline-offset-2 hover:text-white">Try again</button>
        </div>
      )}

      {/* STAT CARDS */}
      <div className="grid grid-cols-4 gap-5 px-6">
        <StatCard icon={<Users size={15} />} title={String(meta.total)} sub="Total Students" color="bg-yellow-600" />
        <StatCard icon={<TrendingUp size={15} />} title="66%" sub="Avg Progress" color="bg-blue-500" />
        <StatCard icon={<CheckCircle size={15} />} title="79%" sub="Avg Attendance" color="bg-green-500" />
        <StatCard icon={<BookOpen size={15} />} title="19" sub="Enrollments" color="bg-yellow-500" />
      </div>

      {/* FILTER BAR */}
      <div className="px-10 mt-6">
        <div className="bg-[#161b27] p-4 rounded-2xl flex flex-wrap items-center gap-3">
          <div className="flex items-center bg-[#1e2435] border border-white/10 px-4 py-2 rounded-xl w-72">
            <Search size={16} className="opacity-40 shrink-0" />
            <input
              placeholder="Search name, email, mobile…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-transparent outline-none ml-2 w-full text-sm placeholder-white/30"
            />
          </div>

          <FilterDrop value={filterGrade} allLabel="All grades" options={gradeOptions} onChange={setFilterGrade} disabled={gradesLoading} />
          <FilterDrop value={filterCourse} allLabel="All courses" options={courses} onChange={setFilterCourse} disabled={coursesLoading} />

          <button onClick={fetchStudents} title="Refresh" className="bg-[#1e2435] border border-white/10 p-2 rounded-xl hover:bg-white/10 transition">
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
          <button title="Export" className="bg-[#1e2435] border border-white/10 p-2 rounded-xl hover:bg-white/10 transition">
            <Download size={16} />
          </button>

          <span className="ml-auto text-xs opacity-40">
            {meta.total} student{meta.total !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* TABLE */}
      <div className="px-10 mt-6 pb-10">
        {error && (
          <div className="mb-4 flex items-center gap-3 rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            <AlertCircle size={16} /> {error}
            <button onClick={fetchStudents} className="ml-auto underline underline-offset-2 hover:text-white">Try again</button>
          </div>
        )}

        <div className="bg-[#161b27] rounded-2xl overflow-hidden">
          <div className="grid grid-cols-8 px-6 py-4 text-xs font-semibold tracking-wide text-white/40 border-b border-white/10">
            <div className="col-span-2">Student</div>
            <div>Grade</div>
            <div>Course</div>
            <div>Email</div>
            <div>Status</div>
            <div>Year</div>
            <div>Actions</div>
          </div>

          {loading && (
            <div className="flex justify-center items-center py-16 opacity-40">
              <Loader2 size={28} className="animate-spin" />
            </div>
          )}

          {!loading && students.length === 0 && (
            <div className="text-center py-16 text-sm text-white/45">
              No students match these filters. Add a student to get started.
            </div>
          )}

          {!loading && students.map((s) => (
            <div key={s.id} className="grid grid-cols-8 px-6 py-4 items-center border-b border-white/5 hover:bg-white/[0.03] transition">
              <div className="col-span-2">
                <p className="font-semibold text-sm">
                  {s.firstName} {s.middleName ? s.middleName + " " : ""}{s.lastName}
                </p>
              </div>

              <div className="text-sm">
                <span className="bg-purple-600/20 text-purple-300 px-2 py-0.5 rounded-full text-xs">
                  {getGradeName(s.standard)}
                </span>
              </div>

              <div className="text-sm opacity-80 truncate pr-2" title={s.course || ""}>{s.course || "—"}</div>
              <div className="text-xs opacity-70 font-mono truncate pr-2">{s.studentEmail || "—"}</div>

              <div>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  s.status === "Active" ? "bg-green-600/20 text-green-400" : "bg-red-600/20 text-red-400"
                }`}>
                  {s.status || "Inactive"}
                </span>
              </div>

              <div className="text-xs opacity-50">{s.schoolYear}</div>

              <div className="flex gap-3 items-center">
                <button type="button" title="View" onClick={() => setDrawer({ mode: "view", student: s })}>
                  <Eye size={16} className="text-pink-400 hover:scale-110 transition" />
                </button>
                <button type="button" title="Edit" onClick={() => setDrawer({ mode: "edit", student: s })}>
                  <Pencil size={16} className="text-purple-400 hover:scale-110 transition" />
                </button>
                <button
                  type="button"
                  disabled={!s.studentEmail}
                  title={s.studentEmail ? `Email ${s.studentEmail}` : "No email available"}
                  onClick={() => handleMailClick(s)}
                  className={s.studentEmail ? "text-blue-400 hover:scale-110 transition" : "text-blue-400/30 cursor-not-allowed"}
                >
                  <Mail size={16} />
                </button>
                <button type="button" title="Delete" onClick={() => setDeleteId(s.id)}>
                  <Trash2 size={16} className="text-red-400 hover:scale-110 transition" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {meta.totalPages > 1 && (
          <div className="flex items-center justify-center gap-4 mt-5 text-sm opacity-60 select-none">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="p-2 rounded-xl hover:bg-white/10 disabled:opacity-30 transition">
              <ChevronLeft size={18} />
            </button>
            <span>Page {meta.page} of {meta.totalPages}</span>
            <button disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)} className="p-2 rounded-xl hover:bg-white/10 disabled:opacity-30 transition">
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>

      {/* FORM DRAWER (add / edit / view) */}
      {drawer && (
        <StudentDrawer
          key={drawer.student?.id ?? "new"}
          mode={drawer.mode}
          studentId={drawer.student?.id ?? null}
          initial={drawer.student ? studentToForm(drawer.student, defaultGrade) : getEmptyForm(defaultGrade)}
          gradeOptions={gradeOptions}
          courseOptions={courses}
          coursesLoading={coursesLoading}
          coursesError={coursesError}
          onClose={() => setDrawer(null)}
          onSaved={() => { setDrawer(null); fetchStudents(); }}
        />
      )}

      {/* DELETE CONFIRMATION */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-sm mx-4 shadow-xl">
            <h3 className="text-lg font-semibold mb-2 text-gray-900">Delete this student?</h3>
            <p className="text-gray-600 mb-6">Their enrollment and progress will be removed too. This can't be undone.</p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteId(null)}
                className="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium transition"
              >
                Cancel
              </button>
              <button onClick={confirmDelete} className="px-4 py-2 rounded-lg text-white font-medium transition bg-red-600 hover:bg-red-700">
                Delete student
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ================= SMALL COMPONENTS ================= */
const StatCard = ({ icon, title, sub, color }: { icon: React.ReactNode; title: string; sub: string; color: string }) => (
  <div className="bg-[#161b27] p-4 rounded-xl text-center">
    <div className={`${color} w-10 h-10 flex items-center justify-center rounded-lg mb-3 mx-auto`}>{icon}</div>
    <h2 className="text-2xl font-bold">{title}</h2>
    <p className="text-xs opacity-60 mt-1">{sub}</p>
  </div>
);

const FilterDrop = ({
  value, allLabel, options, onChange, disabled,
}: { value: string; allLabel: string; options: Option[]; onChange: (v: string) => void; disabled?: boolean }) => (
  <select
    value={value}
    onChange={(e) => onChange(e.target.value)}
    disabled={disabled}
    className="bg-[#1e2435] border border-white/10 px-4 py-2 rounded-xl text-sm text-white outline-none cursor-pointer disabled:opacity-50"
  >
    <option value="">{allLabel}</option>
    {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
  </select>
);