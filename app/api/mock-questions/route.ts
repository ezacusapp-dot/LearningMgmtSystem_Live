import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isInterest } from '@/lib/mock-test';

// TODO: add your admin login check to GET, POST and DELETE before going live
const fail = (message: string) => NextResponse.json({ status: false, message }, { status: 400 });

export async function GET() {
  return NextResponse.json({ status: true, data: await prisma.mockQuestion.findMany({ orderBy: { slot: 'asc' } }) });
}

export async function POST(req: Request) {
  const { slot, text, options, answer } = await req.json();
  if (!Number.isInteger(slot) || slot < 1 || slot > 20) return fail('Slot must be 1 to 20');
  if (!text?.trim() || !Array.isArray(options) || options.length !== 4 || options.some((o) => !String(o).trim()))
    return fail('Fill the question and all 4 options');
  if (!isInterest(slot) && ![0, 1, 2, 3].includes(answer)) return fail('Choose the correct answer');
  const data = { text: text.trim(), options, answer: isInterest(slot) ? null : answer };
  await prisma.mockQuestion.upsert({ where: { slot }, update: data, create: { slot, ...data } });
  return NextResponse.json({ status: true });
}

export async function DELETE(req: Request) {
  const slot = Number(new URL(req.url).searchParams.get('slot'));
  await prisma.mockQuestion.deleteMany({ where: { slot } });
  return NextResponse.json({ status: true });
}