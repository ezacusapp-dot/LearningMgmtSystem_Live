import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { score } from '@/lib/mock-test';

const fail = (message: string) => NextResponse.json({ status: false, message }, { status: 400 });

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const name = String(body?.name ?? '').trim().slice(0, 80);
  const grade = Number(body?.grade);
  if (!name || !Number.isInteger(grade) || grade < 3 || grade > 12) return fail('Enter your name and a grade from 3 to 12');
  const qs = await prisma.mockQuestion.findMany();
  if (qs.length !== 20) return fail('The exam is not ready yet');
  const answers = body.answers ?? {};
  if (!qs.every((q) => [0, 1, 2, 3].includes(answers[q.slot]))) return fail('Answer all 20 questions');
  const result = score(qs, answers);
  await prisma.mockAttempt.create({ data: { studentName: name, grade, answers, result } });
  return NextResponse.json({ status: true, data: result });
}
