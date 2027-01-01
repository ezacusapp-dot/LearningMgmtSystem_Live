"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, ShieldCheck, Bookmark, BarChart3, Users, Zap, Rocket, ChevronLeft, ChevronRight, ArrowUp, Menu, X } from "lucide-react";

import HeroShowcase from "../../components/HeroShowcase";

// ---------- New design: top bar and first screen ----------
const NAV = [["Home", "home"], ["Courses", "courses"], ["Features", "features"],["Code Scoop", "/code-scoop"], ["Contact Us", "contact"]];
const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
// ...everything else unchanged...
// ---------- New design: booklet card ----------
// Photos live in /public/image/. Change "photo" on any card to use a different one.
// const CARDS = [
//   { tab: "Scratch", title: "Scratch 3", level: "Beginner", text: "Snap blocks together and bring your first game to life.", photo: "/image/code.jpeg", bg: "#c8e03a", fg: "#1f1029" },
//   { tab: "Python", title: "Python", level: "Intermediate", text: "Write real programs and watch them run.", photo: "/image/code2.jpeg", bg: "#9d3d83", fg: "#ffffff" },
//   { tab: "Web", title: "Web Dev", level: "Advanced", text: "Build websites you can proudly show your family.", photo: "/image/code3.jpeg", bg: "#ffffff", fg: "#49205E" },
//   { tab: "Apps", title: "App Dev", level: "Professional", text: "Turn your own idea into a working app.", photo: "/image/code4.jpeg", bg: "#f1e4fa", fg: "#49205E" },
// ];

// function HeroShowcase() {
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
//       className="mx-auto w-full max-w-[280px] sm:max-w-[320px] lg:max-w-[clamp(260px,calc((100svh_-_220px)*5/7),340px)]"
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
//           className="hero-card relative flex aspect-[5/7] w-full flex-col overflow-hidden rounded-3xl p-4 shadow-2xl sm:p-5"
//           style={{ background: card.bg, color: card.fg }}
//         >
//           <div aria-hidden="true" className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/20" />
//           <div aria-hidden="true" className="absolute -bottom-12 -left-8 h-44 w-44 rounded-full bg-black/10" />

//           <div className="relative flex items-center gap-2">
//             <img src="/image/logo.png" alt="" className="h-9 w-9 rounded-xl bg-white object-contain p-1 sm:h-11 sm:w-11" />
//             <span className="text-base font-bold sm:text-lg">Code Excellence</span>
//           </div>

//           <div className="relative my-3 min-h-0 flex-1 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-lg sm:my-4">
//             <img src={card.photo} alt={`Students learning ${card.title}`} className="absolute inset-0 h-full w-full object-cover" />
//           </div>

//           <div className="relative">
//             <p className="text-sm font-semibold opacity-80">{card.level}</p>
//             <p className="text-2xl font-extrabold leading-tight sm:text-3xl">{card.title}</p>
//             <p className="mt-1 text-sm leading-snug opacity-90">{card.text}</p>
//           </div>
//         </div>
//       </div>

//       <div className="mt-6 flex flex-wrap justify-center gap-1.5">
//         {CARDS.map((c, i) => (
//           <button
//             key={c.tab}
//             onClick={() => setActive(i)}
//             aria-pressed={i === active}
//             className={`rounded-full border-2 px-3 py-1 text-sm font-bold transition focus-visible:ring-2 focus-visible:ring-[#c8e03a] ${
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

// ---------- New design: top bar and first screen ----------
// const NAV = [["Home", "home"], ["Courses", "courses"], ["Features", "features"], ["Contact Us", "contact"]];
// const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
const pill = "rounded-full text-sm font-bold transition hover:-translate-y-0.5 focus-visible:ring-4 focus-visible:ring-[#BC579E]/50";
const wrap = "mx-auto w-full max-w-6xl px-5";

function FirstView() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
   const jump = (id) => {
    setOpen(false);
    if (id.startsWith("/")) {
      router.push(id); // opens a page, such as /code-scoop
    } else {
      go(id); // scrolls to a section on this page
    }
  };
  return (
    <>
      <header className="sticky top-0 z-50 border-b border-[#49205E]/10 bg-[#faf6fd]/95 text-[#2b1238] backdrop-blur">
        <div className={`${wrap} flex items-center justify-between gap-3 py-2`}>
          <button onClick={() => jump("home")} className="flex items-center gap-3 text-left">
            <img src="/image/logo.png" alt="" className="h-11 w-11 rounded-xl bg-white object-contain" />
            <span className="font-extrabold leading-tight">
              Code Excellence
              <span className="block text-xs font-medium text-[#BC579E]">EdTech Platform</span>
            </span>
          </button>

          <button
            onClick={() => setOpen(!open)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className="rounded-xl p-2 lg:hidden"
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>

          <div className={`${open ? "flex" : "hidden"} absolute inset-x-0 top-full max-h-[calc(100svh-64px)] flex-col gap-4 overflow-y-auto border-b bg-[#faf6fd] p-5 shadow-lg lg:static lg:flex lg:max-h-none lg:flex-1 lg:flex-row lg:items-center lg:justify-between lg:overflow-visible lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none`}>
            <nav className="flex flex-col gap-1 text-sm font-semibold lg:mx-auto lg:flex-row lg:gap-6">
              {NAV.map(([name, id]) => (
                <button key={id} onClick={() => jump(id)} className="py-2 text-left hover:text-[#BC579E]">{name}</button>
              ))}
            </nav>
            <div className="grid grid-cols-2 gap-2 lg:flex">
              <button onClick={() => router.push("/student_login")} className={`${pill} bg-[#49205E] px-4 py-2 text-white`}>Student Login</button>
              <button onClick={() => router.push("/school-login")} className={`${pill} border-2 border-[#49205E] px-4 py-2`}>School Login</button>
            </div>
          </div>
        </div>
      </header>

      <section id="home" className="flex min-h-[calc(100svh-64px)] scroll-mt-20 items-center overflow-hidden bg-[#49205E] text-white">
        <div className={`${wrap} grid items-center gap-10 py-8 lg:grid-cols-[1.2fr_0.8fr] lg:py-6`}>
          <div className="text-center lg:text-left">
            <h1 className="text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl xl:text-6xl">
              Transform Students Into Coding Champions
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg lg:mx-0">
              India's most advanced multi-tenant EdTech platform with AI-powered adaptive learning, real-time assessments, and certification programs.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start">
              <button onClick={() => router.push("/student_login")} className={`${pill} bg-[#c8e03a] px-6 py-3 text-[#1f1029]`}>Start Learning Free</button>
              <button onClick={() => go("courses")} className={`${pill} border-2 border-white/60 px-6 py-3`}>Explore Courses</button>
            </div>
          </div>
          <HeroShowcase />
        </div>
      </section>
    </>
  );
}

// ---------- New design: learning paths ----------
const COURSES = [
  ["Scratch 3", "Beginner", "1,247", "scratch", "#c8e03a", "#1f1029"],
  ["Python Basics", "Intermediate", "856", "python", "#49205E", "#ffffff"],
  ["Web Development", "Advanced", "643", "web", "#BC579E", "#ffffff"],
  ["App Development", "Professional", "412", "app", "#2b1238", "#ffffff"],
];

function TopSections() {
  const router = useRouter();

  return (
    <>
      <FirstView />
      <section id="courses" className="scroll-mt-20 bg-[#faf6fd] py-12 text-[#2b1238] sm:py-20">
        <div className={wrap}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-4xl">Structured Learning Paths</h2>
              <p className="mt-2 text-[#2b1238]/70">From Scratch to Professional Development</p>
            </div>
            <button onClick={() => router.push("/courses")} className="w-full rounded-full bg-[#49205E] px-6 py-3 text-sm font-bold text-white sm:w-auto">
              View All Courses
            </button>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-6 lg:grid-cols-4">
            {COURSES.map(([title, level, count, image, bg, fg]) => (
              <button
                key={title}
                onClick={() => router.push("/courses")}
                className="min-w-0 rounded-3xl p-3 text-left shadow-lg transition duration-300 hover:-translate-y-2 hover:-rotate-2 hover:shadow-2xl sm:p-4"
                style={{ background: bg, color: fg }}
              >
                <img src={`/image/${image}.svg`} alt={title} className="aspect-square w-full rounded-2xl border-4 border-white object-cover" />
                <p className="mt-3 text-xs opacity-80 sm:mt-4 sm:text-sm">{level}</p>
                <h3 className="text-base font-extrabold leading-tight sm:text-xl">{title}</h3>
                <p className="mt-2 text-xs font-semibold sm:text-sm">{count} enrolled</p>
              </button>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

// ---------- Old design: features, banner, footer ----------
const FEATURES = [
  [Sparkles, "AI-Powered Adaptive Learning", "Personalized learning paths based on student performance and learning style", "bg-[#f7fbdc] border-[#c8e03a]/60", "bg-[#c8e03a] text-gray-900"],
  [ShieldCheck, "Multi-Tenant Architecture", "Secure isolated environments for schools with complete data privacy", "bg-purple-50 border-purple-200", "bg-[#49205E] text-white"],
  [Bookmark, "Certified Programs", "Industry-recognized certificates with national ranking system", "bg-pink-50 border-pink-200", "bg-[#BC579E] text-white"],
  [BarChart3, "Advanced Analytics", "Real-time insights and detailed progress tracking for teachers and students", "bg-sky-50 border-sky-200", "bg-sky-500 text-white"],
  [Users, "Expert Mentorship", "Access to experienced instructors and peer learning communities", "bg-orange-50 border-orange-200", "bg-orange-500 text-white"],
  [Zap, "Interactive Projects", "Hands-on coding projects and real-world application challenges", "bg-emerald-50 border-emerald-200", "bg-emerald-500 text-white"],
];

function Features() {
  const track = useRef(null);
  const [paused, setPaused] = useState(false);
  const move = (dir) => {
    const t = track.current;
    if (!t) return;
    const step = t.children[0].offsetWidth + 16;
    const atEnd = t.scrollLeft >= t.scrollWidth - t.clientWidth - 5;
    if (dir > 0 && atEnd) t.scrollTo({ left: 0, behavior: "smooth" });
    else t.scrollBy({ left: dir * step, behavior: "smooth" });
  };
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => move(1), 3000);
    return () => clearInterval(id);
  }, [paused]);
  const arrow = "flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white shadow-sm hover:bg-[#49205E] hover:text-white";

  return (
    <section id="features" className="scroll-mt-20 bg-white py-12 text-gray-900 sm:py-16">
      <div className="mx-auto max-w-7xl px-5 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="mb-2 text-2xl font-extrabold sm:text-3xl">Learning That Makes a Difference</h2>
            <p className="text-gray-500">Comprehensive learning ecosystem designed for success</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => move(-1)} aria-label="Previous" className={arrow}><ChevronLeft className="h-4 w-4" /></button>
            <button onClick={() => move(1)} aria-label="Next" className={arrow}><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
        <div
          ref={track}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onTouchStart={() => setPaused(true)}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto py-3 [scrollbar-width:none]"
        >
          {FEATURES.map(([Icon, title, text, card, tile]) => (
            <div key={title} className={`flex-none basis-[85%] snap-start rounded-2xl border-2 p-5 transition hover:-translate-y-1.5 hover:shadow-lg sm:basis-[calc(50%-0.5rem)] lg:basis-[calc(25%-0.75rem)] ${card}`}>
              <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${tile}`}><Icon className="h-6 w-6" /></div>
              <h3 className="mb-1.5 font-bold leading-snug">{title}</h3>
              <p className="text-sm leading-relaxed text-gray-600">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTA() {
  const router = useRouter();
  return (
    <section className="bg-gradient-to-br from-[#49205E] via-[#BC579E] to-[#49205E] px-5 py-16 text-center text-white sm:py-28">
      <Rocket className="mx-auto mb-6 h-12 w-12 sm:mb-8 sm:h-16 sm:w-16" strokeWidth={1.2} />
      <h2 className="mb-5 text-3xl font-extrabold sm:text-5xl">Ready to Transform Education?</h2>
      <p className="mx-auto mb-8 max-w-xl text-base text-white/70 sm:mb-10 sm:text-lg">Join thousands of students and schools already learning with Code Excellence</p>
      <button onClick={() => router.push("/school-login")} className="w-full max-w-xs rounded-xl bg-[#c8e03a] px-8 py-3 font-bold text-gray-900 shadow-xl hover:bg-[#b8d030] sm:w-auto">Get Started Today</button>
    </section>
  );
}

function Footer() {
  const router = useRouter();
  const link = "text-left text-gray-500 hover:text-gray-900";
  const title = "mb-2 font-bold text-gray-900";
  return (
    <footer id="contact" className="border-t border-gray-100 bg-gray-50 text-sm">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-6 md:py-16">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4 md:gap-10">
          <div className="col-span-2 md:col-span-1">
            <button onClick={() => go("home")} className="mb-4 flex items-center gap-3 text-left">
              <img src="/image/logo.png" alt="" className="h-10 w-10 rounded-xl object-contain" />
              <span className="text-base font-bold text-gray-900">Code Excellence<span className="block text-xs font-normal text-purple-600">EdTech Platform</span></span>
            </button>
            <p className="text-gray-500">Empowering students with cutting-edge coding education</p>
          </div>
          <div className="flex flex-col items-start gap-3">
            <h4 className={title}>Quick Links</h4>
            <button onClick={() => go("home")} className={link}>Home</button>
            <button onClick={() => router.push("/courses")} className={link}>Courses</button>
            <button onClick={() => go("features")} className={link}>Features</button>
            <button onClick={() => router.push("/refund-policy")} className={link}>Refund Cancellation Policy</button>
            <button onClick={() => go("contact")} className={link}>Contact Us</button>
          </div>
          <div className="flex flex-col items-start gap-3">
            <h4 className={title}>Resources</h4>
            {["Documentation", "Help Center", "Community", "Blog"].map((l) => <a key={l} href="#" className={link}>{l}</a>)}
          </div>
          <div className="col-span-2 md:col-span-1">
            <h4 className={`${title} !mb-5`}>Contact</h4>
            <p className="mb-1 break-words text-gray-500">info@codeexcellence.com</p>
            <p className="mb-5 text-gray-500">+91 98765 43210</p>
            <div className="flex gap-3">
              {[["Facebook", "f"], ["Twitter", "t"], ["LinkedIn", "in"], ["Instagram", "ig"]].map(([name, short]) => (
                <a key={name} href="#" aria-label={name} className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-800 font-bold text-white hover:bg-purple-900">{short}</a>
              ))}
            </div>
          </div>
        </div>
        <p className="mt-10 border-t border-gray-200 pt-6 text-center text-gray-400">© {new Date().getFullYear()} Code Excellence. All rights reserved.</p>
      </div>
    </footer>
  );
}

function BackToTop() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const toggle = () => setVisible(window.scrollY > 300);
    window.addEventListener("scroll", toggle);
    return () => window.removeEventListener("scroll", toggle);
  }, []);
  if (!visible) return null;
  return (
    <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Back to top" className="fixed bottom-4 right-4 z-40 rounded-full bg-purple-700 p-3 text-white shadow-lg hover:bg-purple-800 sm:bottom-6 sm:right-6">
      <ArrowUp className="h-5 w-5" />
    </button>
  );
}

export default function Home() {
  return (
    <div>
      <TopSections />
      <Features />
      <CTA />
      <Footer />
      <BackToTop />
    </div>
  );
}