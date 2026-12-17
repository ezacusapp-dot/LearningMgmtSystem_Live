"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutGrid,
  ImagePlus,
  Type,
  AlignLeft,
  MousePointerClick,
  BarChart2,
  Palette,
  Hash,
  Save,
  Eraser,
  Pencil,
  Eye,
  EyeOff,
  Trash2,
} from "lucide-react";

// const EMPTY = { tab: "", title: "", level: "Beginner", text: "", bg: "#ffffff", fg: "#49205E", order: 1, visible: true };
const EMPTY = {
  id: null,
  photo: "",
  tab: "",
  title: "",
  level: "Beginner",
  text: "",
  bg: "#ffffff",
  fg: "#49205E",
  order: 1,
  visible: true,
};
interface HeroCard {
  id: number;
  photo: string;
  tab: string;
  title: string;
  level: string;
  text: string;
  bg: string;
  fg: string;
  order: number;
  visible: boolean;
}

interface HeroCardForm {
  id: number | null;
  photo: string;
  tab: string;
  title: string;
  level: string;
  text: string;
  bg: string;
  fg: string;
  order: number;
  visible: boolean;
}

const input =
  "w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-lime-500";
const label = "mb-2 flex items-center gap-2 text-sm font-medium text-slate-300";
const primary =
  "flex items-center gap-2 rounded-xl bg-lime-700 px-5 py-2 font-medium text-white transition hover:bg-lime-600 disabled:opacity-50";
const secondary =
  "flex items-center gap-1.5 rounded-xl border border-slate-700 px-3.5 py-2 text-sm text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:opacity-50";

export default function HeroCardsAdmin() {

const [cards, setCards] = useState<HeroCard[]>([]);
const [form, setForm] = useState<HeroCardForm>(EMPTY);
const [file, setFile] = useState<File | null>(null);

  const [preview, setPreview] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [round, setRound] = useState(0); // clears the file input

  useEffect(() => {
    if (!file) return setPreview("");
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const api = async (url, options = {}) => {
    const res = await fetch(url, { cache: "no-store", ...options });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Request failed.");
    return data;
  };

  const run = async (task, done) => {
    setBusy(true);
    setMessage("");
    try {
      await task();
      setCards(await api("/api/hero-cards?all=1"));
      setMessage(done);
    } catch (e) {
      setMessage(e.message);
    }
    setBusy(false);
  };

  useEffect(() => {
    run(async () => {}, "");
  }, []);

  const reset = () => {
    setForm({ ...EMPTY, order: cards.length + 1 });
    setFile(null);
    setRound((r) => r + 1);
  };

const body = (card: HeroCardForm, image: File | null = null) => {
  const data = new FormData();

  Object.keys(EMPTY).forEach((key) => {
    if (key !== "id" && key !== "photo") {
      data.append(
        key,
        String(card[key as keyof HeroCardForm])
      );
    }
  });

  if (image) {
    data.append("image", image);
  }

  return data;
};

const save = (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();

  run(async () => {
    await api(
      form.id
        ? `/api/hero-cards/${form.id}`
        : "/api/hero-cards",
      {
        method: form.id ? "PUT" : "POST",
        body: body(form, file),
      }
    );

    reset();
  }, form.id ? "Card updated." : "Card added.");
};

  const toggle = (c) =>
    run(() => api(`/api/hero-cards/${c.id}`, { method: "PUT", body: body({ ...c, visible: !c.visible }) }), c.visible ? "Card hidden." : "Card shown.");

  const remove = (c) => {
    if (!window.confirm(`Delete "${c.title}"?`)) return;
    run(async () => {
      await api(`/api/hero-cards/${c.id}`, { method: "DELETE" });
      if (form.id === c.id) reset();
    }, "Card deleted.");
  };

  const field = (name, text, Icon, props = {}) => (
    <div>
      <label className={label}>
        <Icon size={14} />
        {text}
      </label>
      <input className={input} value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} {...props} />
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 p-5 text-slate-200">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-lime-700/20 text-lime-400">
            <LayoutGrid size={20} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Hero cards</h1>
            <p className="text-sm text-slate-400">Manage the cards shown in the website hero</p>
          </div>
        </div>

        <p role="status" className="mt-3 min-h-6 text-sm font-medium text-lime-400">
          {message}
        </p>

        <div className="mt-2 grid gap-6 md:grid-cols-[360px_1fr]">
          {/* Form */}
          <form onSubmit={save} className="space-y-4 self-start rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
            <h2 className="border-b border-slate-700 pb-3 text-lg font-bold text-white">{form.id ? "Edit card" : "Add card"}</h2>

            <div>
              <label className={label}>
                <ImagePlus size={14} />
                Image (JPG, PNG or WebP, up to 4 MB)
              </label>
              <input
                key={round}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                required={!form.id}
                className={`${input} text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-lime-700 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-white hover:file:bg-lime-600`}
                onChange={(e) => setFile(e.target.files[0] || null)}
              />
            </div>

            {(preview || form.photo) && (
              <img src={preview || form.photo} alt="Preview" className="aspect-video w-full rounded-xl border border-slate-700 object-cover" />
            )}

            {field("title", "Card heading", Type, { required: true, maxLength: 30, placeholder: "Web Dev" })}

            <div>
              <label className={label}>
                <AlignLeft size={14} />
                Card description
              </label>
              <textarea
                required
                maxLength={120}
                rows={3}
                className={input}
                placeholder="Short description"
                value={form.text}
                onChange={(e) => setForm({ ...form, text: e.target.value })}
              />
            </div>

            {field("tab", "Bottom button name", MousePointerClick, { required: true, maxLength: 14, placeholder: "Web" })}
            {field("level", "Level", BarChart2, { maxLength: 30 })}

            <div className="grid grid-cols-3 gap-3">
              {field("bg", "Card color", Palette, { type: "color", className: `${input} h-12 cursor-pointer !p-1.5` })}
              {field("fg", "Text color", Palette, { type: "color", className: `${input} h-12 cursor-pointer !p-1.5` })}
              {field("order", "Position", Hash, { type: "number", min: 1 })}
            </div>

            {/* Toggle */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setForm({ ...form, visible: !form.visible })}
                className={`relative h-7 w-14 rounded-full transition ${form.visible ? "bg-lime-600" : "bg-slate-700"}`}
              >
                <motion.div
                  animate={{ x: form.visible ? 28 : 3 }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  className="absolute top-1 h-5 w-5 rounded-full bg-white"
                />
              </button>
              <span className="text-sm text-slate-300">
                Card is <strong>{form.visible ? "Visible" : "Hidden"}</strong> on website
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-700 pt-4">
              <button type="button" onClick={reset} className="flex items-center gap-2 rounded-xl border border-slate-700 px-5 py-2 text-slate-300 transition hover:bg-slate-800">
                <Eraser size={16} />
                Clear
              </button>
              <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} disabled={busy} className={primary}>
                <Save size={16} />
                {form.id ? "Save changes" : "Add card"}
              </motion.button>
            </div>
          </form>

          {/* List */}
          <ul className="space-y-3 self-start">
            {cards.length === 0 && (
              <li className="rounded-2xl border border-dashed border-slate-700 bg-slate-900 p-6 text-center text-slate-400">
                No cards yet. Add your first card with the form.
              </li>
            )}
            <AnimatePresence initial={false}>
              {cards.map((c) => (
                <motion.li
                  key={c.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.2 }}
                  className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-700 bg-slate-900 p-3"
                >
                  <img src={c.photo} alt="" className={`h-16 w-16 rounded-xl border border-slate-700 object-cover ${c.visible ? "" : "opacity-50"}`} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-bold text-white">
                      {c.title}
                      {!c.visible && <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-400">Hidden</span>}
                    </p>
                    <p className="text-sm text-slate-300">{c.text}</p>
                    <p className="mt-1 text-sm text-slate-500">
                      Button: <span className="text-lime-400">{c.tab}</span> · Position {c.order}
                    </p>
                  </div>
                  <div className="flex gap-2">
                   <button
  onClick={() => {
    setForm({
      ...c,
      id: c.id,
    });

    setFile(null);
    setRound((r) => r + 1);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }}
  className={secondary}
>
  <Pencil size={14} />
  Edit
</button>
                    <button disabled={busy} onClick={() => toggle(c)} className={secondary}>
                      {c.visible ? <EyeOff size={14} /> : <Eye size={14} />}
                      {c.visible ? "Hide" : "Show"}
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => remove(c)}
                      className="flex items-center gap-1.5 rounded-xl border border-red-500/40 px-3.5 py-2 text-sm text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      </div>
    </div>
  );
}
