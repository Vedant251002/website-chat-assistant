import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { allow } from "@/lib/limit";

export const dynamic = "force-dynamic";

const input = z.object({
  siteKey: z.string().min(1).max(64),
  visitorId: z.string().min(8).max(64),
  conversationId: z.number().int().positive().nullable().optional(),
  name: z.string().trim().min(2, "Please add your name").max(80),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s-]{6,18}$/, "Please add a phone number we can call"),
  email: z.string().trim().email("That email doesn't look right").max(120).optional().or(z.literal("")),
  note: z.string().trim().max(500).optional(),
});

export async function POST(req: Request) {
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Please check the form" }, { status: 400 });
  const d = parsed.data;
  if (!allow(`lead:${d.visitorId}`, 3, 10 * 60_000)) return NextResponse.json({ error: "Thanks, we already have your details." }, { status: 429 });

  const site = await prisma.site.findUnique({ where: { key: d.siteKey } });
  if (!site) return NextResponse.json({ error: "Unknown site" }, { status: 404 });
  const conversation = d.conversationId
    ? await prisma.conversation.findFirst({ where: { id: d.conversationId, siteId: site.id, visitorId: d.visitorId }, include: { lead: true } })
    : null;

  const data = { name: d.name, phone: d.phone, email: d.email || null, note: d.note ?? "" };
  if (conversation?.lead) await prisma.lead.update({ where: { id: conversation.lead.id }, data });
  else await prisma.lead.create({ data: { ...data, siteId: site.id, conversationId: conversation?.id ?? null } });

  if (conversation)
    await prisma.message.create({
      data: { conversationId: conversation.id, role: "assistant", text: `Thanks ${d.name}! The ${site.name} team will call you on ${d.phone} soon.` },
    });
  return NextResponse.json({ ok: true, text: `Thanks ${d.name}! The ${site.name} team will call you on ${d.phone} soon.` });
}
