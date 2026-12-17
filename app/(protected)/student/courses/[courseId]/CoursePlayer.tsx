
"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import { ArrowLeft, ArrowRight, Check, ChevronDown, FileText, HelpCircle, ListTree, Loader2, Maximize, Play, X } from "lucide-react";
import { type ExamData } from "./ExamPlayer";

interface QuizOption { id: string; text?: string; inputMode?: string; imageData?: string; isCorrect?: boolean }
interface QuizQuestion {
  id: string; question: string; inputMode?: string; questionImage?: string; codeSnippet?: string;
  explanation?: string; points?: number; options?: QuizOption[];
}
interface LessonItem {
  id: string; title: string; duration: string; type: "video" | "doc" | "quiz"; fileUrl?: string | null;
  completed: boolean; active: boolean; quizId?: string | null; questions?: QuizQuestion[];
  passingMarks?: number; totalMarks?: number;
}
interface Section {
  id: number; moduleId: string; title: string; type: string; lessons: number; duration: string;
  completed: boolean; open: boolean; items: LessonItem[];
}
interface CourseData {
  id: string; title: string; description: string; author: string; authorTitle: string; totalLessons: number;
  completedLessons: number; duration: string; progress: number; thumbnail: string | null; category: string;
  sections: Section[];
}
type QuizAttempt = { score: number; isPassed: boolean; answers?: Record<string, string> };

const focus = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd166]";
const primary = `flex items-center justify-center gap-2 rounded-2xl bg-[#9ad35b] px-5 py-3 text-sm font-bold text-[#10210a] hover:bg-[#aee375] disabled:bg-[#252b3b] disabled:text-slate-500 disabled:cursor-not-allowed ${focus}`;
const quiet = `flex items-center gap-2 rounded-2xl border border-[#2d3448] px-4 py-3 text-sm text-slate-300 hover:bg-[#1e2230] disabled:opacity-30 ${focus}`;
const card = "rounded-2xl border border-[#2d3448] bg-[#161b27] p-3 sm:rounded-3xl sm:p-5";
const icons = { video: Play, doc: FileText, quiz: HelpCircle };

const api = async (body?: object, query = "") => {
  const res = await fetch(`/api/courses/progress${query}`, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.json();
};

// ── Quiz ────────────────────────────────────────────────────────────────────
function QuizView({ lesson, attempt, onSubmit }: {
  lesson: LessonItem; attempt?: QuizAttempt;
  onSubmit: (answers: Record<string, string>) => Promise<void>;
}) {
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [index, setIndex] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [review, setReview] = useState(false);

  const questions = lesson.questions ?? [];
  const points = (q: QuizQuestion) => q.points || 1;
  const total = questions.reduce((s, q) => s + points(q), 0);
  const answers = attempt?.answers ?? picked;
  const answered = questions.filter((q) => answers[q.id]).length;

  const media = (q: QuizQuestion) => (
    <>
      {q.questionImage && <img src={q.questionImage} alt="Question" className="mt-3 max-h-[300px] max-w-full rounded-xl" />}
      {q.codeSnippet && <pre className="mt-3 overflow-x-auto rounded-xl bg-[#0a0c12] p-4 text-xs">{q.codeSnippet}</pre>}
    </>
  );

  if (attempt) {
    const label = (o?: QuizOption) => (o ? o.text || "Image option" : "Not answered");
    return (
      <div className={card}>
        <div className="text-center">
          <p className={`text-5xl font-bold ${attempt.isPassed ? "text-[#9ad35b]" : "text-[#ffd166]"}`}>{attempt.score}/{total}</p>
          <p className="mt-2 font-semibold">{attempt.isPassed ? "🎉 You passed. Great work!" : "Good effort. See what to revise."}</p>
          <p className="mt-1 text-sm text-slate-400">
            Score {total ? Math.round((attempt.score / total) * 100) : 0}%, passing {lesson.passingMarks}%. Only one attempt is allowed.
          </p>
          <button onClick={() => setReview((r) => !r)} className={`${quiet} mx-auto mt-4`}>
            {review ? "Hide answers" : "Review answers"}
          </button>
        </div>
        {review && questions.map((q, i) => {
          const mine = q.options?.find((o) => o.id === answers[q.id]);
          const right = q.options?.find((o) => o.isCorrect);
          const ok = !!mine && mine.id === right?.id;
          return (
            <div key={q.id} className={`mt-4 rounded-xl border-l-4 bg-[#0f1117] p-4 text-sm ${ok ? "border-[#9ad35b]" : "border-red-400"}`}>
              <p className="font-semibold">{i + 1}. {q.question}</p>
              {media(q)}
              <p className={`mt-2 ${ok ? "text-[#9ad35b]" : "text-red-400"}`}>Your answer: {label(mine)} ({ok ? points(q) : 0}/{points(q)} pts)</p>
              {!ok && <p className="text-[#9ad35b]">Correct answer: {label(right)}</p>}
              {q.explanation && <p className="mt-2 text-slate-400">💡 {q.explanation}</p>}
            </div>
          );
        })}
      </div>
    );
  }

  const q = questions[index];
  if (!q) return <p className="text-sm text-slate-400">This quiz has no questions yet.</p>;

  const submit = async () => {
    setSubmitting(true);
    await onSubmit(picked);
    setSubmitting(false);
    setConfirming(false);
  };

  return (
    <div className={card}>
      <div className="flex flex-wrap gap-2">
        {questions.map((x, i) => (
          <button key={x.id} onClick={() => { setIndex(i); setConfirming(false); }} aria-label={`Question ${i + 1}`}
            className={`h-9 w-9 rounded-full text-xs font-bold ${picked[x.id] ? "bg-[#9ad35b] text-[#10210a]" : "bg-[#252b3b]"} ${i === index ? "ring-2 ring-[#ffd166]" : ""}`}>
            {i + 1}
          </button>
        ))}
      </div>
      {!(q.inputMode === "image" && q.questionImage) && <h3 className="mt-6 text-lg font-semibold">{q.question}</h3>}
      {media(q)}
      <div className="mt-4 grid gap-3">
        {q.options?.map((o) => (
          <button key={o.id} aria-pressed={picked[q.id] === o.id}
            onClick={() => { setPicked((p) => ({ ...p, [q.id]: o.id })); setConfirming(false); }}
            className={`flex min-w-0 items-center gap-3 break-words rounded-2xl border-2 p-3 sm:p-4 text-left text-sm ${picked[q.id] === o.id ? "border-[#9ad35b] bg-[#233019]" : "border-[#2d3448] hover:border-[#59647f]"} ${focus}`}>
            <Check size={16} className={picked[q.id] === o.id ? "text-[#9ad35b]" : "invisible"} />
            {o.inputMode === "image" && o.imageData
              ? <img src={o.imageData} alt="Answer option" className="max-h-[120px] min-w-0 max-w-full object-contain" />
              : o.text}
          </button>
        ))}
      </div>
      <p className="mt-5 text-xs text-[#ffd166]">{answered} of {questions.length} answered. You get one attempt.</p>
      <div className="mt-3 flex justify-between gap-3">
        <button onClick={() => { setIndex(index - 1); setConfirming(false); }} disabled={index === 0} className={quiet}>Back</button>
        {index < questions.length - 1 ? (
          <button onClick={() => setIndex(index + 1)} className={primary}>Next question</button>
        ) : (
          <button disabled={submitting || answered < questions.length} className={primary}
            onClick={() => (confirming ? submit() : setConfirming(true))}>
            {submitting && <Loader2 size={16} className="animate-spin" />}
            {submitting ? "Submitting" : confirming ? "Yes, submit my answers" : "Submit quiz"}
          </button>
        )}
      </div>
    </div>
  );
}

// ── Video ───────────────────────────────────────────────────────────────────
function embedUrl(url: string) {
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&?\s]+)/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}?autoplay=1`;
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}?autoplay=1`;
  const gm = url.match(/(?:play\.gumlet\.io\/embed\/|gumlet\.tv\/watch\/)([a-zA-Z0-9]+)/);
  if (gm) return `https://play.gumlet.io/embed/${gm[1]}?autoplay=1`;
  return null;
}

function VideoPlayer({ lesson, playing, done, onPlay, onDone }: {
  lesson: LessonItem; playing: boolean; done: boolean; onPlay: () => void; onDone: () => void;
}) {
  const fired = useRef(false);
  const url = lesson.fileUrl ?? "";
  const embed = embedUrl(url);
  const finish = () => {
    if (done || fired.current) return;
    fired.current = true;
    onDone();
  };

  return (
    <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-2xl bg-black sm:rounded-3xl">
      {!playing ? (
        <button onClick={onPlay} className={`flex flex-col items-center gap-3 rounded-2xl p-4 ${focus}`}>
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#9ad35b] text-[#10210a]"><Play fill="currentColor" /></span>
          <span className="text-sm text-slate-300">{done ? "Watch again" : "Start lesson"}</span>
        </button>
      ) : embed ? (
        <iframe src={embed} className="absolute inset-0 h-full w-full" allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          allowFullScreen referrerPolicy={url.includes("gumlet") ? "origin" : undefined}
          onLoad={() => setTimeout(finish, 30000)} />
      ) : /\.(mp4|webm|ogg)$/i.test(url) ? (
        <video src={url} controls autoPlay playsInline className="absolute inset-0 h-full w-full"
          onEnded={finish}
          onTimeUpdate={(e) => { if (e.currentTarget.currentTime / e.currentTarget.duration >= 0.9) finish(); }} />
      ) : (
        <p className="text-sm text-slate-400">This video is not available.</p>
      )}
    </div>
  );
}

// ── PDF ─────────────────────────────────────────────────────────────────────
function PDFView({ lesson }: { lesson: LessonItem }) {
  const [full, setFull] = useState(false);
  const raw = lesson.fileUrl;
  if (!raw) return <p className={`${card} text-center text-sm text-slate-400`}>No document available</p>;
  const url = /^(data:|http|\/)/.test(raw) ? raw : `data:application/pdf;base64,${raw}`;

  return (
    <div className={full ? "fixed inset-0 z-50 flex flex-col bg-[#0f1117] p-2" : ""}>
      <button onClick={() => setFull((f) => !f)} className={`${quiet} mb-2 self-end`}>
        <Maximize size={14} /> {full ? "Exit full screen" : "Full screen"}
      </button>
      <object data={`${url}#toolbar=0&navpanes=0`} type="application/pdf" title={lesson.title}
        className={`w-full rounded-2xl ${full ? "min-h-0 flex-1" : "h-[70dvh]"}`}>
        <p className="p-6 text-center text-sm text-slate-400">This device cannot show the PDF here. Please open it on a laptop or desktop.</p>
      </object>
    </div>
  );
}

// ── Main player ─────────────────────────────────────────────────────────────
export default function CoursePlayer({ courseData: course, mockExam, onStartExam, onClose }: {
  courseData: CourseData; mockExam?: ExamData; onStartExam?: () => void; onClose: () => void;
}) {
  const sections = course.sections ?? [];
  const lessons = sections.flatMap((s) => s.items);

  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [watched, setWatched] = useState<Set<string>>(new Set());
  const [attempts, setAttempts] = useState<Map<string, QuizAttempt>>(new Map());
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<LessonItem | null>(lessons.find((l) => l.active) ?? lessons[0] ?? null);
  const [playing, setPlaying] = useState(false);
  const [menu, setMenu] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const started = useRef(false);

  // Sidebar is open on large screens and closed on phones and tablets, also after rotate or resize
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const sync = () => setMenu(desktop.matches);
    sync();
    desktop.addEventListener("change", sync);
    return () => desktop.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const json = await api(undefined, `?courseId=${course.id}`);
        if (!json.status || !json.data) return;
        const map = new Map<string, QuizAttempt>();
        json.data.quizAttempts?.forEach((a: any) => {
          const v = { score: a.score, isPassed: a.isPassed, answers: a.answers ?? {} };
          if (a.quizId) map.set(a.quizId, v);
          if (a.moduleId) map.set(a.moduleId, v);
        });
        setAttempts(map);
        const ids: string[] = json.data.completedLessonIds || [];
        const quizzes = lessons.filter((l) => l.type === "quiz" && l.quizId && map.has(l.quizId)).map((l) => l.id);
        setCompleted(new Set([...ids, ...quizzes]));
        setWatched(new Set(ids));
        if (json.data.enrollment?.status === "Pending" && !started.current) {
          started.current = true;
          await api({ courseId: course.id, action: "start" });
          toast.success("Course started! Good luck with your learning.");
        }
      } catch (error) {
        console.error("Failed to load progress:", error);
        toast.error("Failed to load your progress");
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course.id]);

  const idx = lessons.findIndex((l) => l.id === active?.id);
  const prev = idx > 0 ? lessons[idx - 1] : null;
  const next = idx < lessons.length - 1 ? lessons[idx + 1] : null;
  const section = sections.find((s) => s.items.some((i) => i.id === active?.id));
  const isDone = !!active && completed.has(active.id);
  const locked = !!section && section.items.slice(0, section.items.findIndex((i) => i.id === active?.id)).some((i) => !completed.has(i.id));
  const doneCount = lessons.filter((l) => completed.has(l.id)).length;
  const percent = lessons.length ? Math.round((doneCount / lessons.length) * 100) : 0;
  const left = lessons.length - doneCount;

  const go = (lesson: LessonItem) => { setActive(lesson); setPlaying(false); };

  const select = (lesson: LessonItem) => {
    const before = lessons[lessons.findIndex((l) => l.id === lesson.id) - 1];
    if (lesson.type === "video" && before?.type === "video" && !completed.has(before.id)) {
      toast.error("Please complete the previous video lesson first");
      return;
    }
    const items = sections.find((s) => s.items.some((i) => i.id === lesson.id))?.items ?? [];
    const inSection = items[items.findIndex((i) => i.id === lesson.id) - 1];
    if (lesson.type === "quiz" && inSection && !completed.has(inSection.id)) {
      toast.error("Please complete all previous lessons in this section first");
      return;
    }
    go(lesson);
    if (window.innerWidth < 1024) setMenu(false);
  };

  const complete = async (lesson: LessonItem) => {
    if (completed.has(lesson.id)) return;
    if (lesson.type === "video" && !watched.has(lesson.id)) {
      toast.error("Please watch the video before marking it complete");
      return;
    }
    try {
      const json = await api({ courseId: course.id, lessonId: lesson.id, action: "complete_lesson" });
      if (!json.status) {
        toast.error(json.message || "Failed to complete lesson");
        return;
      }
      setCompleted((p) => new Set(p).add(lesson.id));
      toast.success("Lesson completed! 🎉");
      if (json.progress?.courseCompleted) toast.success("Congratulations! You've completed the course! 🎓");
      if (json.certificateError) toast.error(json.certificateError);
    } catch (error) {
      console.error("Failed to complete lesson:", error);
      toast.error("Could not mark lesson as complete");
    }
  };

  const submitQuiz = async (lesson: LessonItem, answers: Record<string, string>) => {
    const quizId = lesson.quizId;
    if (!quizId) return;
    try {
      const json = await api({ courseId: course.id, quizId, answers, action: "submit_quiz" });
      if (!json.status) {
        toast.error(json.message || "Failed to submit quiz");
        return;
      }
      const qs = lesson.questions ?? [];
      const score = qs.reduce((s, q) => s + (q.options?.find((o) => o.isCorrect)?.id === answers[q.id] ? q.points || 1 : 0), 0);
      const total = qs.reduce((s, q) => s + (q.points || 1), 0);
      const result = {
        score: json.score ?? score,
        isPassed: json.isPassed ?? (score / total) * 100 >= (lesson.passingMarks || 0),
        answers: json.answers ?? answers,
      };
      setAttempts((p) => new Map(p).set(quizId, result));
      setCompleted((p) => new Set(p).add(lesson.id));
      toast.success(json.message);
      if (json.certificateIssued) toast.success("Congratulations! You've completed the course! 🎓");
      if (json.certificateError) toast.error(json.certificateError);
    } catch (error) {
      console.error("Failed to submit quiz:", error);
      toast.error("Could not submit quiz");
    }
  };

  const play = () => {
    if (!active) return;
    if (locked) {
      toast.error("Please complete all previous lessons in this section first");
      return;
    }
    setWatched((p) => new Set(p).add(active.id));
    setPlaying(true);
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f1117]">
        <Loader2 className="h-10 w-10 animate-spin text-[#9ad35b]" />
      </div>
    );
  }
const examCount = 0;

  const hint = isDone ? (next ? `Nice one! Up next: ${next.title}` : "You reached the final lesson")
    : locked ? "Finish the earlier lessons to unlock this one"
    : active?.type === "quiz" ? "Submit the quiz to finish this step"
    : active?.type === "video" && !watched.has(active.id) ? "Press play to start the video"
    : "Finished? Mark it complete";

  return createPortal(
    <div className="fixed inset-x-0 top-0 z-[9000] flex h-[100dvh] flex-col overflow-hidden bg-[#0f1117] text-slate-200">
      <header className="shrink-0 border-b border-[#252b3b] bg-[#161b27] px-3 py-2 sm:px-4 sm:py-3">
        <div className="flex items-center gap-2 sm:gap-3">
          <button onClick={onClose} aria-label="Leave course" className={`rounded-xl p-2 ${focus}`}><ArrowLeft size={18} /></button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[15px] font-bold">{course.title}</h1>
            <p className="text-xs text-[#ffd166]">
              {lessons.length > 0 && left === 0 ? "Course complete. Brilliant work!" : `${percent}% done, ${left} to go. Keep going!`}
            </p>
          </div>
          <button onClick={() => setMenu((m) => !m)} className={quiet}><ListTree size={16} /> <span className="hidden sm:inline">Lessons</span></button>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#2d3448]" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-[#9ad35b] transition-all duration-500" style={{ width: `${percent}%` }} />
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {menu && <div onClick={() => setMenu(false)} className="fixed inset-0 z-20 bg-black/70 lg:hidden" />}
        {menu && (
          <aside className="fixed inset-y-0 left-0 z-30 flex w-[85vw] max-w-[320px] flex-col border-r border-[#252b3b] bg-[#161b27] lg:static lg:z-auto lg:shrink-0">
            <div className="flex items-center justify-between p-4">
              <h2 className="text-sm font-bold">Your learning path</h2>
              <button onClick={() => setMenu(false)} aria-label="Close lessons" className={focus}><X size={16} /></button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              {sections.map((s) => {
                const open = expanded[s.moduleId] ?? s.moduleId === section?.moduleId;
                return (
                  <section key={s.moduleId} className="mb-2">
                    <button aria-expanded={open} onClick={() => setExpanded((p) => ({ ...p, [s.moduleId]: !open }))}
                      className={`flex w-full items-center gap-2 rounded-xl bg-[#1e2433] p-3 text-left ${focus}`}>
                      <span className="min-w-0 flex-1 break-words text-[13px] font-semibold">{s.title}</span>
                      <span className="text-xs text-slate-400">{s.items.filter((i) => completed.has(i.id)).length}/{s.items.length}</span>
                      <ChevronDown size={14} className={open ? "rotate-180" : ""} />
                    </button>
                    {open && s.items.map((item, n) => {
                      const done = completed.has(item.id);
                      const current = item.id === active?.id;
                      const Icon = done ? Check : icons[item.type];
                      return (
                        <div key={item.id} className="relative">
                          {n < s.items.length - 1 && <span className={`absolute -bottom-2 left-[23px] top-9 w-0.5 ${done ? "bg-[#9ad35b]" : "bg-[#2d3448]"}`} />}
                          <button onClick={() => select(item)} aria-current={current ? "step" : undefined}
                            className={`flex w-full gap-3 rounded-xl p-2 text-left hover:bg-[#1e2433] ${current ? "bg-[#233019]" : ""} ${focus}`}>
                            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${done ? "border-[#9ad35b] bg-[#9ad35b] text-[#10210a]" : current ? "border-[#ffd166] text-[#ffd166]" : "border-[#3a4256] text-slate-400"}`}>
                              <Icon size={14} />
                            </span>
                            <span className="min-w-0 break-words">
                              <span className="block text-[13px]">{item.title}</span>
                              <span className="text-[11px] text-slate-500">{current ? "You are here" : item.duration}</span>
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </section>
                );
              })}
              {mockExam && onStartExam && (
                <button onClick={onStartExam} className={`mt-2 w-full rounded-2xl border border-[#9ad35b] bg-[#233019] p-4 text-left ${focus}`}>
                  <span className="block text-sm font-bold">🏁 {mockExam.title}</span>
                  <span className="text-xs text-slate-400">Mock exam: {mockExam.duration} min, {examCount} questions, pass {mockExam.passingMarks}</span>
                </button>
              )}
            </div>
          </aside>
        )}

        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overflow-x-hidden">
          <div className="mx-auto w-full max-w-4xl break-words p-3 sm:p-6">
            <p className="text-xs text-slate-500">{section?.title}</p>
            <h2 className="mb-4 text-lg font-bold sm:text-xl">{active?.title ?? "Select a lesson"}</h2>
            {active?.type === "quiz" ? (
              <QuizView key={active.id} lesson={active} attempt={active.quizId ? attempts.get(active.quizId) : undefined}
                onSubmit={(answers) => submitQuiz(active, answers)} />
            ) : active?.type === "doc" ? (
              <PDFView key={active.id} lesson={active} />
            ) : active ? (
              <VideoPlayer key={active.id} lesson={active} playing={playing} done={isDone} onPlay={play} onDone={() => complete({ ...active })} />
            ) : null}

            <p className="mt-6 text-sm leading-relaxed text-slate-400">{course.description}</p>
            {course.author && (
              <p className="mt-3 text-sm">Taught by <b>{course.author}</b>{course.authorTitle && `, ${course.authorTitle}`}</p>
            )}
          </div>

          <div className="sticky bottom-0 mt-auto flex shrink-0 flex-wrap items-center gap-2 border-t border-[#252b3b] bg-[#161b27] px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] sm:flex-nowrap sm:gap-3 sm:px-4 sm:pt-3">
            <button onClick={() => prev && go(prev)} disabled={!prev} aria-label="Previous lesson" className={quiet}><ArrowLeft size={16} /></button>
            <p className="order-first w-full min-w-0 truncate text-center text-xs sm:order-none sm:flex-1 sm:text-left sm:text-[13px]">{hint}</p>
            {isDone ? (
              <button onClick={() => next && go(next)} disabled={!next} className={`${primary} flex-1 sm:flex-none`}>Next lesson <ArrowRight size={16} /></button>
            ) : (
              <button className={`${primary} flex-1 sm:flex-none`} onClick={() => active && complete(active)}
                disabled={!active || locked || active.type === "quiz" || (active.type === "video" && !watched.has(active.id))}>
                <Check size={16} /> Mark complete
              </button>
            )}
          </div>
        </main>
      </div>
    </div>,
    document.body
  );
}