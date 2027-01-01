"use client";

import { useCallback, useEffect, useState } from "react";
import { calculatePrice } from "@/lib/course-pricing";
import type { CoursePricing, DiscountType } from "../../../../../modules/course-pricing/course-pricing.types";
import { Loader2, Pencil, Plus, Search, Trash2, TriangleAlert, X } from "lucide-react";

const LIMIT = 10;
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const emptyForm = {
  courseId: "",
  price: "",
  discountType: "NONE" as DiscountType,
  discountValue: "",
  startDate: "",
  endDate: "",
  isActive: true,
};

const input = "w-full px-3.5 py-2 text-sm bg-[#1a2030] border border-[#2d3448] rounded-lg text-slate-200 placeholder:text-slate-600 outline-none focus:border-[#639922] disabled:opacity-60 [color-scheme:dark]";
const label = "block text-[13px] font-medium text-slate-400 space-y-1.5";
const primary = "rounded-lg text-sm font-medium bg-[#3b6d11] text-[#c0dd97] border border-[#639922] hover:bg-[#27500a] disabled:opacity-45 disabled:cursor-not-allowed";
const ghost = "rounded-lg text-sm border border-[#2d3448] text-slate-400 hover:bg-[#1e2230] hover:text-slate-200 disabled:opacity-35";
const overlay = "fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4";
const dialog = "w-full max-h-[90vh] flex flex-col bg-[#161b27] border border-[#2d3448] rounded-[14px]";
const dialogHead = "flex items-center justify-between px-5 py-4 border-b border-[#2d3448] text-base font-semibold text-slate-100";
const dialogFoot = "flex justify-end gap-2.5 px-5 py-4 border-t border-[#2d3448]";

export default function CoursePricingPage() {
  const [rows, setRows] = useState<CoursePricing[]>([]);
  const [courses, setCourses] = useState<{ id: string; title: string }[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [deleteRow, setDeleteRow] = useState<CoursePricing | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: String(LIMIT), search });
      const json = await (await fetch(`/api/course-pricing?${qs}`)).json();
      if (!json.success) throw new Error(json.message);
      setRows(json.data);
      setTotal(json.total);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load prices");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    fetch("/api/courses?limit=100")
      .then((r) => r.json())
      .then((j) => setCourses(j.data ?? []))
      .catch(() => setError("Couldn't load courses"));
  }, []);

  const set = (patch: Partial<typeof emptyForm>) => setForm((f) => ({ ...f, ...patch }));

  const openForm = (row?: CoursePricing) => {
    setEditId(row?.id ?? null);
    setForm(
      row
        ? {
            courseId: row.courseId,
            price: String(row.price),
            discountType: row.discountType,
            discountValue: String(row.discountValue),
            startDate: row.startDate ?? "",
            endDate: row.endDate ?? "",
            isActive: row.isActive,
          }
        : emptyForm
    );
    setError("");
    setOpen(true);
  };

  const request = async (url: string, method: string, body?: object) => {
    setSaving(true);
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body && JSON.stringify(body),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setOpen(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save");
    } finally {
      setSaving(false);
    }
  };

  const save = () =>
    request(editId ? `/api/course-pricing/${editId}` : "/api/course-pricing", editId ? "PUT" : "POST", {
      ...form,
      price: Number(form.price),
      discountValue: Number(form.discountValue),
      startDate: form.startDate || null,
      endDate: form.endDate || null,
    });

  const remove = async () => {
    if (!deleteRow) return;
    await request(`/api/course-pricing/${deleteRow.id}`, "DELETE");
    setDeleteRow(null);
  };

  const preview = calculatePrice({ ...form, price: Number(form.price), discountValue: Number(form.discountValue) });
  const pages = Math.max(1, Math.ceil(total / LIMIT));

  const field = (text: string, key: "price" | "discountValue" | "startDate" | "endDate", type: string) => (
    <label className={label}>
      <span>{text}</span>
      <input className={input} type={type} min={0} value={form[key]} onChange={(e) => set({ [key]: e.target.value })} />
    </label>
  );

  return (
    <div className="min-h-screen bg-[#0f1117] text-slate-200 px-4 py-8 sm:px-10">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-slate-100">Course pricing</h1>
          <p className="text-sm text-slate-500">Set what students pay for each course</p>
        </div>
        <button onClick={() => openForm()} className={`flex items-center gap-2 px-4 py-2 ${primary}`}>
          <Plus className="w-4 h-4" /> Add price
        </button>
      </div>

      <div className="flex items-center justify-between gap-4 mb-5">
        <div className="relative flex-1 max-w-[360px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input aria-label="Search by course" className={`${input} pl-10`} placeholder="Search by course..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <span className="text-xs text-slate-500 whitespace-nowrap">{total} {total === 1 ? "record" : "records"}</span>
      </div>

      {error && !open && <p role="alert" className="text-red-400 text-sm mb-4">{error}</p>}

      <div className="bg-[#161b27] border border-[#2d3448] rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#1a2030]">
            <tr>
              {["Course", "Price", "Discount", "Student pays", "Offer period", "Status", "Actions"].map((h) => (
                <th key={h} className="px-4 py-3.5 text-xs font-medium uppercase tracking-wider text-slate-500 whitespace-nowrap border-b border-[#2d3448]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="text-slate-300">
            {loading || rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-14 text-center text-slate-500">
                  {loading ? <Loader2 className="w-7 h-7 mx-auto animate-spin text-[#639922]" /> : "No prices yet. Add one to start selling a course."}
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id} className="border-t border-[#1f2537] hover:bg-[#1c2235]">
                  <td className="px-4 py-3.5 font-medium text-slate-200">{r.courseTitle}</td>
                  <td className="px-4 py-3.5">{inr(r.price)}</td>
                  <td className="px-4 py-3.5">
                    {r.discountType === "NONE" ? "—" : (
                      <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-[#1a2a3a] text-blue-400 border border-[#1e4a72] whitespace-nowrap">
                        {r.discountType === "PERCENT" ? `${r.discountValue}%` : inr(r.discountValue)} off
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-slate-100">{inr(r.finalPrice)}</td>
                  <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap">
                    {r.startDate || r.endDate ? `${r.startDate ?? "Now"} to ${r.endDate ?? "no end"}` : "—"}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${r.isActive ? "bg-[#0f2d1a] text-green-400 border-green-800" : "bg-[#2a1a1a] text-red-400 border-red-900"}`}>
                      {r.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <button aria-label="Edit" onClick={() => openForm(r)} className="p-2 rounded-lg text-blue-400 hover:bg-[#0c253d]"><Pencil className="w-4 h-4" /></button>
                    <button aria-label="Delete" onClick={() => setDeleteRow(r)} className="p-2 rounded-lg text-red-400 hover:bg-[#2a0d0d]"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-6">
          <button className={`px-3.5 py-1.5 ${ghost}`} disabled={page === 1} onClick={() => setPage(page - 1)}>‹ Prev</button>
          <span className="text-sm text-slate-500">Page {page} of {pages}</span>
          <button className={`px-3.5 py-1.5 ${ghost}`} disabled={page >= pages} onClick={() => setPage(page + 1)}>Next ›</button>
        </div>
      )}

      {open && (
        <div className={overlay}>
          <div role="dialog" aria-modal="true" className={`${dialog} max-w-[460px]`}>
            <div className={dialogHead}>
              <h2>{editId ? "Edit price" : "Add price"}</h2>
              <button aria-label="Close" onClick={() => setOpen(false)} className="text-slate-500 hover:text-slate-200"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-4 overflow-y-auto">
              <label className={label}>
                <span>Course</span>
                <select className={input} value={form.courseId} disabled={!!editId} onChange={(e) => set({ courseId: e.target.value })}>
                  <option value="">Select a course</option>
                  {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
              </label>
              {field("Price (₹)", "price", "number")}
              <label className={label}>
                <span>Discount type</span>
                <select className={input} value={form.discountType} onChange={(e) => set({ discountType: e.target.value as DiscountType })}>
                  <option value="NONE">No discount</option>
                  <option value="PERCENT">Percentage</option>
                  <option value="FLAT">Flat amount</option>
                </select>
              </label>
              {form.discountType !== "NONE" && (
                <>
                  {field(form.discountType === "PERCENT" ? "Discount (%)" : "Discount (₹)", "discountValue", "number")}
                  <div className="grid grid-cols-2 gap-3">
                    {field("Starts (optional)", "startDate", "date")}
                    {field("Ends (optional)", "endDate", "date")}
                  </div>
                </>
              )}
              <label className="flex items-center gap-2 text-sm text-slate-400">
                <input type="checkbox" className="accent-[#639922]" checked={form.isActive} onChange={(e) => set({ isActive: e.target.checked })} /> Active
              </label>
              <div className="flex justify-between pt-3 border-t border-[#2d3448] font-semibold text-slate-100">
                <span>Student pays today</span><span>{inr(preview.finalPrice)}</span>
              </div>
              {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
            </div>
            <div className={dialogFoot}>
              <button className={`px-4 py-2 ${ghost}`} onClick={() => setOpen(false)}>Cancel</button>
              <button className={`px-5 py-2 ${primary}`} disabled={saving || !form.courseId || form.price === ""} onClick={save}>
                {saving ? "Saving..." : "Save price"}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteRow && (
        <div className={overlay}>
          <div role="dialog" aria-modal="true" className={`${dialog} max-w-[380px]`}>
            <div className={dialogHead}>
              <h2>Confirm delete</h2>
              <button aria-label="Close" onClick={() => setDeleteRow(null)} className="text-slate-500 hover:text-slate-200"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 flex gap-3.5">
              <TriangleAlert className="w-6 h-6 shrink-0 text-[#e24b4a]" />
              <p className="text-sm text-slate-400">
                Delete the price for <strong className="text-slate-200">{deleteRow.courseTitle}</strong>? This cannot be undone.
              </p>
            </div>
            <div className={dialogFoot}>
              <button className={`px-4 py-2 ${ghost}`} onClick={() => setDeleteRow(null)}>Cancel</button>
              <button className="px-5 py-2 rounded-lg text-sm font-medium bg-red-900 text-red-300 border border-red-800 disabled:opacity-45" disabled={saving} onClick={remove}>
                {saving ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
