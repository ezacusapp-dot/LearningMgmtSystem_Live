// "use client";
// import { useEffect, useState } from "react";

// // Photos live in /public/image/. Change "photo" on any card to use a different one.
// const CARDS = [
//   { tab: "Scratch", title: "Scratch 3", level: "Beginner", text: "Snap blocks together and bring your first game to life.", photo: "/image/code.jpeg", bg: "#c8e03a", fg: "#1f1029" },
//   { tab: "Python", title: "Python", level: "Intermediate", text: "Write real programs and watch them run.", photo: "/image/code.jpeg", bg: "#9d3d83", fg: "#ffffff" },
//   { tab: "Web", title: "Web Dev", level: "Advanced", text: "Build websites you can proudly show your family.", photo: "/image/code.jpeg", bg: "#ffffff", fg: "#49205E" },
//   { tab: "Apps", title: "App Dev", level: "Professional", text: "Turn your own idea into a working app.", photo: "/image/code.jpeg", bg: "#f1e4fa", fg: "#49205E" },
// ];

// export default function HeroShowcase() {
//   const [active, setActive] = useState(0);
//   const [paused, setPaused] = useState(false);
//   const card = CARDS[active];

//   useEffect(() => {
//     if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
//     const t = setTimeout(() => setActive((a) => (a + 1) % CARDS.length), 4500);
//     return () => clearTimeout(t);
//   }, [active, paused]);

//   return (
//     <div
//       className="mx-auto w-full max-w-[340px]"
//       onMouseEnter={() => setPaused(true)}
//       onMouseLeave={() => setPaused(false)}
//       onFocus={() => setPaused(true)}
//       onBlur={() => setPaused(false)}
//     >
//       <style>{`
//         @keyframes cardIn { from { opacity: 0; transform: translateY(20px) rotate(-9deg); } to { opacity: 1; transform: rotate(-3deg); } }
//         .hero-card { transform: rotate(-3deg); animation: cardIn .35s ease-out; }
//         @media (prefers-reduced-motion: reduce) { .hero-card { animation: none; } }
//       `}</style>

//       <div className="relative">
//         {/* shadow card behind */}
//         <div aria-hidden="true" className="absolute inset-x-6 top-4 h-full rotate-6 rounded-3xl bg-white/20" />

//         <div
//           key={active}
//           className="hero-card relative flex aspect-[5/7] w-full flex-col overflow-hidden rounded-3xl p-5 shadow-2xl"
//           style={{ background: card.bg, color: card.fg }}
//         >
//           <div aria-hidden="true" className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/20" />
//           <div aria-hidden="true" className="absolute -bottom-12 -left-8 h-44 w-44 rounded-full bg-black/10" />

//           <div className="relative flex items-center gap-2">
//             <img src="/image/logo.png" alt="" className="h-11 w-11 rounded-xl bg-white object-contain p-1" />
//             <span className="text-lg font-bold">Code Excellence</span>
//           </div>

//           <div className="relative my-4 min-h-0 flex-1 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-lg">
//             <img
//               src={card.photo}
//               alt={`Students learning ${card.title}`}
//               className="absolute inset-0 h-full w-full object-cover"
//             />
//           </div>

//           <div className="relative">
//             <p className="text-sm font-semibold opacity-80">{card.level}</p>
//             <p className="text-5xl font-extrabold leading-none">{card.title}</p>
//             <p className="mt-1 text-sm leading-snug opacity-90">{card.text}</p>
//           </div>
//         </div>
//       </div>

//       <div className="mt-8 flex flex-wrap justify-center gap-2">
//         {CARDS.map((c, i) => (
//           <button
//             key={c.tab}
//             onClick={() => setActive(i)}
//             aria-pressed={i === active}
//             className={`rounded-full border-2 px-4 py-1.5 text-sm font-bold transition focus-visible:ring-2 focus-visible:ring-[#c8e03a] ${
//               i === active ? "border-white bg-white text-[#49205E]" : "border-white/40 text-white hover:border-white"
//             }`}
//           >
//             {c.tab}
//           </button>
//         ))}
//       </div>
//     </div>
//   );
// }

"use client";
import { useState, useEffect } from "react";

export default function HeroShowcase() {
  const [cards, setCards] = useState(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = cards?.length || 0;

  useEffect(() => {
    fetch("/api/hero-cards", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then(setCards)
      .catch(() => setCards([]));
  }, []);

  useEffect(() => {
    if (paused || count < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setActive((a) => (a + 1) % count), 4500);
    return () => clearTimeout(t);
  }, [active, paused, count]);

  const box = "mx-auto w-full max-w-[280px] sm:max-w-[320px] lg:max-w-[clamp(260px,calc((100svh_-_220px)*5/7),340px)]";
  if (!cards) return <div className={box}><div className="aspect-[5/7] rounded-3xl bg-white/10" /></div>;
  if (!count) return null;
  const card = cards[active] || cards[0];

  return (
    <div
      className={box}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <style>{`
        @keyframes cardIn { from { opacity: 0; transform: translateY(20px) rotate(-9deg); } to { opacity: 1; transform: rotate(-3deg); } }
        .hero-card { transform: rotate(-3deg); animation: cardIn .35s ease-out; }
        @media (prefers-reduced-motion: reduce) { .hero-card { animation: none; } }
      `}</style>

      <div className="relative">
        <div aria-hidden="true" className="absolute inset-x-6 top-4 h-full rotate-6 rounded-3xl bg-white/20" />
        <div
          key={card.id}
          className="hero-card relative flex aspect-[5/7] w-full flex-col overflow-hidden rounded-3xl p-4 shadow-2xl sm:p-5"
          style={{ background: card.bg, color: card.fg }}
        >
          <div aria-hidden="true" className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/20" />
          <div aria-hidden="true" className="absolute -bottom-12 -left-8 h-44 w-44 rounded-full bg-black/10" />
          <div className="relative flex items-center gap-2">
            <img src="/image/logo.png" alt="" className="h-9 w-9 rounded-xl bg-white object-contain p-1 sm:h-11 sm:w-11" />
            <span className="text-base font-bold sm:text-lg">Code Excellence</span>
          </div>
          <div className="relative my-3 min-h-0 flex-1 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-lg sm:my-4">
            <img src={card.photo} alt={`Students learning ${card.title}`} className="absolute inset-0 h-full w-full object-cover" />
          </div>
          <div className="relative">
            <p className="text-sm font-semibold opacity-80">{card.level}</p>
            <p className="break-words text-2xl font-extrabold leading-tight sm:text-3xl">{card.title}</p>
            <p className="mt-1 text-sm leading-snug opacity-90">{card.text}</p>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-1.5">
        {cards.map((c, i) => (
          <button
            key={c.id}
            onClick={() => setActive(i)}
            aria-pressed={c.id === card.id}
            className={`rounded-full border-2 px-3 py-1 text-sm font-bold transition focus-visible:ring-2 focus-visible:ring-[#c8e03a] ${
              c.id === card.id ? "border-white bg-white text-[#49205E]" : "border-white/40 text-white hover:border-white"
            }`}
          >
            {c.tab}
          </button>
        ))}
      </div>
    </div>
  );
}
