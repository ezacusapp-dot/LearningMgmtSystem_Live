import { prisma, fail } from "../../../../../lib/heroStore";

// [name] is the card id.
export async function GET(_req, { params }) {
  const { name } = await params;
  const card = await prisma.heroCard.findUnique({
    where: { id: name },
    select: { imageData: true, imageType: true },
  });
  if (!card) return fail("Not found.", 404);
  return new Response(card.imageData, {
    headers: { "Content-Type": card.imageType, "Cache-Control": "public, max-age=31536000, immutable" },
  });
}