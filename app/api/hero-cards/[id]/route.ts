import { prisma, FIELDS, toCard, parseCard, fail } from "../../../../lib/heroStore";

export async function PUT(req, { params }) {
  const { id } = await params;
  try {
    const data = await parseCard(await req.formData(), false);
    const card = await prisma.heroCard.update({ where: { id }, data, select: FIELDS });
    return Response.json(toCard(card));
  } catch (e) {
    return fail(e.code === "P2025" ? "Card not found." : e.message);
  }
}

export async function DELETE(_req, { params }) {
  const { id } = await params;
  const { count } = await prisma.heroCard.deleteMany({ where: { id } });
  return count ? Response.json({ ok: true }) : fail("Card not found.", 404);
}