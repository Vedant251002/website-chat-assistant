import Link from "next/link";
import { prisma } from "@/lib/db";
import { ago, LEAD_TONE, Pill } from "@/components/Pill";

export const dynamic = "force-dynamic";

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="card p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-sm text-slate-400">{sub}</p>
    </div>
  );
}

export default async function Overview() {
  const since = new Date(Date.now() - 7 * 86_400_000);
  const [conversations, replies, leads, recentLeads, unanswered] = await Promise.all([
    prisma.conversation.count({ where: { startedAt: { gte: since } } }),
    prisma.message.findMany({ where: { role: "assistant", createdAt: { gte: since }, conversation: { messages: { some: { role: "visitor" } } } }, select: { answered: true } }),
    prisma.lead.count({ where: { createdAt: { gte: since } } }),
    prisma.lead.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.message.findMany({ where: { role: "assistant", answered: false }, orderBy: { createdAt: "desc" }, take: 30, select: { conversationId: true, createdAt: true } }),
  ]);
  const answeredPct = replies.length ? Math.round((replies.filter((r) => r.answered).length / replies.length) * 100) : 0;

  // The visitor question just before each "I'm not sure" reply.
  const questions = await Promise.all(
    unanswered.map((u) =>
      prisma.message.findFirst({ where: { conversationId: u.conversationId, role: "visitor", createdAt: { lte: u.createdAt } }, orderBy: { createdAt: "desc" } }),
    ),
  );
  const seen = new Set<string>();
  const gaps = questions.filter((q) => q && !seen.has(q.text.toLowerCase()) && seen.add(q.text.toLowerCase())).slice(0, 6);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="glow-text text-3xl font-semibold tracking-tight">Overview</h1>
        <p className="text-sm text-slate-400">The last 7 days on your website chat.</p>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Chats" value={String(conversations)} sub="Visitors who asked something" />
        <Stat label="Answered" value={`${answeredPct}%`} sub="Of questions, from your pages" />
        <Stat label="Leads" value={String(leads)} sub="Left a number for a call back" />
        <Stat label="Not answered" value={String(replies.filter((r) => !r.answered).length)} sub="Questions to add answers for" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">New leads</h2>
            <Link href="/leads" className="text-sm text-sky-300">
              All leads
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-white/5">
            {recentLeads.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="font-medium">
                    {l.name} <span className="font-normal text-slate-400">· {l.phone}</span>
                  </p>
                  <p className="truncate text-sm text-slate-400">{l.note || "No note"} · {ago(l.createdAt)}</p>
                </div>
                <Pill tone={LEAD_TONE[l.status as keyof typeof LEAD_TONE] ?? "slate"}>{l.status}</Pill>
              </li>
            ))}
          </ul>
        </section>
        <section className="card p-5">
          <h2 className="font-semibold">Questions it couldn&apos;t answer</h2>
          <p className="text-sm text-slate-400">Add these answers to your pages and the assistant will know them next time.</p>
          <ul className="mt-3 space-y-2">
            {gaps.map((q) => (
              <li key={q!.id} className="flex items-center justify-between gap-3 rounded-lg bg-amber-500/10 px-3 py-2 text-sm">
                <Link href={`/conversations/${q!.conversationId}`} className="text-amber-300 hover:underline">
                  &ldquo;{q!.text}&rdquo;
                </Link>
                <span className="shrink-0 text-xs text-amber-300">{ago(q!.createdAt)}</span>
              </li>
            ))}
            {gaps.length === 0 && <li className="text-sm text-slate-400">Nothing yet. Every question was answered.</li>}
          </ul>
          <Link href="/knowledge" className="btn-outline mt-4">
            Add an answer
          </Link>
        </section>
      </div>
    </div>
  );
}
