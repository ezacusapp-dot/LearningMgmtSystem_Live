'use client';
import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';

const SECTIONS = [
  { name: 'Interest', from: 1, to: 8 },
  { name: 'Game Development', from: 9, to: 11 },
  { name: 'App Development', from: 12, to: 14 },
  { name: 'Web Development', from: 15, to: 17 },
  { name: 'Python Development', from: 18, to: 20 },
];
type Question = { slot: number; text: string; options: string[]; answer: number | null };
const card = 'rounded-2xl border border-white/10 bg-white/5 p-5';
const field = 'w-full rounded-xl border border-white/20 bg-[#14121f] px-3 py-2.5 text-white placeholder:text-gray-500 outline-none focus:border-violet-400';
const primary = 'inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 px-5 py-2.5 font-bold text-white disabled:opacity-40';
const API = '/api/mock-questions';

export default function MockTestMaster() {
  const [list, setList] = useState<Question[]>([]);
  const [form, setForm] = useState<Question | null>(null);
  const [msg, setMsg] = useState('Loading questions…');

  const call = async (url: string, init?: RequestInit) => {
    try {
      const json = await (await fetch(url, init)).json();
      if (!json.status) throw new Error(json.message);
      return json;
    } catch (e: any) {
      setMsg(e.message || 'Could not reach the server');
      return null;
    }
  };
  const load = async (done = '') => {
    const json = await call(API);
    if (json) { setList(json.data); setMsg(done); }
  };
  useEffect(() => { load(); }, []);

  const emptySlot = (s: (typeof SECTIONS)[number]) => {
    for (let n = s.from; n <= s.to; n++) if (!list.some((q) => q.slot === n)) return n;
  };
  const add = (s: (typeof SECTIONS)[number]) => {
    setMsg('');
    setForm({ slot: emptySlot(s)!, text: '', options: ['', '', '', ''], answer: null });
  };
  const save = async () => {
    const json = await call(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    if (json) { setForm(null); await load('Question saved'); }
  };
  const remove = async (slot: number) => {
    if (await call(`${API}?slot=${slot}`, { method: 'DELETE' })) { setForm(null); await load('Question deleted'); }
  };

  const editor = form && (
    <div className="space-y-3 rounded-xl border border-violet-400/60 p-4">
      <p className="font-bold">Question {form.slot}</p>
      <textarea rows={2} autoFocus placeholder="Write the question" className={field} value={form.text}
        onChange={(e) => setForm({ ...form, text: e.target.value })} />
      {form.options.map((o, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="w-4 font-bold">{'ABCD'[i]}</span>
          <input placeholder={`Option ${'ABCD'[i]}`} className={field} value={o}
            onChange={(e) => setForm({ ...form, options: form.options.map((v, k) => (k === i ? e.target.value : v)) })} />
          {form.slot > 8 && (
            <label className="flex shrink-0 items-center gap-1.5 text-sm">
              <input type="radio" name="answer" checked={form.answer === i} onChange={() => setForm({ ...form, answer: i })} />
              Correct answer
            </label>
          )}
        </div>
      ))}
      {form.slot <= 8 && <p className="text-sm text-gray-400">No correct answer here. Write A for game, B for app, C for web, D for Python.</p>}
      <div className="flex gap-3">
        <button className={primary} onClick={save}>Save question</button>
        <button className="px-4 text-gray-300" onClick={() => setForm(null)}>Cancel</button>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-4 p-4 sm:p-6 text-gray-100">
      <h1 className="text-2xl font-bold">Mock Test Master</h1>
      <p className="text-gray-400">{list.length} of 20 questions added, 1 mark each</p>
      <p role="status" className="font-semibold text-pink-300">{msg}</p>
      {SECTIONS.map((s) => {
        const rows = list.filter((q) => q.slot >= s.from && q.slot <= s.to).sort((a, b) => a.slot - b.slot);
        const adding = form && form.slot >= s.from && form.slot <= s.to && !list.some((q) => q.slot === form.slot);
        return (
          <section key={s.name} className={`${card} space-y-3`}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-bold">{s.name} ({rows.length}/{s.to - s.from + 1})</h2>
              <button className={primary} disabled={!emptySlot(s)} onClick={() => add(s)}><Plus size={16} /> Add question</button>
            </div>
            {rows.map((q) => form?.slot === q.slot ? <div key={q.slot}>{editor}</div> : (
              <div key={q.slot} className="flex items-start gap-3 rounded-xl bg-white/5 p-3">
                <div className="flex-1">
                  <p>{q.slot}. {q.text}</p>
                  {q.answer !== null && <p className="text-sm text-emerald-300">Answer: {q.options[q.answer]}</p>}
                </div>
                <button aria-label={`Edit question ${q.slot}`} onClick={() => setForm(q)}><Pencil size={16} /></button>
                <button aria-label={`Delete question ${q.slot}`} onClick={() => remove(q.slot)} className="text-red-400"><Trash2 size={16} /></button>
              </div>
            ))}
            {adding && editor}
          </section>
        );
      })}
    </div>
  );
}