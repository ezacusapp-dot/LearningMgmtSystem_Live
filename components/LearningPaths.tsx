'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Brain, ChevronDown, Check, Gamepad2, Globe, Smartphone, Terminal, X } from 'lucide-react';

// [title, grades, summary, points]
type Step = [string, string, string, string[]];

const PATHS = [
  {
    id: 'foundations', name: 'Coding Foundations', Icon: Brain,
    tagline: 'Learn the basics, think logically, solve problems.',
    steps: [
      ['Computer Basics', 'Start here', 'Pre-requisites of coding.', ['Parts of a computer', 'Using mouse and keyboard', 'Files and folders', 'Internet basics', 'Safe and responsible use']],
      ['Logic Building: Part 1', 'Grades 1–2', 'Problem solving and logic building.', ['Patterns and sequences', 'Simple logic', 'Step-by-step instructions', 'Basic algorithms']],
      ['Logic Building: Part 2', 'Grades 3–4', 'Problem solving and logic building.', ['Logical thinking', 'Decision making', 'Problem solving', 'Flowcharts']],
      ['Logic Building: Part 3', 'Grades 5–6', 'Problem solving and logic building.', ['Advanced logic', 'Complex problems', 'Algorithm design', 'Real-life challenges']],
    ] as Step[],
  },
  {
    id: 'web', name: 'Web Development', Icon: Globe,
    tagline: 'From visual coding to real websites.',
    steps: [
      ['Edublocks', 'Grades 3–4', 'Visual block coding.', ['Learn with blocks', 'Create fun programs', 'Build confidence']],
      ['Web Design with Bootstrap', 'Grades 5–6', 'Modern, responsive design.', ['Design modern web pages', 'Use Bootstrap styles', 'Make responsive sites']],
      ['Web Development', 'Grades 6–8', 'Real websites with code.', ['Learn HTML, CSS and JS', 'Build interactive sites', 'Explore web projects']],
      ['Web Development for AI', 'Grades 7–8+', 'Smarter web apps.', ['Build smart web apps', 'Use AI tools', 'Create next-gen solutions']],
    ] as Step[],
  },
  {
    id: 'python', name: 'Python Programming', Icon: Terminal,
    tagline: 'From visual coding to data science.',
    steps: [
      ['Edublocks', 'Grades 3–4', 'Start with block-based Python coding.', ['Create fun programs', 'Explore concepts', 'Build confidence']],
      ['Python Basics', 'Grades 5–6', 'Learn the fundamentals of Python.', ['Write simple programs', 'Use data and logic', 'Solve real-life problems']],
      ['Python with OOP', 'Grades 7–8', 'Organize code with objects.', ['Create classes and objects', 'Build modular programs', 'Design bigger projects']],
      ['Python for AI Apps', 'Grades 7–8', 'Explore AI with Python.', ['Use AI tools and libraries', 'Build smart apps', 'Work on real-world AI']],
      ['Python for Data Science', 'Grades 8+', 'Turn data into insights.', ['Analyze data with Python', 'Visualize results', 'Discover patterns']],
    ] as Step[],
  },
  {
    id: 'game', name: 'Game Development', Icon: Gamepad2,
    tagline: 'From creative ideas to exciting games.',
    steps: [
      ['Scratch Jr', 'Grades 1–2', 'Create fun games with block coding.', ['Animate characters', 'Explore game ideas', 'Build interactive stories']],
      ['Scratch 3.0', 'Grades 3–4', 'Build engaging games.', ['Create games and stories', 'Use advanced blocks', 'Share your projects']],
      ['Microsoft Arcade', 'Grades 4–6', 'Design and play games.', ['Explore game concepts', 'Create 2D games', 'Learn through challenges']],
      ['Godot', 'Grades 7+', 'Develop advanced games.', ['Build 2D and 3D games', 'Use real game assets', 'Bring your ideas to life']],
    ] as Step[],
  },
  {
    id: 'app', name: 'App Development', Icon: Smartphone,
    tagline: 'From blocks to powerful apps.',
    steps: [
      ['Code.org', 'Grades 3–4', 'Block-based coding and simple apps.', ['Think like a coder', 'Create interactive projects', 'Build confidence']],
      ['Thunkable', 'Grades 5–7', 'Real mobile apps on a visual platform.', ['Design interactive apps', 'Use sensors and logic', 'Bring ideas to life']],
      ['Flutter Basics', 'Grades 7+', 'Beautiful, performant apps.', ['Use Dart programming', 'Create modern apps', 'Explore advanced UI']],
      ['Flutter Advanced', 'Grades 8+', 'Advanced Flutter concepts.', ['Build complex apps', 'Work with APIs and more', 'Get ready for real projects']],
    ] as Step[],
  },
];

const TONES = [
  { top: 'border-t-blue-500', dot: 'bg-blue-600' },
  { top: 'border-t-purple-500', dot: 'bg-purple-600' },
  { top: 'border-t-green-500', dot: 'bg-green-600' },
  { top: 'border-t-orange-500', dot: 'bg-orange-600' },
  { top: 'border-t-teal-500', dot: 'bg-teal-600' },
];

interface Props {
  open: boolean;
  onClose: () => void;
  isDarkMode: boolean;
}

export default function LearningPaths({ open, onClose, isDarkMode }: Props) {
  const [active, setActive] = useState<string | null>('foundations');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [open]);

  const card = isDarkMode ? 'bg-[#2a1635] border-purple-500/20' : 'bg-white border-purple-200';
  const inner = isDarkMode ? 'bg-[#1a0b1f] border-purple-500/20' : 'bg-gray-50 border-gray-200';
  const text = isDarkMode ? 'text-white' : 'text-gray-900';
  const sub = isDarkMode ? 'text-gray-300' : 'text-gray-600';

  return (
    <MotionConfig reducedMotion="user">
      <div ref={ref} id="learning-paths" className="scroll-mt-24">
        <AnimatePresence initial={false}>
          {open && (
            <motion.section
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-8">
                <div className="flex items-center justify-between mb-4">
                  <h2 className={`text-2xl sm:text-3xl font-bold ${text}`}>Learning paths</h2>
                  <button onClick={onClose} aria-label="Close learning paths" className={`p-2 rounded-lg border ${card} ${text}`}>
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-3">
                  {PATHS.map(({ id, name, tagline, Icon, steps }) => {
                    const expanded = active === id;
                    return (
                      <div key={id} className={`rounded-2xl border-2 overflow-hidden ${card}`}>
                        <button
                          onClick={() => setActive(expanded ? null : id)}
                          aria-expanded={expanded}
                          className="w-full flex items-center gap-4 p-4 sm:p-5 text-left focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#BC579E]"
                        >
                          <span className="p-3 rounded-xl bg-[#49205E] text-[#D9E254]">
                            <Icon className="w-6 h-6" />
                          </span>
                          <span className="flex-1">
                            <span className={`block font-bold text-base sm:text-lg ${text}`}>{name}</span>
                            <span className={`block text-xs sm:text-sm ${sub}`}>{tagline}</span>
                          </span>
                          <ChevronDown className={`w-5 h-5 transition-transform ${sub} ${expanded ? 'rotate-180' : ''}`} />
                        </button>

                        <AnimatePresence initial={false}>
                          {expanded && (
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: 'auto' }}
                              exit={{ height: 0 }}
                              className="overflow-hidden"
                            >
                              <ol className="grid sm:grid-cols-2 xl:flex gap-4 p-4 sm:p-5 pt-1 sm:pt-1">
                                {steps.map(([title, grades, summary, points], i) => (
                                  <li key={title} className={`xl:flex-1 rounded-xl border border-t-4 p-4 ${inner} ${TONES[i].top}`}>
                                    <div className="flex items-center gap-2 mb-3">
                                      <span className={`w-7 h-7 rounded-full text-white text-sm font-bold flex items-center justify-center ${TONES[i].dot}`}>
                                        {i + 1}
                                      </span>
                                      <span className={`text-xs font-bold ${sub}`}>{grades}</span>
                                    </div>
                                    <h3 className={`font-bold mb-1 ${text}`}>{title}</h3>
                                    <p className={`text-xs mb-3 ${sub}`}>{summary}</p>
                                    <ul className="space-y-1.5">
                                      {points.map((p) => (
                                        <li key={p} className={`flex gap-2 text-xs ${sub}`}>
                                          <Check className="w-4 h-4 shrink-0 text-[#BC579E]" />
                                          {p}
                                        </li>
                                      ))}
                                    </ul>
                                  </li>
                                ))}
                              </ol>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}