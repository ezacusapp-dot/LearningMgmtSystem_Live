
"use client";
// Save as: app/community/page.jsx   (replaces the earlier community page)
// This page is READ-ONLY. Students post projects from their own student login / dashboard;
// this page only displays what they have shared.
import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

// ------------------------------ DATA -----------------------------------------
const COURSES = ["Scratch 3", "Python Basics", "Web Development", "App Development"];

const courseStyle = {
  "Scratch 3": { cover: "from-yellow-400 via-amber-400 to-orange-500", chip: "bg-yellow-100 text-yellow-800", dot: "bg-yellow-400" },
  "Python Basics": { cover: "from-sky-400 via-blue-500 to-indigo-600", chip: "bg-sky-100 text-sky-800", dot: "bg-sky-500" },
  "Web Development": { cover: "from-orange-400 via-rose-500 to-pink-600", chip: "bg-pink-100 text-pink-800", dot: "bg-pink-500" },
  "App Development": { cover: "from-emerald-400 via-teal-500 to-cyan-600", chip: "bg-emerald-100 text-emerald-800", dot: "bg-emerald-500" },
};

const avatarColors = [
  "from-[#49205E] to-[#BC579E]",
  "from-sky-500 to-indigo-500",
  "from-orange-400 to-pink-500",
  "from-emerald-400 to-teal-600",
  "from-yellow-400 to-orange-500",
];

// Sample posts. Replace with real data from your backend (see the fetch in the page below).
// Expected fields: id, user, title, course, description, tags[], likes, time, link (optional), approved (optional)
const seedProjects = [
  { id: 1, user: "aarav_codes", title: "Catch the Stars", course: "Scratch 3", description: "A fast arcade game where you move a basket to catch falling stars. It speeds up every level and keeps your high score.", tags: ["Game", "Animation"], likes: 48, time: "2 days ago", link: "" },
  { id: 2, user: "diya.builds", title: "Weather Buddy", course: "Python Basics", description: "Type a city and get the temperature plus a simple tip on what to wear. Built with functions and a free weather API.", tags: ["API", "Beginner"], likes: 36, time: "3 days ago", link: "" },
  { id: 3, user: "rohan_dev", title: "My Portfolio Site", course: "Web Development", description: "A personal website with an about page, a project gallery and a contact form. It works well on phones too.", tags: ["HTML", "CSS", "JavaScript"], likes: 62, time: "5 days ago", link: "" },
  { id: 4, user: "ananya_k", title: "Study Planner", course: "App Development", description: "A mobile app to add homework, set reminders and tick tasks off. Includes a dark mode for late-night studying.", tags: ["Mobile", "Productivity"], likes: 41, time: "1 week ago", link: "" },
  { id: 5, user: "kabir_scratch", title: "Maze Runner", course: "Scratch 3", description: "Guide the cat through three mazes before the timer runs out. Every wall hit has its own sound effect.", tags: ["Game", "Sound"], likes: 27, time: "1 week ago", link: "" },
  { id: 6, user: "meera.py", title: "Quiz Master", course: "Python Basics", description: "A quiz game with a question bank, score tracking and a leaderboard saved to a file.", tags: ["Game", "Files"], likes: 33, time: "2 weeks ago", link: "" },
  { id: 7, user: "ishaan_web", title: "Recipe Finder", course: "Web Development", description: "Search recipes by ingredient, save favourites and print a shopping list.", tags: ["JavaScript", "Search"], likes: 29, time: "2 weeks ago", link: "" },
  { id: 8, user: "saanvi_apps", title: "Plant Pal", course: "App Development", description: "Keeps track of when your plants need water and sends a friendly reminder with a photo of each plant.", tags: ["Mobile", "Reminders"], likes: 22, time: "3 weeks ago", link: "" },
];

// ------------------------------ HELPERS --------------------------------------
const hash = (s) => [...s].reduce((a, c) => a + c.charCodeAt(0), 0);
const initials = (u) => u.replace(/[^a-zA-Z]/g, " ").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "S";

function Avatar({ user, size = "w-9 h-9 text-xs" }) {
  return (
    <span className={`flex-none rounded-full bg-gradient-to-br ${avatarColors[hash(user) % avatarColors.length]} text-white font-bold flex items-center justify-center ring-2 ring-white ${size}`}>
      {initials(user)}
    </span>
  );
}

function HeartIcon({ className = "w-4 h-4" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 21s-9-4.78-9-12.75C3 5.765 5.1 3.75 7.688 3.75c1.936 0 3.598 1.126 4.312 2.733.715-1.607 2.377-2.733 4.313-2.733C18.9 3.75 21 5.765 21 8.25 21 16.22 12 21 12 21z" />
    </svg>
  );
}

// Course-specific illustration so every card feels like what it is
function Art({ course }) {
  const w = "fill-white/30";
  const s = "fill-white/60";
  if (course === "Scratch 3")
    return (
      <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" aria-hidden>
        <rect x="200" y="30" width="130" height="34" rx="8" className={s} />
        <rect x="200" y="30" width="34" height="14" rx="4" className="fill-white/80" />
        <rect x="214" y="70" width="150" height="34" rx="8" className={w} />
        <rect x="228" y="110" width="110" height="34" rx="8" className={s} />
        <rect x="200" y="150" width="140" height="34" rx="8" className={w} />
        <path d="M70 40l9 22 24 2-18 16 6 24-21-13-21 13 6-24-18-16 24-2z" className="fill-white/80" />
        <circle cx="60" cy="150" r="22" className={w} />
        <circle cx="105" cy="165" r="10" className={s} />
      </svg>
    );
  if (course === "Python Basics")
    return (
      <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" aria-hidden>
        <rect x="150" y="26" width="220" height="148" rx="14" className="fill-black/25" />
        <circle cx="170" cy="44" r="5" className="fill-white/60" />
        <circle cx="186" cy="44" r="5" className="fill-white/40" />
        <circle cx="202" cy="44" r="5" className="fill-white/30" />
        <rect x="170" y="64" width="60" height="9" rx="4.5" className="fill-yellow-300/90" />
        <rect x="238" y="64" width="90" height="9" rx="4.5" className={s} />
        <rect x="190" y="84" width="110" height="9" rx="4.5" className={w} />
        <rect x="190" y="104" width="70" height="9" rx="4.5" className="fill-emerald-300/90" />
        <rect x="268" y="104" width="60" height="9" rx="4.5" className={s} />
        <rect x="170" y="124" width="90" height="9" rx="4.5" className="fill-yellow-300/90" />
        <rect x="190" y="144" width="130" height="9" rx="4.5" className={w} />
        <path d="M60 70c0-14 12-20 26-20s24 6 24 18v12H70c-10 0-18 8-18 18v6" fill="none" className="stroke-white/70" strokeWidth="10" strokeLinecap="round" />
        <path d="M110 150c0 14-12 20-26 20s-24-6-24-18v-12h40c10 0 18-8 18-18v-6" fill="none" className="stroke-white/40" strokeWidth="10" strokeLinecap="round" />
      </svg>
    );
  if (course === "Web Development")
    return (
      <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" aria-hidden>
        <rect x="120" y="24" width="250" height="152" rx="14" className="fill-white/85" />
        <path d="M120 38a14 14 0 0114-14h222a14 14 0 0114 14v14H120z" className="fill-black/20" />
        <circle cx="138" cy="38" r="4.5" className="fill-white/80" />
        <circle cx="153" cy="38" r="4.5" className="fill-white/60" />
        <circle cx="168" cy="38" r="4.5" className="fill-white/40" />
        <rect x="138" y="66" width="120" height="14" rx="7" className="fill-pink-500/70" />
        <rect x="138" y="88" width="190" height="8" rx="4" className="fill-gray-400/60" />
        <rect x="138" y="104" width="160" height="8" rx="4" className="fill-gray-300/80" />
        <rect x="138" y="126" width="70" height="36" rx="8" className="fill-orange-400/70" />
        <rect x="216" y="126" width="70" height="36" rx="8" className="fill-rose-400/60" />
        <rect x="294" y="126" width="58" height="36" rx="8" className="fill-pink-300/80" />
        <path d="M70 70l-30 30 30 30M95 130l20-60" fill="none" className="stroke-white/80" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  return (
    <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" aria-hidden>
      <rect x="230" y="14" width="100" height="176" rx="18" className="fill-white/85" />
      <rect x="240" y="30" width="80" height="140" rx="10" className="fill-teal-100/70" />
      <rect x="248" y="40" width="64" height="24" rx="6" className="fill-emerald-500/60" />
      <rect x="248" y="70" width="64" height="18" rx="6" className="fill-teal-500/40" />
      <rect x="248" y="94" width="64" height="18" rx="6" className="fill-teal-500/40" />
      <circle cx="268" cy="146" r="9" className="fill-cyan-600/60" />
      <rect x="282" y="141" width="28" height="10" rx="5" className="fill-teal-500/40" />
      <rect x="110" y="40" width="80" height="14" rx="7" className={s} />
      <rect x="90" y="66" width="100" height="10" rx="5" className={w} />
      <circle cx="90" cy="130" r="30" className={w} />
      <circle cx="150" cy="150" r="16" className={s} />
    </svg>
  );
}

function Cover({ p, className = "h-40" }) {
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${courseStyle[p.course].cover} ${className}`}>
      <Art course={p.course} />
      <span className="absolute left-4 top-4 text-xs font-semibold bg-white/90 text-gray-800 rounded-full px-3 py-1 shadow-sm">{p.course}</span>
    </div>
  );
}

// ------------------------------ CARDS ----------------------------------------
function ProjectCard({ p, onOpen }) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen())}
      aria-label={`Open ${p.title} by ${p.user}`}
      className="group cursor-pointer bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-purple-200/60 focus-visible:ring-2 focus-visible:ring-[#BC579E] outline-none"
    >
      <Cover p={p} />
      <div className="p-5 flex flex-col flex-1">
        <h3 className="text-lg font-bold text-gray-900 mb-1.5 group-hover:text-[#49205E] transition-colors">{p.title}</h3>
        <p className="text-gray-500 text-sm leading-relaxed line-clamp-2 mb-4">{p.description}</p>
        <div className="flex flex-wrap gap-1.5 mb-5">
          {p.tags.map((t) => (
            <span key={t} className={`text-xs font-medium rounded-full px-2.5 py-1 ${courseStyle[p.course].chip}`}>{t}</span>
          ))}
        </div>
        <div className="mt-auto flex items-center justify-between gap-3 pt-4 border-t border-gray-100">
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar user={p.user} />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-gray-900 truncate">@{p.user}</div>
              <div className="text-xs text-gray-400">{p.time}</div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-pink-500 bg-pink-50 rounded-full px-3 py-1.5">
            <HeartIcon /> {p.likes}
          </span>
        </div>
      </div>
    </div>
  );
}

function Spotlight({ p, onOpen }) {
  return (
    <div className="relative rounded-[2rem] bg-gradient-to-br from-[#49205E] via-[#6b2d7a] to-[#BC579E] p-3 sm:p-4 mb-14 shadow-2xl shadow-purple-300/40">
      <div className="grid lg:grid-cols-2 gap-3 sm:gap-6 items-stretch">
        <div className="rounded-3xl overflow-hidden min-h-[240px] relative">
          <Cover p={p} className="h-full min-h-[240px]" />
        </div>
        <div className="p-5 sm:p-8 lg:pl-2 text-white flex flex-col">
          <span className="self-start inline-flex items-center gap-1.5 text-xs font-bold bg-[#c8e03a] text-gray-900 rounded-full px-3 py-1 mb-5">
            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6L12 2z" /></svg>
            Student spotlight
          </span>
          <h3 className="text-3xl sm:text-4xl font-extrabold leading-tight mb-3">{p.title}</h3>
          <p className="text-white/80 leading-relaxed mb-6 max-w-lg">{p.description}</p>
          <div className="flex flex-wrap gap-2 mb-8">
            {p.tags.map((t) => <span key={t} className="text-xs font-medium rounded-full px-3 py-1 bg-white/15 border border-white/20">{t}</span>)}
          </div>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Avatar user={p.user} size="w-12 h-12 text-sm" />
              <div>
                <div className="font-bold">@{p.user}</div>
                <div className="text-sm text-white/60 flex items-center gap-1.5"><HeartIcon className="w-3.5 h-3.5 text-pink-300" /> {p.likes} likes</div>
              </div>
            </div>
            <button onClick={onOpen} className="bg-white text-[#49205E] font-bold px-5 py-2.5 rounded-xl text-sm hover:bg-[#c8e03a] hover:text-gray-900 transition-colors">
              See project
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ------------------------------ DETAIL MODAL (read-only) ----------------------
function ProjectModal({ list, index, onClose, onChange }) {
  const p = list[index];

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onChange((index + 1) % list.length);
      if (e.key === "ArrowLeft") onChange((index - 1 + list.length) % list.length);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [index, list.length, onClose, onChange]);

  const circle = "w-10 h-10 rounded-full bg-white/90 hover:bg-white shadow-md flex items-center justify-center text-gray-700 transition-colors";

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-6" role="dialog" aria-modal="true" aria-label={p.title}>
      <div className="absolute inset-0 bg-[#2a0f38]/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[94vh] overflow-y-auto">
        <div className="relative">
          <Cover p={p} className="h-52 sm:h-64" />
          <button onClick={onClose} aria-label="Close" className={`absolute right-4 top-4 ${circle}`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
          {list.length > 1 && (
            <>
              <button onClick={() => onChange((index - 1 + list.length) % list.length)} aria-label="Previous project" className={`absolute left-4 top-1/2 -translate-y-1/2 ${circle}`}>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" /></svg>
              </button>
              <button onClick={() => onChange((index + 1) % list.length)} aria-label="Next project" className={`absolute right-4 top-1/2 -translate-y-1/2 ${circle}`}>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" /></svg>
              </button>
            </>
          )}
        </div>
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar user={p.user} size="w-12 h-12 text-sm" />
              <div className="min-w-0">
                <div className="font-bold text-gray-900 truncate">@{p.user}</div>
                <div className="text-sm text-gray-400">{p.time}</div>
              </div>
            </div>
            <span className="flex-none inline-flex items-center gap-1.5 text-sm font-semibold text-pink-500 bg-pink-50 rounded-full px-3 py-1.5">
              <HeartIcon /> {p.likes}
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mb-3">{p.title}</h2>
          <p className="text-gray-600 leading-relaxed mb-5">{p.description}</p>
          <div className="flex flex-wrap gap-1.5 mb-6">
            {p.tags.map((t) => <span key={t} className={`text-xs font-medium rounded-full px-2.5 py-1 ${courseStyle[p.course].chip}`}>{t}</span>)}
          </div>
          <div className="flex items-center justify-between gap-3 flex-wrap">
            {p.link ? (
              <a href={p.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-white font-bold px-5 py-2.5 rounded-xl text-sm transition-all hover:-translate-y-0.5" style={{ background: "linear-gradient(135deg, #49205E, #BC579E)" }}>
                Open project
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.5 6H18m0 0v4.5M18 6l-8.25 8.25" /></svg>
              </a>
            ) : (
              <span className="text-sm text-gray-400">Shared by @{p.user} from their student login</span>
            )}
            <span className="text-xs text-gray-400 tabular-nums">{index + 1} of {list.length}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ------------------------------ PAGE -----------------------------------------
export default function CommunityPage() {
  const router = useRouter();
  const [projects, setProjects] = useState(seedProjects);
  const [course, setCourse] = useState("All");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const [openIndex, setOpenIndex] = useState(null);

  // Load projects that students shared from their logins.
  // Point this at your own endpoint; if it fails, the sample data above stays.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/community/projects")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        if (!cancelled && Array.isArray(data) && data.length) {
          setProjects(data.filter((p) => p.approved !== false)); // only show approved posts
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const stats = useMemo(
    () => ({
      projects: projects.length,
      students: new Set(projects.map((p) => p.user.toLowerCase())).size,
      likes: projects.reduce((a, p) => a + p.likes, 0),
    }),
    [projects]
  );

  const counts = useMemo(() => {
    const c = { All: projects.length };
    COURSES.forEach((k) => (c[k] = projects.filter((p) => p.course === k).length));
    return c;
  }, [projects]);

  const featured = useMemo(() => [...projects].sort((a, b) => b.likes - a.likes)[0], [projects]);
  const showFeatured = course === "All" && !query.trim() && !!featured;

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = projects.filter(
      (p) =>
        (course === "All" || p.course === course) &&
        (!q || [p.title, p.user, p.description, ...p.tags].some((t) => t.toLowerCase().includes(q)))
    );
    if (showFeatured) out = out.filter((p) => p.id !== featured.id);
    if (sort === "liked") out = [...out].sort((a, b) => b.likes - a.likes);
    return out;
  }, [projects, course, query, sort, showFeatured, featured]);

  // The modal steps through whatever the visitor is currently looking at
  const modalList = useMemo(() => (showFeatured ? [featured, ...list] : list), [showFeatured, featured, list]);
  const openById = (id) => setOpenIndex(Math.max(0, modalList.findIndex((p) => p.id === id)));

  const floating = [
    { course: "Web Development", user: "rohan_dev", cls: "right-[4%] top-4 rotate-[6deg]" },
    { course: "Scratch 3", user: "aarav_codes", cls: "right-[24%] top-28 -rotate-[5deg]" },
    { course: "App Development", user: "ananya_k", cls: "right-[2%] top-[17rem] -rotate-[3deg]" },
  ];

  return (
    <div className="min-h-screen bg-[#faf7fc]">
      {/* Hero */}
      <header className="relative bg-gradient-to-br from-[#2f1340] via-[#49205E] to-[#BC579E] overflow-hidden">
        <div className="absolute -left-24 -top-24 w-96 h-96 rounded-full bg-[#BC579E]/30 blur-3xl" />
        <div className="absolute right-1/3 bottom-0 w-80 h-80 rounded-full bg-[#c8e03a]/10 blur-3xl" />
        <div className="absolute right-10 top-10 w-[460px] h-[460px] rounded-full border-2 border-dashed border-white/15 hidden lg:block" />

        {/* floating project previews */}
        <div className="hidden lg:block absolute inset-0 max-w-7xl mx-auto pointer-events-none" aria-hidden>
          {floating.map((f) => (
            <div key={f.user} className={`absolute w-60 rounded-2xl bg-white p-2 shadow-2xl ${f.cls}`}>
              <div className="relative rounded-xl overflow-hidden">
                <Cover p={{ course: f.course }} className="h-28" />
              </div>
              <div className="flex items-center gap-2 px-1.5 pt-2 pb-1">
                <Avatar user={f.user} size="w-6 h-6 text-[9px]" />
                <span className="text-xs font-semibold text-gray-700">@{f.user}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="relative max-w-7xl mx-auto px-6 pt-8 pb-28">
          <Link href="/" className="inline-flex items-center gap-2 text-white/70 hover:text-white text-sm transition-colors mb-14">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            Back to home
          </Link>
          <h1 className="text-4xl sm:text-6xl font-extrabold text-white leading-[1.08] mb-5 max-w-2xl">
            Projects our students are proud of
          </h1>
          <p className="text-white/75 text-lg max-w-xl mb-9 leading-relaxed">
            Every project here was built by a Code Excellence student and shared from their own student login. Take a look, get inspired and see what you could build next.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => document.getElementById("gallery")?.scrollIntoView({ behavior: "smooth" })}
              className="bg-[#c8e03a] hover:bg-[#b8d030] text-gray-900 font-bold px-6 py-3 rounded-xl shadow-lg transition-all hover:-translate-y-0.5"
            >
              Browse projects
            </button>
            <button
              onClick={() => router.push("/student_login")}
              className="border-2 border-white/40 hover:border-white text-white font-bold px-6 py-3 rounded-xl transition-colors"
            >
              Student login
            </button>
          </div>
        </div>
      </header>

      {/* Stats */}
      <div className="max-w-5xl mx-auto px-6 -mt-12 relative z-10">
        <div className="grid grid-cols-3 rounded-3xl bg-white shadow-xl shadow-purple-200/50 divide-x divide-gray-100 overflow-hidden">
          {[
            { v: stats.projects, l: "Projects shared" },
            { v: stats.students, l: "Students posting" },
            { v: stats.likes, l: "Likes received" },
          ].map((s) => (
            <div key={s.l} className="py-5 sm:py-7 text-center">
              <div className="text-3xl sm:text-4xl font-extrabold text-[#49205E] tabular-nums">{s.v}</div>
              <div className="text-xs sm:text-sm text-gray-500 mt-1">{s.l}</div>
            </div>
          ))}
        </div>
      </div>

      <main id="gallery" className="max-w-7xl mx-auto px-6 pt-16 pb-20 scroll-mt-4">
        {/* Toolbar */}
        <div className="sticky top-0 z-30 -mx-6 px-6 py-3 mb-8 bg-[#faf7fc]/95 backdrop-blur-sm">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="relative flex-1">
              <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z" /></svg>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by project, username or tag"
                className="w-full rounded-2xl border border-gray-200 bg-white pl-12 pr-4 py-3 text-sm outline-none focus:border-[#BC579E] focus:ring-2 focus:ring-[#BC579E]/30 shadow-sm"
              />
            </div>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort projects"
              className="rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none focus:border-[#BC579E] shadow-sm"
            >
              <option value="recent">Newest first</option>
              <option value="liked">Most liked</option>
            </select>
          </div>
          <div className="flex gap-2 overflow-x-auto pt-3 pb-1" style={{ scrollbarWidth: "none" }}>
            {["All", ...COURSES].map((c) => (
              <button
                key={c}
                onClick={() => setCourse(c)}
                aria-pressed={course === c}
                className={`flex-none inline-flex items-center gap-2 text-sm font-semibold rounded-full pl-4 pr-3 py-2 border transition-all duration-200 ${
                  course === c
                    ? "bg-[#49205E] border-[#49205E] text-white shadow-lg shadow-purple-300/50"
                    : "bg-white border-gray-200 text-gray-600 hover:border-[#BC579E] hover:text-[#49205E]"
                }`}
              >
                {c !== "All" && <span className={`w-2 h-2 rounded-full ${courseStyle[c].dot}`} />}
                {c}
                <span className={`text-xs rounded-full px-2 py-0.5 ${course === c ? "bg-white/20" : "bg-gray-100 text-gray-500"}`}>{counts[c]}</span>
              </button>
            ))}
          </div>
        </div>

        {showFeatured && <Spotlight p={featured} onOpen={() => openById(featured.id)} />}

        {list.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {list.map((p) => (
              <ProjectCard key={p.id} p={p} onOpen={() => openById(p.id)} />
            ))}
          </div>
        ) : (
          !showFeatured && (
            <div className="text-center bg-white rounded-3xl border border-dashed border-purple-200 py-16 px-6">
              <h3 className="text-xl font-bold text-gray-900 mb-2">No projects match your search</h3>
              <p className="text-gray-500 mb-6">Try a different word, or clear the filters to see everything.</p>
              <button
                onClick={() => { setQuery(""); setCourse("All"); }}
                className="px-5 py-2.5 rounded-xl text-sm font-bold text-white"
                style={{ background: "linear-gradient(135deg, #49205E, #BC579E)" }}
              >
                Clear filters
              </button>
            </div>
          )
        )}

        {/* How students share */}
        <section className="mt-20 rounded-[2rem] bg-white border border-purple-100 shadow-xl shadow-purple-100/60 overflow-hidden grid lg:grid-cols-5">
          <div className="lg:col-span-3 p-8 sm:p-12">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-3">Want your project on this page?</h2>
            <p className="text-gray-500 mb-8 max-w-lg">Projects are shared from your student account, so only real Code Excellence students appear here.</p>
            <ol className="space-y-5">
              {[
                ["Log in to your student account", "Use the same login you use for your classes."],
                ["Share your project from your dashboard", "Add a title, a short description and the course it belongs to."],
                ["See it appear here", "Classmates, teachers and visitors can open it and like it."],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-4">
                  <span className="flex-none w-9 h-9 rounded-xl bg-gradient-to-br from-[#49205E] to-[#BC579E] text-white font-bold flex items-center justify-center">{i + 1}</span>
                  <div>
                    <div className="font-bold text-gray-900">{t}</div>
                    <div className="text-sm text-gray-500">{d}</div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="lg:col-span-2 bg-gradient-to-br from-[#49205E] via-[#7a3a86] to-[#BC579E] p-8 sm:p-12 flex flex-col justify-center items-start text-white relative overflow-hidden">
            <div className="absolute -right-16 -top-16 w-56 h-56 rounded-full border-2 border-dashed border-white/20" />
            <div className="absolute -left-10 -bottom-10 w-44 h-44 rounded-full bg-[#c8e03a]/15 blur-xl" />
            <h3 className="relative text-2xl font-extrabold mb-2">Ready to share?</h3>
            <p className="relative text-white/75 mb-6">Log in and post your latest project.</p>
            <button
              onClick={() => router.push("/student_login")}
              className="relative bg-[#c8e03a] hover:bg-[#b8d030] text-gray-900 font-bold px-6 py-3 rounded-xl shadow-lg transition-all hover:-translate-y-0.5"
            >
              Go to student login
            </button>
          </div>
        </section>
      </main>

      {openIndex !== null && modalList[openIndex] && (
        <ProjectModal list={modalList} index={openIndex} onClose={() => setOpenIndex(null)} onChange={setOpenIndex} />
      )}
    </div>
  );
}

