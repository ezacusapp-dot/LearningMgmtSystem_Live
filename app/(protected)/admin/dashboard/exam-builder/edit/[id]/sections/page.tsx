
// src/app/admin/dashboard/exam-builder/edit/[id]/sections/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { examsApi } from "app/api/exams/exams";

type Difficulty = "Easy" | "Medium" | "Difficult" | "Challenging";
type QuestionType = "Conceptual" | "Prediction" | "Debugging" | "ProblemSolving";

interface Section {
  key: string;                 // local React key
  serverId?: string;           // real DB id (undefined for new sections)
  title: string;
  description: string;
  order: number;
  difficulty: Difficulty;
  questionType: QuestionType;
}

const DIFFICULTIES: Difficulty[] = ["Easy", "Medium", "Difficult", "Challenging"];
const QUESTION_TYPES: QuestionType[] = ["Conceptual", "Prediction", "Debugging", "ProblemSolving"];

let seq = 0;
const newKey = () => `sec_${Date.now()}_${seq++}`;

export default function EditSectionsBuilderPage() {
  const router = useRouter();
  const params = useParams();
  const examId = params?.id as string;
  const backUrl = `/admin/dashboard/exam-builder/edit/${examId}`;
  const questionsUrl = `${backUrl}/questions`;

  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!examId) return;
    (async () => {
      setLoading(true);
      try {
        const res = await examsApi.getById(examId);
        if (!res.status || !res.data) { setNotFound(true); return; }
        const dbSections = res.data.sections ?? [];
        setSections(
          dbSections.map((s: any, i: number) => ({
            key: newKey(),
            serverId: s.id,
            title: s.title ?? "",
            description: s.description ?? "",
            order: s.order ?? i,
            difficulty: (s.difficulty ?? "Medium") as Difficulty,
            questionType: (s.questionType ?? "Conceptual") as QuestionType,
          }))
        );
      } catch (error) {
        console.error("Failed to load sections:", error);
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    })();
  }, [examId]);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(""), 3200); };

  const updateSection = (index: number, field: keyof Section, value: any) => {
    setSections((prev) => prev.map((s, i) => (i === index ? { ...s, [field]: value } : s)));
  };

  const addSection = () => {
    setSections((prev) => [
      ...prev,
      {
        key: newKey(),
        title: `Section ${String.fromCharCode(65 + prev.length)}`,
        description: "",
        order: prev.length,
        difficulty: "Medium",
        questionType: "Conceptual",
      },
    ]);
  };

  const removeSection = (index: number) => {
    const s = sections[index];
    if (s.serverId && !confirm(`Remove "${s.title || "this section"}"? Its questions will no longer belong to a section.`)) return;
    setSections((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (sections.some((s) => !s.title.trim())) { showToast("Every section needs a title"); return; }
    setSaving(true);
    try {
      // Metadata only (same as create). Existing sections keep their id so their questions stay attached.
      const payload = sections.map((s, i) => ({
        id: s.serverId,
        title: s.title.trim(),
        description: s.description,
        order: i,
        difficulty: s.difficulty,
        questionType: s.questionType,
      }));
      const response = await examsApi.updateSections(examId, payload as any);
      if (response.status) {
        router.push(questionsUrl);
      } else {
        showToast(response.message || "Failed to save sections");
      }
    } catch (error) {
      console.error("Save sections error:", error);
      showToast("An error occurred while saving sections");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0c12] text-white flex items-center justify-center">
        <p className="text-slate-500 text-sm">Loading sections...</p>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen bg-[#0a0c12] text-white flex flex-col items-center justify-center gap-4">
        <p className="text-slate-400 text-sm">Exam not found.</p>
        <button onClick={() => router.push("/admin/dashboard/exam-builder")} className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-semibold">Back to Exams</button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0c12] text-white font-sans">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-violet-600/8 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 right-1/4 w-80 h-80 bg-indigo-600/6 rounded-full blur-3xl" />
      </div>
      <div className="relative max-w-4xl mx-auto px-6 py-10">
        <div className="flex items-center gap-4 mb-8">
          <button onClick={() => router.push(backUrl)} className="p-2 rounded-lg hover:bg-white/10 transition-colors">
            <span className="text-2xl">←</span>
          </button>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">Edit Exam Sections</h1>
            <p className="text-slate-500 text-sm mt-1">Rename, add or remove sections. You edit the questions on the next step.</p>
          </div>
        </div>

        <div className="space-y-4">
          {sections.map((section, idx) => (
            <div key={section.key} className="bg-[#0f1117]/80 border border-white/8 rounded-2xl backdrop-blur-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-white/8 bg-white/[0.02] flex items-center justify-between">
                <h3 className="font-bold text-white">
                  Section {String.fromCharCode(65 + idx)}
                  {!section.serverId && <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">New</span>}
                </h3>
                <button onClick={() => removeSection(idx)} className="text-red-400 hover:text-red-300 text-sm">Remove</button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Section Title</label>
                  <input type="text" value={section.title} onChange={(e) => updateSection(idx, "title", e.target.value)} className="w-full mt-1 bg-[#0a0c12] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500" />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Description</label>
                  <input type="text" value={section.description} onChange={(e) => updateSection(idx, "description", e.target.value)} className="w-full mt-1 bg-[#0a0c12] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Difficulty</label>
                    <select value={section.difficulty} onChange={(e) => updateSection(idx, "difficulty", e.target.value as Difficulty)} className="w-full mt-1 bg-[#0a0c12] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500">
                      {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Question Type</label>
                    <select value={section.questionType} onChange={(e) => updateSection(idx, "questionType", e.target.value as QuestionType)} className="w-full mt-1 bg-[#0a0c12] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500">
                      {QUESTION_TYPES.map((q) => <option key={q} value={q}>{q}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          ))}
          {sections.length === 0 && (
            <div className="text-center text-sm text-slate-500 py-8 border border-dashed border-white/10 rounded-2xl">
              This exam has no sections. Add one, or continue to the question pool without sections.
            </div>
          )}
        </div>

        <button onClick={addSection} className="w-full mt-4 py-3 border-2 border-dashed border-violet-500/30 rounded-xl text-violet-400 hover:border-violet-500/60 hover:bg-violet-500/10 transition-all">
          + Add Section
        </button>

        <div className="mt-6 flex gap-3">
          <button onClick={() => router.push(questionsUrl)} className="flex-1 py-3 rounded-xl border border-white/10 text-slate-400 hover:bg-white/5 transition-all">
            Skip (Edit Questions Only)
          </button>
          <button onClick={handleSave} disabled={saving} className="flex-1 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed">
            {saving ? "Saving..." : "Save Sections & Continue →"}
          </button>
        </div>
      </div>
      {toast && <div className="fixed top-5 right-5 bg-[#0f1117] border border-violet-500/40 rounded-lg px-4 py-2 text-violet-400 text-sm shadow-lg z-50 max-w-sm">{toast}</div>}
    </div>
  );
}