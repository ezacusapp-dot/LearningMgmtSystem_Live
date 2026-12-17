'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Baloo_2 } from 'next/font/google';
import { sectionName } from '@/lib/mock-test';

const font = Baloo_2({ subsets: ['latin'] });

const main = `${font.className} min-h-screen bg-[#49205E] p-4 sm:p-8 flex items-center justify-center`;
const sheet = 'w-full max-w-2xl bg-white text-gray-900 rounded-3xl p-5 sm:p-10 border-b-8 border-[#D9E254]';
const focus = 'focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#BC579E]';
const btn = `px-6 py-3 rounded-full font-bold bg-[#49205E] text-white border-b-4 border-black/30 active:translate-y-0.5 disabled:opacity-40 ${focus}`;
const input = `mt-1 w-full border-2 border-purple-200 rounded-xl p-3 bg-white ${focus}`;

// Check that these project ideas match what your courses really teach.
const powers = [
  { key: /game/i, icon: '🎮', title: 'Games', build: ['A character you control', 'Scores and levels', 'A game your friends can play'] },
  { key: /app/i, icon: '📱', title: 'Apps', build: ['Your first app screen', 'Buttons that do things', 'An app that solves a daily problem'] },
  { key: /web/i, icon: '🌐', title: 'Websites', build: ['A page about you', 'Your own colours and layout', 'A website you can show your family'] },
  { key: /python/i, icon: '🐍', title: 'Python', build: ['A program that talks back', 'A quiz or calculator', 'Small tools that save you time'] },
];
const powerFor = (track: string) => powers.find((p) => p.key.test(track));

export default function MockTest() {
  const [qs, setQs] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [grade, setGrade] = useState(3);
  const [i, setI] = useState(-1); // -1 = start screen
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('/api/mock-test').then((r) => r.json()).then((j) => setQs(j.data))
      .catch(() => setError('Could not load the exam. Refresh the page.'));
  }, []);

  // Click an option to choose it. Click the same option again to remove it.
  const choose = (slot: number, k: number) => setAnswers((prev) => {
    const next = { ...prev };
    if (next[slot] === k) delete next[slot];
    else next[slot] = k;
    return next;
  });

  const submit = async () => {
    setBusy(true); setError('');
    try {
      const j = await (await fetch('/api/mock-test/submit', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, grade, answers }),
      })).json();
      if (j.status) setResult(j.data); else setError(j.message);
    } catch { setError('Could not submit. Try again.'); }
    setBusy(false);
  };

  if (result) {
    const [best, ...others] = result.top;
    const power = best && powerFor(best.track);
    const share = `${name} scored ${result.marks}/20 on the coding test. Best match: ${best?.track}.`;
    return (
      <main className={main}><div className={sheet}>
        <div className="flex items-center gap-5">
          <div className="w-28 h-28 shrink-0 rounded-full grid place-items-center"
            style={{ background: `conic-gradient(#BC579E ${result.marks * 18}deg, #F1E8F5 0)` }}>
            <div className="w-22 h-22 min-w-[5.5rem] min-h-[5.5rem] rounded-full bg-white grid place-items-center text-2xl font-extrabold text-[#49205E]">{result.marks}/20</div>
          </div>
          <h1 className="text-3xl font-extrabold text-[#49205E]">Well done, {name}! You finished all 20 questions.</h1>
        </div>

        {best && (
          <section className="mt-6 rounded-3xl bg-[#D9E254] p-6 text-[#49205E]">
            <div className="text-6xl motion-safe:animate-bounce w-fit" aria-hidden>{power?.icon ?? '⭐'}</div>
            <h2 className="text-3xl font-extrabold mt-2">Your coding superpower: {best.track}</h2>
            <p className="font-semibold">Skill: {best.correct} of 3 correct. Interest: {best.interest}%</p>
            {power && (<>
              <p className="mt-4 font-bold">What you could learn to build</p>
              <ol className="mt-2 space-y-2">
                {power.build.map((b, n) => (
                  <li key={b} className="flex gap-3 items-center bg-white rounded-xl p-3">
                    <span className="w-8 h-8 shrink-0 rounded-full bg-[#49205E] text-white grid place-items-center">{n + 1}</span>{b}
                  </li>
                ))}
              </ol>
            </>)}
            <Link href="/courses" className={`${btn} block text-center text-lg mt-5`}>Start learning {best.track}</Link>
          </section>
        )}

        {others.map((t: any) => (
          <div key={t.track} className="mt-3 rounded-2xl border-2 border-purple-200 p-4">
            <p className="font-bold text-lg">{powerFor(t.track)?.icon} You may also like {t.track}</p>
            <p>Skill: {t.correct} of 3 correct. Interest: {t.interest}%</p>
          </div>
        ))}

        <div className="mt-6 rounded-2xl bg-purple-50 p-4">
          <p className="font-bold">Show your result to a parent</p>
          <p>They can help you choose the right course.</p>
          <a className={`inline-block mt-2 underline font-bold text-[#49205E] ${focus}`} target="_blank" rel="noreferrer"
            href={`https://wa.me/?text=${encodeURIComponent(share)}`}>Share on WhatsApp</a>
        </div>
      </div></main>
    );
  }

  if (i < 0) return (
    <main className={main}><div className={sheet}>
      <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight text-[#49205E]">Discover your coding superpower</h1>
      <p className="mt-2 text-lg">Answer 20 questions and see which one suits you best. For grade 3 and above.</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
        {powers.map((p, n) => (
          <div key={p.title} className={`rounded-2xl p-4 text-center border-b-4 border-[#49205E] ${n % 2 ? 'bg-pink-100' : 'bg-[#D9E254]'}`}>
            <div className="text-4xl" aria-hidden>{p.icon}</div>
            <p className="font-extrabold">{p.title}</p>
          </div>
        ))}
      </div>
      <label className="block mt-6 font-bold">Your name
        <input value={name} onChange={(e) => setName(e.target.value)} className={input} />
      </label>
      <label className="block mt-4 font-bold">Grade
        <select value={grade} onChange={(e) => setGrade(+e.target.value)} className={input}>
          {[3,4,5,6,7,8,9,10,11,12].map((g) => <option key={g} value={g}>Grade {g}</option>)}
        </select>
      </label>
      <button className={`${btn} w-full mt-6 text-lg`} disabled={!name.trim() || qs?.length !== 20} onClick={() => setI(0)}>Start my free test</button>
      {qs?.length !== 20 && <p className="mt-2 text-sm">The exam opens once all 20 questions are loaded.</p>}
      <p role="alert" className="text-red-600">{error}</p>
    </div></main>
  );

  const q = qs[i];
  const done = Object.keys(answers).length;
  const cheer = done === 20 ? 'All done. Submit to see your superpower!'
    : done >= 15 ? 'Almost there!' : done >= 10 ? 'Halfway done. Great going!'
    : done >= 5 ? 'Nice work, keep going!' : `You can do this, ${name.trim()}!`;

  return (
    <main className={main}><div className={sheet.replace('max-w-2xl', 'max-w-5xl')}>
      <div className="flex justify-between gap-3 font-bold text-[#49205E]">
        <p aria-live="polite">{cheer}</p><p className="shrink-0">⚡ {done}/20</p>
      </div>
      <div className="h-4 rounded-full bg-purple-100 mt-2 overflow-hidden">
        <div className="h-full bg-[#BC579E] transition-all duration-500" style={{ width: `${done * 5}%` }} />
      </div>
      <div className="mt-5 flex flex-col md:flex-row gap-6 md:gap-8">
      <nav aria-label="Questions" className="md:w-56 shrink-0 md:border-r-2 md:border-purple-100 md:pr-6">
      <div className="grid grid-cols-5 sm:grid-cols-10 md:grid-cols-4 gap-2">
        {qs.map((x, n) => (
          <button key={x.slot} onClick={() => setI(n)} aria-label={`Question ${n + 1}`}
            className={`aspect-square rounded-lg text-xs font-bold border-2 border-[#49205E] ${focus} ${answers[x.slot] !== undefined ? 'bg-[#49205E] text-white' : ''} ${n === i ? 'ring-4 ring-[#D9E254]' : ''}`}>{n + 1}</button>
        ))}
      </div>
      </nav>
      <section className="flex-1 min-w-0">
      <p className="font-bold text-[#BC579E]">{sectionName(q.slot)}, 1 mark</p>
      <h2 className="text-2xl font-bold mt-1 mb-5">{q.text}</h2>
      <div className="space-y-3">
        {q.options.map((o: string, k: number) => (
          <button key={k} aria-pressed={answers[q.slot] === k} onClick={() => choose(q.slot, k)}
            className={`w-full flex items-center gap-4 text-left text-lg p-4 rounded-2xl border-2 border-b-4 transition motion-safe:hover:-translate-y-0.5 ${focus} ${answers[q.slot] === k ? 'border-[#49205E] bg-[#D9E254]' : 'border-purple-200 hover:border-[#BC579E]'}`}>
            <span className="w-9 h-9 shrink-0 rounded-full border-2 border-[#49205E] grid place-items-center font-extrabold">{answers[q.slot] === k ? '✓' : 'ABCD'[k]}</span>{o}
          </button>
        ))}
      </div>
      <div className="flex justify-between mt-6">
        <button className={btn} disabled={i === 0} onClick={() => setI(i - 1)}>Back</button>
        {i < 19 ? <button className={btn} onClick={() => setI(i + 1)}>Next</button>
          : <button className={btn} disabled={busy || done < 20} onClick={submit}>{busy ? 'Submitting…' : 'Submit exam'}</button>}
      </div>
      {i === 19 && done < 20 && <p className="mt-2 text-sm">{20 - done} questions left. Tap a white number to answer it.</p>}
      <p role="alert" className="text-red-600 mt-2">{error}</p>
      </section>
      </div>
    </div></main>
  );
}