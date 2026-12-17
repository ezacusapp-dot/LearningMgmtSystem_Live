

"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import toast from "react-hot-toast";
import { Loader2 } from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

// Student-safe: the server never sends isCorrect, explanation, difficulty, etc.
interface ExamOption {
  id: string;
  text: string;
  inputMode: "text" | "image" | "code";
  imageData?: string | null;
  order: number;
}

interface ExamQuestion {
  id: string;
  question: string;
  inputMode: "text" | "image" | "code";
  questionImage?: string | null;
  codeSnippet?: string | null;
  codeLanguage?: string | null;
  points: number;
  order: number;
  options: ExamOption[];
}

// Exam INFO only (from /api/courses/[id]/exam). The question pool is never sent.
export interface ExamData {
  id: string;
  title: string;
  description?: string | null;
  examType: "MOCK" | "FINAL";
  totalMarks: number;
  passingMarks: number;
  duration: number; // minutes
  maxAttempts: number;
  randomizeQuestions: boolean;
  startDate?: string | null;
  endDate?: string | null;
  blueprint: { questionType: string; marks: number }[];
}

// This student's own paper (from POST /api/exams/[id]/start)
interface Paper {
  attemptId: string;
  title: string;
  duration: number;
  totalMarks: number;
  startedAt: string;
  endsAt: string;
  questions: ExamQuestion[];
}

interface ExamAttemptResult {
  score: number;
  totalMarks: number;
  percentage: number;
  isPassed: boolean;
  unanswered: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function formatTime(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

const TYPE_LABELS: Record<string, string> = {
  Conceptual: "Conceptual",
  Prediction: "Prediction",
  Debugging: "Debugging",
  ProblemSolving: "Problem solving",
};

function authHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

function BackIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M13 4l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
    </svg>
  );
}

// ─── Timer ────────────────────────────────────────────────────────────────────
// totalSeconds = seconds left RIGHT NOW (calculated from the server's endsAt)
// fullSeconds  = the whole exam length, used only for the ring

function ExamTimer({
  totalSeconds,
  fullSeconds,
  onTimeUp,
}: {
  totalSeconds: number;
  fullSeconds: number;
  onTimeUp: () => void;
}) {
  const [remaining, setRemaining] = useState(totalSeconds);
  const onTimeUpRef = useRef(onTimeUp);
  onTimeUpRef.current = onTimeUp;

  useEffect(() => {
    if (totalSeconds <= 0) {
      onTimeUpRef.current();
      return;
    }
    const id = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          onTimeUpRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // intentionally empty — starts once

  const pct = fullSeconds > 0 ? Math.max(0, (remaining / fullSeconds) * 100) : 0;
  const isWarning = remaining < 300;
  const isDanger = remaining < 60;
  const color = isDanger ? "#ef4444" : isWarning ? "#f59e0b" : "#639922";

  return (
    <div className="flex items-center gap-3">
      <div className="relative w-12 h-12 flex-shrink-0">
        <svg width="48" height="48" viewBox="0 0 48 48">
          <circle cx="24" cy="24" r="20" stroke="#2d3448" strokeWidth="4" fill="none" />
          <circle
            cx="24" cy="24" r="20"
            stroke={color}
            strokeWidth="4" fill="none"
            strokeDasharray={`${2 * Math.PI * 20}`}
            strokeDashoffset={`${2 * Math.PI * 20 * (1 - pct / 100)}`}
            strokeLinecap="round"
            transform="rotate(-90 24 24)"
            style={{ transition: "stroke-dashoffset 1s linear, stroke 0.3s" }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth="1.5">
            <circle cx="10" cy="10" r="8" />
            <path d="M10 6v4l3 3" strokeLinecap="round" />
          </svg>
        </div>
      </div>
      <div>
        <p className="text-[18px] font-bold font-mono leading-none" style={{ color }}>
          {formatTime(remaining)}
        </p>
        <p className="text-[10px] text-slate-500 mt-0.5">remaining</p>
      </div>
    </div>
  );
}

// ─── Question navigator sidebar ────────────────────────────────────────────────

function QuestionNav({
  questions,
  answers,
  currentIdx,
  onJump,
}: {
  questions: ExamQuestion[];
  answers: Record<string, string>;
  currentIdx: number;
  onJump: (idx: number) => void;
}) {
  const answered = Object.keys(answers).length;
  const total = questions.length;

  return (
    <div className="w-[200px] flex-shrink-0 bg-[#161b27] border-r border-[#1e2230] flex flex-col overflow-hidden">
      <div className="px-3 py-3 border-b border-[#1e2230]">
        <p className="text-[11px] font-semibold text-slate-200">Questions</p>
        <p className="text-[10px] text-slate-500 mt-0.5">
          {answered}/{total} answered
        </p>
        <div className="h-1 bg-[#2d3448] rounded-full mt-2 overflow-hidden">
          <div
            className="h-full bg-[#639922] rounded-full transition-all duration-300"
            style={{ width: `${total > 0 ? (answered / total) * 100 : 0}%` }}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        <div className="grid grid-cols-4 gap-1">
          {questions.map((q, idx) => {
            const isAnswered = !!answers[q.id];
            const isCurrent = idx === currentIdx;
            return (
              <button
                key={q.id}
                onClick={() => onJump(idx)}
                className="h-8 rounded-lg text-[11px] font-semibold transition-all duration-150"
                style={{
                  background: isCurrent ? "#639922" : isAnswered ? "rgba(99,153,34,0.2)" : "#1e2230",
                  color: isCurrent ? "white" : isAnswered ? "#c0dd97" : "#64748b",
                  border: isCurrent
                    ? "none"
                    : isAnswered
                    ? "1px solid rgba(99,153,34,0.4)"
                    : "1px solid #2d3448",
                }}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-3 py-2 border-t border-[#1e2230] space-y-1">
        {[
          { color: "#639922", label: "Current" },
          { color: "rgba(99,153,34,0.3)", label: "Answered" },
          { color: "#1e2230", label: "Not answered" },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded" style={{ background: item.color, border: "1px solid #2d3448" }} />
            <span className="text-[10px] text-slate-500">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Single question view ──────────────────────────────────────────────────────

function QuestionCard({
  question,
  index,
  total,
  selected,
  onSelect,
  onClear,
}: {
  question: ExamQuestion;
  index: number;
  total: number;
  selected: string | null;
  onSelect: (optId: string) => void;
  onClear: () => void;
}) {
  const labels = ["A", "B", "C", "D", "E", "F"];

  return (
    <div className="flex-1 overflow-y-auto px-6 py-5">
      <div className="flex items-start gap-3 mb-4">
        <span className="flex-shrink-0 text-[13px] font-bold text-[#639922] bg-[#1a2a0f] px-2.5 py-1 rounded-lg">
          Q{index + 1}/{total}
        </span>
        <span className="text-[10px] text-slate-500 mt-2">
          {question.points} mark{question.points !== 1 ? "s" : ""}
        </span>
      </div>

      <div className="mb-5">
        {question.questionImage && (
          <img
            src={question.questionImage}
            alt={`Question ${index + 1}`}
            className="max-w-full rounded-xl border border-[#2d3448] max-h-[280px] object-contain mb-3"
          />
        )}
        {question.question && (
          <p className="text-[15px] text-slate-100 font-medium leading-relaxed whitespace-pre-wrap">
            {question.question}
          </p>
        )}
        {question.codeSnippet && (
          <pre className="mt-3 bg-[#0a0c12] border border-[#2d3448] rounded-xl p-4 text-[12px] text-slate-300 overflow-x-auto font-mono">
            {question.codeSnippet}
          </pre>
        )}
      </div>

      <div className="space-y-3 max-w-3xl" role="radiogroup" aria-label="Answer options">
        {question.options.map((opt, oi) => {
          const isSelected = selected === opt.id;
          const label = labels[oi] ?? String(oi + 1);
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={(e) => {
                if (e.detail > 1) return; // ignore the 2nd click of a double click
                if (isSelected) onClear();
                else onSelect(opt.id);
              }}
              // stop the browser from selecting text / highlighting on double click
              onMouseDown={(e) => {
                if (e.detail > 1) e.preventDefault();
              }}
              onDoubleClick={(e) => e.preventDefault()}
              className="w-full text-left rounded-xl border transition-all duration-200 select-none cursor-pointer hover:border-[#639922]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#639922]/60"
              style={{
                background: isSelected ? "rgba(99,153,34,0.1)" : "#161b27",
                borderColor: isSelected ? "#639922" : "#2d3448",
                borderWidth: "1px",
                userSelect: "none",
                WebkitUserSelect: "none",
              }}
            >
              <div className="px-4 py-3.5 flex items-center gap-4 min-h-[56px]">
                <span
                  className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-[13px] font-bold transition-all"
                  style={{
                    background: isSelected ? "#639922" : "#1e2230",
                    color: isSelected ? "white" : "#64748b",
                    border: isSelected ? "none" : "1px solid #2d3448",
                  }}
                >
                  {label}
                </span>

                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  {opt.imageData && (
                    <img
                      src={opt.imageData}
                      alt={`Option ${label}`}
                      draggable={false}
                      className="max-h-[120px] rounded-lg object-contain mb-1 self-start"
                    />
                  )}
                  {opt.text && (
                    <span
                      className="text-[14px] leading-snug whitespace-pre-wrap break-words"
                      style={{ color: isSelected ? "#c0dd97" : "#cbd5e1" }}
                    >
                      {opt.text}
                    </span>
                  )}
                </div>

                {/* radio indicator */}
                <span
                  className="flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center transition-all"
                  style={{
                    border: `2px solid ${isSelected ? "#639922" : "#3a4259"}`,
                    background: isSelected ? "#639922" : "transparent",
                  }}
                  aria-hidden
                >
                  {isSelected && (
                    <svg width="10" height="10" viewBox="0 0 20 20" fill="none" stroke="white" strokeWidth="3">
                      <path d="M4 10l4 4 8-8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
              </div>
            </button>
          );
        })}

        <div className="pt-1 h-8">
          {selected && (
            <button
              type="button"
              onClick={onClear}
              className="flex items-center gap-1.5 text-[12px] text-slate-500 hover:text-red-400 transition-colors"
            >
              <svg width="12" height="12" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
              </svg>
              Clear answer
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Results view ──────────────────────────────────────────────────────────────

function ResultsView({
  exam,
  result,
  onClose,
}: {
  exam: ExamData;
  result: ExamAttemptResult;
  onClose: () => void;
}) {
  const color = result.isPassed ? "#639922" : "#ef4444";
  const textColor = result.isPassed ? "#c0dd97" : "#f87171";

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-2xl mx-auto px-6 py-8">
        <div
          className="rounded-2xl border p-8 text-center mb-6"
          style={{
            background: result.isPassed ? "rgba(99,153,34,0.08)" : "rgba(239,68,68,0.08)",
            borderColor: result.isPassed ? "rgba(99,153,34,0.3)" : "rgba(239,68,68,0.3)",
          }}
        >
          <div className="flex justify-center mb-4">
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center"
              style={{ background: result.isPassed ? "rgba(99,153,34,0.15)" : "rgba(239,68,68,0.15)" }}
            >
              {result.isPassed ? (
                <svg width="36" height="36" viewBox="0 0 40 40" fill="none">
                  <path d="M8 20l8 8 16-16" stroke="#639922" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                <svg width="36" height="36" viewBox="0 0 40 40" fill="none">
                  <path d="M12 12l16 16M28 12L12 28" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" />
                </svg>
              )}
            </div>
          </div>

          <h2 className="text-[22px] font-bold mb-1" style={{ color: textColor }}>
            {result.isPassed ? "Congratulations!" : "Better luck next time"}
          </h2>
          <p className="text-slate-400 text-[13px] mb-5">
            {result.isPassed
              ? `You've successfully passed the ${exam.examType === "MOCK" ? "mock" : "final"} exam.`
              : `You needed ${exam.passingMarks} marks to pass.`}
          </p>

          <div className="flex justify-center mb-4">
            <div className="relative w-32 h-32">
              <svg width="128" height="128" viewBox="0 0 128 128">
                <circle cx="64" cy="64" r="54" stroke="#2d3448" strokeWidth="8" fill="none" />
                <circle
                  cx="64" cy="64" r="54"
                  stroke={color}
                  strokeWidth="8" fill="none"
                  strokeDasharray={`${2 * Math.PI * 54}`}
                  strokeDashoffset={`${2 * Math.PI * 54 * (1 - result.percentage / 100)}`}
                  strokeLinecap="round"
                  transform="rotate(-90 64 64)"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[24px] font-bold" style={{ color: textColor }}>
                  {Math.round(result.percentage)}%
                </span>
                <span className="text-[11px] text-slate-500">score</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 mt-2">
            {[
              { label: "Score", value: `${result.score}/${result.totalMarks}` },
              { label: "Unanswered", value: String(result.unanswered) },
              { label: "Result", value: result.isPassed ? "Pass" : "Fail" },
            ].map((stat) => (
              <div key={stat.label} className="bg-[#161b27] rounded-xl p-3 border border-[#2d3448]">
                <p className="text-[11px] text-slate-500">{stat.label}</p>
                <p className="text-[15px] font-bold text-slate-100 mt-0.5">{stat.value}</p>
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full py-3 bg-[#3b6d11] border border-[#639922] text-[#c0dd97] rounded-xl text-[14px] font-semibold hover:bg-[#27500a] transition-colors"
        >
          Back to course
        </button>
      </div>
    </div>
  );
}

// ─── Confirm submit modal ──────────────────────────────────────────────────────

function ConfirmSubmitModal({
  answered,
  total,
  onConfirm,
  onCancel,
  submitting,
}: {
  answered: number;
  total: number;
  onConfirm: () => void;
  onCancel: () => void;
  submitting: boolean;
}) {
  const unanswered = total - answered;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60">
      <div className="bg-[#161b27] border border-[#2d3448] rounded-2xl p-6 max-w-sm w-full mx-4">
        <h3 className="text-[16px] font-bold text-slate-100 mb-2">Submit exam?</h3>
        <p className="text-[13px] text-slate-400 mb-4">
          You have answered <span className="text-[#c0dd97] font-semibold">{answered}</span> of{" "}
          <span className="font-semibold text-slate-200">{total}</span> questions.
          {unanswered > 0 && (
            <span className="text-yellow-400">
              {" "}
              {unanswered} question{unanswered !== 1 ? "s" : ""} unanswered.
            </span>
          )}
        </p>
        <p className="text-[12px] text-slate-500 mb-5">Once submitted, you cannot change your answers.</p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            disabled={submitting}
            className="flex-1 py-2.5 border border-[#2d3448] rounded-xl text-[13px] text-slate-300 hover:bg-[#1e2230] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={submitting}
            className="flex-1 py-2.5 bg-[#3b6d11] border border-[#639922] text-[#c0dd97] rounded-xl text-[13px] font-semibold hover:bg-[#27500a] transition-colors"
          >
            {submitting ? (
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Submitting…
              </div>
            ) : (
              "Submit exam"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main ExamPlayer Component
// ─────────────────────────────────────────────────────────────────────────────

export default function ExamPlayer({
  exam,
  courseId, // kept so the parent page doesn't need to change
  onClose,
}: {
  exam: ExamData;
  courseId: string;
  onClose: () => void;
}) {
  const [phase, setPhase] = useState<"intro" | "exam" | "results">("intro");
  const [paper, setPaper] = useState<Paper | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(exam.duration * 60);
  const [starting, setStarting] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [result, setResult] = useState<ExamAttemptResult | null>(null);

  const allQuestions = paper?.questions ?? [];
  const currentQuestion = allQuestions[currentIdx] ?? null;
  const answeredCount = Object.keys(answers).length;

  // Always-fresh copies so the auto-submit from the timer never uses stale data
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const submittingRef = useRef(false);

  // ── Start: server builds THIS student's random paper ────────────────────────
  const handleStart = async () => {
    if (starting) return;
    setStarting(true);
    try {
      const res = await fetch(`/api/exams/${exam.id}/start`, {
        method: "POST",
        headers: authHeaders(),
      });
      const json = await res.json();
      if (!json.status || !json.data) throw new Error(json.message ?? "Could not start exam");

      const p = json.data as Paper;
      // Timer comes from the server clock, so a refresh cannot reset it
      const left = Math.max(0, Math.floor((new Date(p.endsAt).getTime() - Date.now()) / 1000));
      setPaper(p);
      setSecondsLeft(left);
      setCurrentIdx(0);
      setAnswers({});
      setPhase("exam");
    } catch (e: any) {
      toast.error(e.message ?? "Could not start exam");
    } finally {
      setStarting(false);
    }
  };

  // ── Submit: server scores it ─────────────────────────────────────────────────
  const handleSubmit = useCallback(async () => {
    if (!paper || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/exams/${exam.id}/attempts/${paper.attemptId}/submit`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          answers: Object.entries(answersRef.current).map(([questionId, optionId]) => ({
            questionId,
            optionId,
          })),
        }),
      });
      const json = await res.json();
      if (!json.status || !json.data) throw new Error(json.message ?? "Could not submit exam");

      setResult({
        score: json.data.score,
        totalMarks: json.data.totalMarks ?? exam.totalMarks,
        percentage: json.data.percentage,
        isPassed: json.data.isPassed,
        unanswered: json.data.unanswered ?? 0,
      });
      setPhase("results");
      setShowConfirm(false);
    } catch (e: any) {
      toast.error(e.message ?? "Could not submit exam");
      submittingRef.current = false; // let the student try again
    } finally {
      setSubmitting(false);
    }
  }, [paper, exam.id, exam.totalMarks]);

  const handleTimeUp = useCallback(() => {
    toast("⏰ Time's up! Submitting your exam…", { duration: 3000 });
    handleSubmit();
  }, [handleSubmit]);

  // ── Keyboard navigation ──────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (phase !== "exam") return;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        setCurrentIdx((p) => Math.min(p + 1, allQuestions.length - 1));
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        setCurrentIdx((p) => Math.max(p - 1, 0));
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [phase, allQuestions.length]);

  // ─────────────────────────────────────────────────────────────────────────────
  // INTRO SCREEN
  // ─────────────────────────────────────────────────────────────────────────────
  if (phase === "intro") {
    const blueprint = exam.blueprint ?? [];
    return (
      <div className="fixed inset-0 bg-[#0f1117] text-slate-200 flex flex-col z-50">
        <div className="flex items-center gap-4 px-4 h-14 bg-[#161b27] border-b border-[#1e2230] flex-shrink-0">
          <button onClick={onClose} className="text-slate-400 hover:text-slate-200 transition-colors">
            <BackIcon />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-[14px] font-semibold text-slate-100 truncate">
              {exam.examType === "MOCK" ? "Mock Exam" : "Final Exam"}
            </h1>
          </div>
          <button onClick={onClose} className="p-2 text-slate-500 hover:text-slate-200 hover:bg-[#1e2230] rounded-lg">
            <CloseIcon />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto flex items-center justify-center px-4 py-10">
          <div className="max-w-lg w-full">
            <div className="flex justify-center mb-6">
              <span
                className="text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wide"
                style={{
                  background: exam.examType === "MOCK" ? "rgba(99,153,34,0.15)" : "rgba(239,68,68,0.15)",
                  color: exam.examType === "MOCK" ? "#c0dd97" : "#f87171",
                  border: `1px solid ${exam.examType === "MOCK" ? "rgba(99,153,34,0.3)" : "rgba(239,68,68,0.3)"}`,
                }}
              >
                {exam.examType === "MOCK" ? "Mock Exam" : "Final Exam"}
              </span>
            </div>

            <h2 className="text-[24px] font-bold text-slate-100 text-center mb-2">{exam.title}</h2>
            {exam.description && (
              <p className="text-[13px] text-slate-400 text-center mb-6 leading-relaxed">{exam.description}</p>
            )}

            <div className="grid grid-cols-2 gap-3 mb-6">
              {[
                { icon: "ti-clock", label: "Duration", value: `${exam.duration} minutes` },
                { icon: "ti-award", label: "Total marks", value: `${exam.totalMarks} marks` },
                { icon: "ti-target", label: "Passing marks", value: `${exam.passingMarks} marks` },
                {
                  icon: "ti-repeat",
                  label: "Attempts allowed",
                  value: `${exam.maxAttempts}`,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-3 bg-[#161b27] border border-[#2d3448] rounded-xl p-3.5"
                >
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: "rgba(99,153,34,0.12)" }}
                  >
                    <i className={`ti ${item.icon}`} style={{ color: "#639922", fontSize: 18 }} aria-hidden />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500">{item.label}</p>
                    <p className="text-[13px] font-semibold text-slate-100">{item.value}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Paper blueprint */}
            {blueprint.length > 0 && (
              <div className="mb-6">
                <p className="text-[12px] font-semibold text-slate-400 mb-2 uppercase tracking-wide">
                  Your paper
                </p>
                <div className="space-y-2">
                  {blueprint.map((b) => (
                    <div
                      key={b.questionType}
                      className="flex items-center justify-between bg-[#161b27] border border-[#2d3448] rounded-xl px-4 py-2.5"
                    >
                      <p className="text-[13px] text-slate-200">
                        {TYPE_LABELS[b.questionType] ?? b.questionType}
                      </p>
                      <p className="text-[12px] font-semibold text-slate-300">{b.marks} marks</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-[#161b27] border border-[#2d3448] rounded-xl p-4 mb-6">
              <p className="text-[12px] font-semibold text-slate-400 uppercase tracking-wide mb-2">
                Instructions
              </p>
              <ul className="space-y-1.5">
                {[
                  "Once started, the timer cannot be paused.",
                  "Each student gets a different random set of questions.",
                  "Navigate questions using the sidebar or arrow buttons.",
                  `You can attempt this exam up to ${exam.maxAttempts} time${exam.maxAttempts !== 1 ? "s" : ""}.`,
                  "If you refresh, you return to the same paper with the same end time.",
                ].map((rule, i) => (
                  <li key={i} className="flex items-start gap-2 text-[12px] text-slate-400">
                    <span className="text-[#639922] mt-0.5 flex-shrink-0">•</span>
                    {rule}
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={handleStart}
              disabled={starting}
              className="w-full py-3.5 bg-[#3b6d11] border border-[#639922] text-[#c0dd97] rounded-xl text-[14px] font-bold hover:bg-[#27500a] disabled:opacity-60 transition-colors"
            >
              {starting ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Preparing your paper…
                </span>
              ) : (
                "Start exam"
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // RESULTS SCREEN
  // ─────────────────────────────────────────────────────────────────────────────
  if (phase === "results" && result) {
    return (
      <div className="fixed inset-0 bg-[#0f1117] text-slate-200 flex flex-col z-50">
        <div className="flex items-center gap-4 px-4 h-14 bg-[#161b27] border-b border-[#1e2230] flex-shrink-0">
          <h1 className="text-[14px] font-semibold text-slate-100 flex-1">Exam results</h1>
          <button onClick={onClose} className="p-2 text-slate-500 hover:text-slate-200 hover:bg-[#1e2230] rounded-lg">
            <CloseIcon />
          </button>
        </div>
        <ResultsView exam={exam} result={result} onClose={onClose} />
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // EXAM TAKING SCREEN
  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="fixed inset-0 bg-[#0f1117] text-slate-200 flex flex-col z-50 select-none">
      {showConfirm && (
        <ConfirmSubmitModal
          answered={answeredCount}
          total={allQuestions.length}
          onConfirm={handleSubmit}
          onCancel={() => setShowConfirm(false)}
          submitting={submitting}
        />
      )}

      <div className="flex items-center gap-4 px-4 h-14 bg-[#161b27] border-b border-[#1e2230] flex-shrink-0">
        <div className="flex-1 min-w-0">
          <h1 className="text-[14px] font-semibold text-slate-100 truncate">{exam.title}</h1>
          <p className="text-[11px] text-slate-500">
            {exam.examType === "MOCK" ? "Mock Exam" : "Final Exam"} • {allQuestions.length} questions •{" "}
            {exam.totalMarks} marks
          </p>
        </div>

        <ExamTimer totalSeconds={secondsLeft} fullSeconds={exam.duration * 60} onTimeUp={handleTimeUp} />

        <button
          onClick={() => setShowConfirm(true)}
          disabled={submitting}
          className="flex-shrink-0 flex items-center gap-2 px-4 py-2 bg-[#3b6d11] border border-[#639922] text-[#c0dd97] rounded-xl text-[12px] font-semibold hover:bg-[#27500a] disabled:opacity-50 transition-colors"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <i className="ti ti-send" style={{ fontSize: 14 }} aria-hidden />
          )}
          Submit
        </button>
      </div>

      <div className="flex flex-1 min-h-0">
        <QuestionNav
          questions={allQuestions}
          answers={answers}
          currentIdx={currentIdx}
          onJump={setCurrentIdx}
        />

        <div className="flex-1 flex flex-col min-w-0">
          {currentQuestion ? (
            <QuestionCard
              key={currentQuestion.id}
              question={currentQuestion}
              index={currentIdx}
              total={allQuestions.length}
              selected={answers[currentQuestion.id] ?? null}
              onSelect={(optId) => setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optId }))}
              onClear={() =>
                setAnswers((prev) => {
                  const next = { ...prev };
                  delete next[currentQuestion.id];
                  return next;
                })
              }
            />
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-500">No questions</div>
          )}

          <div className="flex-shrink-0 px-6 py-3 bg-[#161b27] border-t border-[#1e2230] flex items-center justify-between gap-3">
            <button
              onClick={() => setCurrentIdx((p) => Math.max(0, p - 1))}
              disabled={currentIdx === 0}
              className="flex items-center gap-2 px-4 py-2 border border-[#2d3448] bg-[#0f1117] text-slate-400 rounded-xl text-[12px] hover:bg-[#1e2230] hover:text-slate-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <BackIcon /> Previous
            </button>

            <div className="flex items-center gap-2 text-[12px] text-slate-500">
              <span className="text-slate-300 font-semibold">{currentIdx + 1}</span>
              <span>/</span>
              <span>{allQuestions.length}</span>
            </div>

            {currentIdx < allQuestions.length - 1 ? (
              <button
                onClick={() => setCurrentIdx((p) => Math.min(p + 1, allQuestions.length - 1))}
                className="flex items-center gap-2 px-4 py-2 bg-[#3b6d11] border border-[#639922] text-[#c0dd97] rounded-xl text-[12px] font-semibold hover:bg-[#27500a] transition-colors"
              >
                Next
                <svg width="12" height="12" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 4l8 6-8 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            ) : (
              <button
                onClick={() => setShowConfirm(true)}
                disabled={submitting}
                className="flex items-center gap-2 px-4 py-2 bg-[#3b6d11] border border-[#639922] text-[#c0dd97] rounded-xl text-[12px] font-semibold hover:bg-[#27500a] disabled:opacity-50 transition-colors"
              >
                <i className="ti ti-send" style={{ fontSize: 13 }} aria-hidden />
                Submit exam
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}