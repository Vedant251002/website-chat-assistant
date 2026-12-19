import { prisma } from "./db";
import { chunkText } from "./search";

export async function addSource(siteId: number, source: { title: string; url?: string | null; text: string }) {
  const chunks = chunkText(source.text);
  if (!chunks.length) throw new Error("There is no text to learn from.");
  return prisma.source.create({
    data: { siteId, title: source.title.slice(0, 200), url: source.url ?? null, text: source.text, chunks: { create: chunks } },
  });
}
