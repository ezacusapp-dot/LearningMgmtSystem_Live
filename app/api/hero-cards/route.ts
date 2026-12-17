import { prisma, FIELDS, toCard, parseCard, fail } from "../../../lib/heroStore";

export const dynamic = "force-dynamic";

// The website gets visible cards. The admin page asks for all with ?all=1.
export async function GET(req) {
  const all = new URL(req.url).searchParams.has("all");
  const cards = await prisma.heroCard.findMany({
    where: all ? {} : { visible: true },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    select: FIELDS,
  });
  return Response.json(cards.map(toCard));
}

export async function POST(req) {
  try {
    const data = await parseCard(await req.formData(), true);
    const card = await prisma.heroCard.create({ data, select: FIELDS });
    return Response.json(toCard(card), { status: 201 });
  } catch (e) {
    return fail(e.message);
  }
}