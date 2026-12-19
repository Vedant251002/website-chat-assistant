import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { answer } from "@/lib/answer";
import { allow } from "@/lib/limit";

export const dynamic = "force-dynamic";

const input = z.object({
  siteKey: z.string().min(1).max(64),
  visitorId: z.string().min(8).max(64),
  conversationId: z.number().int().positive().nullable().optional(),
  pageUrl: z.string().max(500).nullable().optional(),
  message: z.string().trim().min(1).max(500),
});

export async function POST(req: Request) {
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please type a shorter message." }, { status: 400 });
  const { siteKey, visitorId, conversationId, pageUrl, message } = parsed.data;
  if (!allow(visitorId)) return NextResponse.json({ error: "You're sending messages very fast. Please wait a moment." }, { status: 429 });

  const site = await prisma.site.findUnique({ where: { key: siteKey } });
  if (!site) return NextResponse.json({ error: "Unknown site" }, { status: 404 });

  let conversation = conversationId
    ? await prisma.conversation.findFirst({ where: { id: conversationId, siteId: site.id, visitorId } })
    : null;
  conversation ??= await prisma.conversation.create({ data: { siteId: site.id, visitorId, pageUrl: pageUrl ?? null } });

  const previous = await prisma.message.findFirst({ where: { conversationId: conversation.id, role: "visitor" }, orderBy: { createdAt: "desc" } });
  await prisma.message.create({ data: { conversationId: conversation.id, role: "visitor", text: message } });
  const reply = await answer(site.id, message, previous?.text ?? "");
  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      role: "assistant",
      text: reply.text,
      sources: JSON.stringify(reply.sources),
      answered: reply.answered,
      askForContact: reply.askForContact,
    },
  });
  return NextResponse.json({ conversationId: conversation.id, reply });
}
