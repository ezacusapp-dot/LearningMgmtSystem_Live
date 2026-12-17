export const TRACKS = ['Game Development', 'App Development', 'Web Development', 'Python Development'];
export const isInterest = (slot: number) => slot <= 8;
// 9-11 game (0), 12-14 app (1), 15-17 web (2), 18-20 python (3)
export const trackOf = (slot: number) => Math.floor((slot - 9) / 3);
export const sectionName = (slot: number) => (isInterest(slot) ? 'Your interests' : TRACKS[trackOf(slot)]);

export function score(questions: { slot: number; answer: number | null }[], answers: Record<number, number>) {
  const interest = [0, 0, 0, 0];
  const skill = [0, 0, 0, 0];
  for (const q of questions) {
    const a = answers[q.slot];
    if (isInterest(q.slot)) interest[a]++;
    else if (a === q.answer) skill[trackOf(q.slot)]++;
  }
  // Most correct wins; a tie is decided by interest, then by list order
  const ranked = TRACKS.map((track, i) => ({
    track, correct: skill[i], interest: Math.round((interest[i] / 8) * 100),
  })).sort((a, b) => b.correct - a.correct || b.interest - a.interest);
  // 1 mark each: 8 for answering interest questions + 12 for correct answers
  return { marks: 8 + skill.reduce((x, y) => x + y, 0), top: ranked.slice(0, 2) };
}
