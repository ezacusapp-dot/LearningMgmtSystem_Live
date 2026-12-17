import { PrismaClient } from "@prisma/client";

// One shared client, so dev reloads do not open new connections each time.
export const prisma = globalThis.prisma || new PrismaClient();
if (process.env.NODE_ENV !== "production") globalThis.prisma = prisma;

// Everything except the image bytes, to keep the list small.
export const FIELDS = {
  id: true, tab: true, title: true, level: true, text: true,
  bg: true, fg: true, order: true, visible: true, updatedAt: true,
};

// The ?v= part makes the browser fetch a new image after an update.
export const toCard = ({ updatedAt, ...card }) => ({
  ...card,
  photo: `/api/hero-cards/image/${card.id}?v=${updatedAt.getTime()}`,
});

export const fail = (error, status = 400) => Response.json({ error }, { status });

const TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function parseCard(form, imageRequired) {
  const get = (k) => String(form.get(k) || "").trim();
  const data = {
    tab: get("tab"), title: get("title"), level: get("level"), text: get("text"),
    bg: get("bg"), fg: get("fg"), order: parseInt(get("order"), 10) || 0,
    visible: get("visible") === "true",
  };
  if (!data.tab || !data.title || !data.text) throw new Error("Bottom name, heading and description are required.");

  const file = form.get("image");
  if (file && typeof file !== "string" && file.size > 0) {
    if (!TYPES.includes(file.type)) throw new Error("Use a JPG, PNG or WebP image.");
    if (file.size > 4 * 1024 * 1024) throw new Error("Image must be under 4 MB.");
    data.imageData = Buffer.from(await file.arrayBuffer());
    data.imageType = file.type;
  } else if (imageRequired) {
    throw new Error("Choose an image.");
  }
  return data;
}