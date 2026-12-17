import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  // answer key is never sent to students
  const data = await prisma.mockQuestion.findMany({
    orderBy: { slot: 'asc' }, select: { slot: true, text: true, options: true },
  });
  return NextResponse.json({ status: true, data });
}
