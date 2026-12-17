"use client";

// app/schools/[id]/subscription/[subId]/edit/page.tsx
// Edit page: subId comes from the route, so the form prefills and saves with PUT.

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Building, CalendarDays, MessageSquare, GraduationCap, Users, Plus, Trash2,
  Wallet, Globe, Banknote, Eye, ArrowLeft, Check, Hash, Receipt, AlertTriangle, FileText,
} from "lucide-react";
import {
  PlanLite, PRICE_MODE, findPlanForStudents, calcPricing, inr, isValidCheque,
} from "@/lib/subscription-pricing";

interface GradeRow {
  key: number;
  grade: string;
  quantity: string;
}

const inputCls =
  "w-full rounded-xl border bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-lime-500";
const labelCls = "mb-2 flex items-center gap-2 text-sm font-medium text-slate-300";

const today = () => new Date().toISOString().slice(0, 10);

const formatDate = (d: string) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

export default function SubscriptionPage() {
  const router = useRouter();
  const params = useParams();
  const schoolId = String(params?.id ?? "");
  const subId = params?.subId ? String(params.subId) : null;
  const isEdit = !!subId;

  const [schoolName, setSchoolName] = useState("");
  const [loadingSchool, setLoadingSchool] = useState(true);
  const [plans, setPlans] = useState<PlanLite[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [grades, setGrades] = useState<string[]>([]);
  const [loadingGrades, setLoadingGrades] = useState(true);
  const [loadingSub, setLoadingSub] = useState(true);
  const [prefilledFrom, setPrefilledFrom] = useState<string | null>(null);

  const [step, setStep] = useState<"form" | "preview">("form");
  const [startDate, setStartDate] = useState(today());
  const [endDate, setEndDate] = useState("");
  const [remark, setRemark] = useState("");
  const [rows, setRows] = useState<GradeRow[]>([{ key: 1, grade: "", quantity: "" }]);
  const [nextKey, setNextKey] = useState(2);
  const [paymentMode, setPaymentMode] = useState<"online" | "offline">("online");
  const [paymentStatus, setPaymentStatus] = useState<"PENDING" | "COMPLETED">("PENDING");
  const [chequeNumber, setChequeNumber] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  // School name
  useEffect(() => {
    if (!schoolId) return;
    (async () => {
      try {
        const res = await fetch(`/api/schools/${schoolId}`);
        const json = await res.json();
        if (json.status || json.success) setSchoolName(json.data?.name ?? "");
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingSchool(false);
      }
    })();
  }, [schoolId]);

  // Plans
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/school-subscription-master?page=1&limit=100", { cache: "no-store" });
        const json = await res.json();
        if (json.success) setPlans(json.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingPlans(false);
      }
    })();
  }, []);

  // Grades
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/grade?page=1&limit=100", { cache: "no-store" });
        const json = await res.json();
        if (json.success || json.status) {
          const list: any[] = json.data ?? [];
          setGrades(
            list
              .filter((g) => g.isActive !== false)
              .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
              .map((g) => g.name)
          );
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingGrades(false);
      }
    })();
  }, []);

  // EDIT: load the saved subscription and prefill the form
  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      try {
        const res = await fetch(`/api/schools/${schoolId}/subscription/${subId}`, { cache: "no-store" });
        const json = await res.json();
        if (json.success) {
          const s = json.data;
          setStartDate(String(s.startDate).slice(0, 10));
          setEndDate(String(s.endDate).slice(0, 10));
          setRemark(s.remark ?? "");
          setPaymentMode(s.paymentMode === "offline" ? "offline" : "online");
          setPaymentStatus(s.paymentStatus === "COMPLETED" ? "COMPLETED" : "PENDING");
          setChequeNumber(s.chequeNumber ?? "");
          const g = ((s.grades ?? []) as { grade: string; quantity: number }[]).map((x, i) => ({
            key: i + 1,
            grade: x.grade,
            quantity: String(x.quantity),
          }));
          setRows(g.length ? g : [{ key: 1, grade: "", quantity: "" }]);
          setNextKey(g.length + 1);
        } else {
          showToast(json.message || "Subscription not found");
        }
      } catch (e) {
        console.error(e);
        showToast("Could not load subscription");
      } finally {
        setLoadingSub(false);
      }
    })();
  }, [isEdit, schoolId, subId]);

  // ADD / PURCHASE AGAIN: load grade-wise counts (and payment mode) from the latest previous subscription
  useEffect(() => {
    if (isEdit || !schoolId) return;
    (async () => {
      try {
        const res = await fetch(`/api/schools/${schoolId}/subscription`, { cache: "no-store" });
        const json = await res.json();
        const latest = json.success && Array.isArray(json.data) ? json.data[0] : null; // newest first
        if (latest) {
          const g = ((latest.grades ?? []) as { grade: string; quantity: number }[]).map((x, i) => ({
            key: i + 1,
            grade: x.grade,
            quantity: String(x.quantity),
          }));
          if (g.length) {
            setRows(g);
            setNextKey(g.length + 1);
          }
          setPaymentMode(latest.paymentMode === "offline" ? "offline" : "online");
          // New period starts the day after the previous one ended (or today if that is already past)
          const next = new Date(latest.endDate);
          next.setDate(next.getDate() + 1);
          const nextStr = next.toISOString().slice(0, 10);
          const newStartStr = nextStr > today() ? nextStr : today();
          setStartDate(newStartStr);
          // Keep the same length as the previous period, so the new end date is filled in too
          const spanMs = new Date(latest.endDate).getTime() - new Date(latest.startDate).getTime();
          const newEnd = new Date(new Date(newStartStr).getTime() + Math.max(spanMs, 0));
          setEndDate(newEnd.toISOString().slice(0, 10));
          setRemark(latest.remark ?? "");
          setPrefilledFrom(formatDate(String(latest.endDate)));
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingSub(false);
      }
    })();
  }, [isEdit, schoolId]);

  // Active grades + any grade already saved on this subscription (even if deactivated later)
  const gradeOptions = useMemo(() => {
    const saved = rows.map((r) => r.grade).filter(Boolean);
    return Array.from(new Set([...grades, ...saved]));
  }, [grades, rows]);

  const totalStudents = useMemo(
    () => rows.reduce((sum, r) => sum + (parseInt(r.quantity) || 0), 0),
    [rows]
  );

  const plan = useMemo(() => findPlanForStudents(plans, totalStudents), [plans, totalStudents]);
  const pricing = useMemo(() => (plan ? calcPricing(plan, totalStudents) : null), [plan, totalStudents]);

  const clearErr = (key: string) =>
    setErrors((e) => {
      const n = { ...e };
      delete n[key];
      return n;
    });

  const addRow = () => {
    setRows((r) => [...r, { key: nextKey, grade: "", quantity: "" }]);
    setNextKey((k) => k + 1);
  };

  const removeRow = (key: number) => {
    setRows((r) => (r.length > 1 ? r.filter((x) => x.key !== key) : r));
    clearErr(`grade-${key}`);
    clearErr(`qty-${key}`);
    clearErr("plan");
  };

  const updateRow = (key: number, patch: Partial<GradeRow>) =>
    setRows((r) => r.map((x) => (x.key === key ? { ...x, ...patch } : x)));

  const takenGrades = (currentKey: number) =>
    rows.filter((r) => r.key !== currentKey && r.grade).map((r) => r.grade);

  const validate = () => {
    const errs: Record<string, string> = {};

    if (!startDate) errs.startDate = "Start date is required";
    if (!endDate) errs.endDate = "End date is required";
    else if (startDate && endDate < startDate) errs.endDate = "End date must be after start date";

    rows.forEach((r) => {
      if (!r.grade) errs[`grade-${r.key}`] = "Select a grade";
      const q = parseInt(r.quantity);
      if (!r.quantity || isNaN(q) || q <= 0) errs[`qty-${r.key}`] = "Enter students";
    });

    if (!plan) {
      errs.plan =
        totalStudents > 0
          ? `No active plan covers ${totalStudents} students`
          : "Add students to calculate the price";
    }

    if (paymentMode === "offline") {
      if (!chequeNumber.trim()) errs.cheque = "Cheque number is required";
      else if (!isValidCheque(chequeNumber)) errs.cheque = "Enter a valid 6-digit cheque number";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handlePreview = () => {
    if (validate()) {
      setStep("preview");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      // The server recalculates the price. Nothing price-related is sent from here.
      const payload = {
        startDate,
        endDate,
        remark: remark.trim(),
        grades: rows.map((r) => ({ grade: r.grade, quantity: parseInt(r.quantity) || 0 })),
        paymentMode,
        paymentStatus,
        chequeNumber: paymentMode === "offline" ? chequeNumber.trim() : undefined,
      };

      const res = await fetch(
        isEdit
          ? `/api/schools/${schoolId}/subscription/${subId}`
          : `/api/schools/${schoolId}/subscription`,
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();

      if (json.status || json.success) {
        showToast(isEdit ? "Subscription updated" : "Subscription added");
        setTimeout(() => router.back(), 900);
      } else {
        showToast(json.message || (isEdit ? "Failed to update subscription" : "Failed to add subscription"));
        setSubmitting(false);
      }
    } catch {
      showToast("An error occurred");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f1117] px-4 py-8 text-slate-200 md:px-10">
      <div className="mx-auto w-full max-w-3xl">
        <button
          onClick={() => router.back()}
          className="mb-4 flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
        >
          <ArrowLeft size={15} />
          Back to schools
        </button>

        <div className="overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
          {/* Header */}
          <div className="flex items-center gap-3 border-b border-slate-700 px-6 py-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-lime-700/20 text-lime-400">
              <Wallet size={20} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">
                {step === "form"
                  ? isEdit ? "Edit Subscription" : "Add Subscription"
                  : "Review Subscription"}
              </h1>
              <p className="text-sm text-slate-400">
                {step === "form" ? "Set the period, students and payment" : "Check everything before submitting"}
              </p>
            </div>
          </div>

          {/* School banner */}
          <div className="mx-6 mt-5 flex items-center justify-between gap-3 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-lime-700/20 text-lime-400">
                <Building size={16} />
              </div>
              <div className="min-w-0">
                {loadingSchool ? (
                  <div className="h-4 w-40 animate-pulse rounded bg-slate-800" />
                ) : (
                  <p className="truncate text-sm font-semibold text-white">{schoolName || "Unknown school"}</p>
                )}
                <p className="text-xs text-slate-500">School</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-400">
              <Hash size={12} />
              <span className="font-mono">{schoolId}</span>
            </div>
          </div>

          {loadingSub ? (
            <div className="space-y-4 p-6">
              <div className="h-12 animate-pulse rounded-xl bg-slate-800" />
              <div className="h-24 animate-pulse rounded-xl bg-slate-800" />
              <div className="h-12 animate-pulse rounded-xl bg-slate-800" />
              <div className="h-12 animate-pulse rounded-xl bg-slate-800" />
            </div>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              {step === "form" ? (
                <motion.div
                  key="form"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.18 }}
                >
                  <div className="space-y-5 p-6">
                    {!isEdit && prefilledFrom && (
                      <div className="rounded-xl border border-sky-900 bg-sky-950/40 px-4 py-3 text-sm text-sky-300">
                        Grade-wise counts, remark and period length were loaded from the previous subscription (ended {prefilledFrom}).
                        Change anything if needed, then save as a new subscription.
                      </div>
                    )}

                    {/* Dates */}
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <label className={labelCls}><CalendarDays size={14} />Start Date</label>
                        <input
                          type="date"
                          value={startDate}
                          onChange={(e) => {
                            setStartDate(e.target.value);
                            clearErr("startDate");
                            clearErr("endDate");
                          }}
                          className={`${inputCls} ${errors.startDate ? "border-red-800" : "border-slate-700"}`}
                        />
                        {errors.startDate && <span className="mt-1 block text-xs text-red-400">{errors.startDate}</span>}
                      </div>
                      <div>
                        <label className={labelCls}><CalendarDays size={14} />End Date</label>
                        <input
                          type="date"
                          value={endDate}
                          min={startDate}
                          onChange={(e) => {
                            setEndDate(e.target.value);
                            clearErr("endDate");
                          }}
                          className={`${inputCls} ${errors.endDate ? "border-red-800" : "border-slate-700"}`}
                        />
                        {errors.endDate && <span className="mt-1 block text-xs text-red-400">{errors.endDate}</span>}
                      </div>
                    </div>

                    {/* Remark */}
                    <div>
                      <label className={labelCls}><MessageSquare size={14} />Remark</label>
                      <textarea
                        rows={3}
                        value={remark}
                        onChange={(e) => setRemark(e.target.value)}
                        placeholder="Add a note about this subscription (optional)"
                        className={`${inputCls} resize-none border-slate-700`}
                      />
                    </div>

                    {/* Grades */}
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <span className="flex items-center gap-2 text-sm font-medium text-slate-300">
                          <GraduationCap size={14} />
                          Grades and students
                        </span>
                        <span className="flex items-center gap-1.5 text-xs text-slate-500">
                          <Users size={12} />
                          Total: <strong className="text-lime-400">{totalStudents}</strong>
                        </span>
                      </div>

                      <div className="space-y-3">
                        <AnimatePresence initial={false}>
                          {rows.map((row) => {
                            const taken = takenGrades(row.key);
                            return (
                              <motion.div
                                key={row.key}
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden"
                              >
                                <div className="grid grid-cols-[1fr_1fr_auto] items-start gap-3">
                                  <div>
                                    <select
                                      value={row.grade}
                                      disabled={loadingGrades}
                                      onChange={(e) => {
                                        updateRow(row.key, { grade: e.target.value });
                                        clearErr(`grade-${row.key}`);
                                      }}
                                      className={`${inputCls} ${errors[`grade-${row.key}`] ? "border-red-800" : "border-slate-700"}`}
                                    >
                                      <option value="">{loadingGrades ? "Loading grades…" : "Select grade"}</option>
                                      {gradeOptions.map((g) => (
                                        <option key={g} value={g} disabled={taken.includes(g)}>{g}</option>
                                      ))}
                                    </select>
                                    {errors[`grade-${row.key}`] && (
                                      <span className="mt-1 block text-xs text-red-400">{errors[`grade-${row.key}`]}</span>
                                    )}
                                  </div>

                                  <div>
                                    <input
                                      type="number"
                                      min="1"
                                      value={row.quantity}
                                      onChange={(e) => {
                                        updateRow(row.key, { quantity: e.target.value });
                                        clearErr(`qty-${row.key}`);
                                        clearErr("plan");
                                      }}
                                      placeholder="Number of students"
                                      className={`${inputCls} ${errors[`qty-${row.key}`] ? "border-red-800" : "border-slate-700"}`}
                                    />
                                    {errors[`qty-${row.key}`] && (
                                      <span className="mt-1 block text-xs text-red-400">{errors[`qty-${row.key}`]}</span>
                                    )}
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => removeRow(row.key)}
                                    disabled={rows.length === 1}
                                    title="Remove grade"
                                    className="flex h-[50px] w-11 items-center justify-center rounded-xl border border-slate-700 text-red-400 transition hover:border-red-900 hover:bg-red-950/40 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-slate-700 disabled:hover:bg-transparent"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              </motion.div>
                            );
                          })}
                        </AnimatePresence>
                      </div>

                      <button
                        type="button"
                        onClick={addRow}
                        disabled={loadingGrades || rows.length >= gradeOptions.length}
                        className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-lime-700/60 px-4 py-2 text-sm font-medium text-lime-400 transition hover:bg-lime-700/10 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus size={15} />
                        Add more
                      </button>
                    </div>

                    {/* Pricing */}
                    <div className={`rounded-xl border bg-slate-950 p-4 ${errors.plan ? "border-red-800" : "border-slate-700"}`}>
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-sm font-medium text-slate-300">
                          <Receipt size={14} />
                          Pricing
                        </span>
                        {plan && (
                          <span className="rounded-full border border-sky-900 bg-sky-950/40 px-2.5 py-0.5 text-xs text-sky-300">
                            {plan.name} · {plan.minStudents}–{plan.maxStudents} students
                          </span>
                        )}
                      </div>

                      {loadingPlans ? (
                        <div className="h-16 animate-pulse rounded bg-slate-800" />
                      ) : !pricing || !plan ? (
                        <p className="flex items-center gap-2 text-sm text-amber-400">
                          <AlertTriangle size={14} />
                          {totalStudents > 0
                            ? `No active plan covers ${totalStudents} students`
                            : "Enter students to see the price"}
                        </p>
                      ) : (
                        <div className="space-y-1.5 text-sm">
                          <Row
                            l={PRICE_MODE === "PER_STUDENT" ? "Price per student" : "Plan price"}
                            r={inr(pricing.unitPrice)}
                          />
                          {PRICE_MODE === "PER_STUDENT" && <Row l="Students" r={String(totalStudents)} />}
                          <Row l="Subtotal" r={inr(pricing.subtotal)} />
                          {pricing.discountAmount > 0 && (
                            <Row
                              l={`Discount (${
                                plan.discountType === "PERCENT"
                                  ? `${plan.discountValue}%`
                                  : PRICE_MODE === "PER_STUDENT"
                                  ? `${inr(plan.discountValue)} per student`
                                  : inr(plan.discountValue)
                              })`}
                              r={`− ${inr(pricing.discountAmount)}`}
                              cls="text-amber-400"
                            />
                          )}
                          <div className="mt-2 flex justify-between border-t border-slate-700 pt-2 font-bold text-lime-300">
                            <span>Final price</span>
                            <span className="tabular-nums">{inr(pricing.finalAmount)}</span>
                          </div>
                        </div>
                      )}
                      {errors.plan && <span className="mt-2 block text-xs text-red-400">{errors.plan}</span>}
                    </div>

                    {/* Payment mode */}
                    <div>
                      <label className={labelCls}><Wallet size={14} />Payment Mode</label>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {(
                          [
                            { v: "online", t: "Online", d: "UPI, card or net banking", Icon: Globe },
                            { v: "offline", t: "Offline", d: "Cash, cheque or bank transfer", Icon: Banknote },
                          ] as const
                        ).map(({ v, t, d, Icon }) => {
                          const on = paymentMode === v;
                          return (
                            <button
                              key={v}
                              type="button"
                              onClick={() => {
                                setPaymentMode(v);
                                clearErr("cheque");
                              }}
                              className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${
                                on ? "border-lime-500 bg-lime-700/10" : "border-slate-700 bg-slate-950 hover:border-slate-600"
                              }`}
                            >
                              <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${on ? "bg-lime-700/30 text-lime-300" : "bg-slate-800 text-slate-400"}`}>
                                <Icon size={16} />
                              </div>
                              <div className="flex-1">
                                <p className={`text-sm font-semibold ${on ? "text-white" : "text-slate-300"}`}>{t}</p>
                                <p className="text-xs text-slate-500">{d}</p>
                              </div>
                              <div className={`flex h-5 w-5 items-center justify-center rounded-full border ${on ? "border-lime-500 bg-lime-600 text-white" : "border-slate-600"}`}>
                                {on && <Check size={12} />}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Cheque number (offline only) */}
                      {paymentMode === "offline" && (
                        <div className="mt-3">
                          <label className={labelCls}><FileText size={14} />Cheque Number</label>
                          <input
                            inputMode="numeric"
                            maxLength={6}
                            value={chequeNumber}
                            onChange={(e) => {
                              setChequeNumber(e.target.value.replace(/\D/g, ""));
                              clearErr("cheque");
                            }}
                            placeholder="6-digit cheque number"
                            className={`${inputCls} font-mono ${errors.cheque ? "border-red-800" : "border-slate-700"}`}
                          />
                          {errors.cheque && <span className="mt-1 block text-xs text-red-400">{errors.cheque}</span>}
                        </div>
                      )}

                      {/* Payment status */}
                      <div className="mt-3">
                        <label className={labelCls}><Receipt size={14} />Payment Status</label>
                        <div className="grid grid-cols-2 gap-3">
                          {(
                            [
                              { v: "PENDING", t: "Pending", d: "Courses visible, locked" },
                              { v: "COMPLETED", t: "Paid", d: "Students can play courses" },
                            ] as const
                          ).map(({ v, t, d }) => {
                            const on = paymentStatus === v;
                            return (
                              <button
                                key={v}
                                type="button"
                                onClick={() => setPaymentStatus(v)}
                                className={`rounded-xl border px-4 py-3 text-left transition ${
                                  on
                                    ? v === "COMPLETED"
                                      ? "border-lime-500 bg-lime-700/10"
                                      : "border-amber-500 bg-amber-500/10"
                                    : "border-slate-700 bg-slate-950 hover:border-slate-600"
                                }`}
                              >
                                <p className={`text-sm font-semibold ${on ? "text-white" : "text-slate-300"}`}>{t}</p>
                                <p className="text-xs text-slate-500">{d}</p>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-end gap-3 border-t border-slate-700 px-6 py-4">
                    <button
                      onClick={() => router.back()}
                      className="rounded-xl border border-slate-700 px-5 py-2 text-slate-300 transition hover:bg-slate-800"
                    >
                      Cancel
                    </button>
                    <motion.button
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={handlePreview}
                      className="flex items-center gap-2 rounded-xl bg-lime-700 px-5 py-2 font-medium text-white transition hover:bg-lime-600"
                    >
                      <Eye size={16} />
                      Preview
                    </motion.button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="preview"
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 16 }}
                  transition={{ duration: 0.18 }}
                >
                  <div className="space-y-5 p-6">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                      <PreviewItem label="Start date" value={formatDate(startDate)} />
                      <PreviewItem label="End date" value={formatDate(endDate)} />
                      <PreviewItem label="Payment mode" value={paymentMode === "online" ? "Online" : "Offline"} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {paymentMode === "offline" && <PreviewItem label="Cheque number" value={chequeNumber} />}
                      <PreviewItem label="Payment status" value={paymentStatus === "COMPLETED" ? "Paid" : "Pending"} />
                    </div>

                    <PreviewItem label="Remark" value={remark.trim() || "No remark added"} muted={!remark.trim()} />

                    <div className="overflow-hidden rounded-xl border border-slate-700">
                      <div className="grid grid-cols-2 bg-slate-950 px-4 py-2.5 text-xs font-semibold text-slate-400">
                        <span>Grade</span>
                        <span className="text-right">Students</span>
                      </div>
                      {rows.map((r) => (
                        <div key={r.key} className="grid grid-cols-2 border-t border-slate-800 px-4 py-3 text-sm">
                          <span className="text-slate-200">{r.grade}</span>
                          <span className="text-right font-semibold text-white">{parseInt(r.quantity) || 0}</span>
                        </div>
                      ))}
                      <div className="grid grid-cols-2 border-t border-slate-700 bg-lime-700/10 px-4 py-3 text-sm">
                        <span className="font-semibold text-lime-300">Total students</span>
                        <span className="text-right font-bold text-lime-300">{totalStudents}</span>
                      </div>
                    </div>

                    {pricing && plan && (
                      <div className="space-y-1.5 rounded-xl border border-lime-700/40 bg-lime-700/10 p-4 text-sm">
                        <Row
                          l={`Plan: ${plan.name} (${plan.minStudents}–${plan.maxStudents})`}
                          r={PRICE_MODE === "PER_STUDENT" ? `${totalStudents} × ${inr(pricing.unitPrice)}` : inr(pricing.unitPrice)}
                        />
                        <Row l="Subtotal" r={inr(pricing.subtotal)} />
                        {pricing.discountAmount > 0 && (
                          <Row l="Discount" r={`− ${inr(pricing.discountAmount)}`} cls="text-amber-400" />
                        )}
                        <div className="mt-2 flex justify-between border-t border-lime-700/40 pt-2 font-bold text-lime-300">
                          <span>Final price</span>
                          <span className="tabular-nums">{inr(pricing.finalAmount)}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-slate-700 px-6 py-4">
                    <button
                      onClick={() => setStep("form")}
                      disabled={submitting}
                      className="flex items-center gap-2 rounded-xl border border-slate-700 px-5 py-2 text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
                    >
                      <ArrowLeft size={16} />
                      Edit
                    </button>
                    <motion.button
                      whileHover={{ scale: submitting ? 1 : 1.03 }}
                      whileTap={{ scale: submitting ? 1 : 0.96 }}
                      onClick={handleSubmit}
                      disabled={submitting}
                      className="flex items-center gap-2 rounded-xl bg-lime-700 px-5 py-2 font-medium text-white transition hover:bg-lime-600 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Check size={16} />
                      {submitting ? (isEdit ? "Saving…" : "Submitting…") : isEdit ? "Save changes" : "Submit"}
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed right-6 top-6 z-50 rounded-xl border border-lime-600 bg-[#1a2d12] px-5 py-3 text-sm font-medium text-lime-200"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PreviewItem({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3">
      <p className="mb-1 text-xs text-slate-500">{label}</p>
      <p className={`text-sm font-medium ${muted ? "text-slate-500" : "text-white"}`}>{value}</p>
    </div>
  );
}

function Row({ l, r, cls = "text-slate-300" }: { l: string; r: string; cls?: string }) {
  return (
    <div className={`flex justify-between gap-3 ${cls}`}>
      <span>{l}</span>
      <span className="tabular-nums">{r}</span>
    </div>
  );
}