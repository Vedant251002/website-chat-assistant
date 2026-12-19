import Link from "next/link";
import { prisma } from "@/lib/db";
import { ago, Pill } from "@/components/Pill";

export const dynamic = "force-dynamic";

export default async function Conversations() {
  const rows = await prisma.conversation.findMany({
    orderBy: { startedAt: "desc" },
    take: 100,
    include: { messages: { orderBy: { createdAt: "asc" } }, lead: true },
  });
  return (
    <div className="space-y-5">
      <h1 className="glow-text text-3xl font-semibold tracking-tight">Conversations</h1>
      <div className="card divide-y divide-white/5">
        {rows.map((c) => {
          const first = c.messages.find((m) => m.role === "visitor");
          const missed = c.messages.some((m) => m.role === "assistant" && !m.answered);
          return (
            <Link key={c.id} href={`/conversations/${c.id}`} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-white/[0.03]">
              <div className="min-w-0">
                <p className="truncate font-medium">{first?.text ?? "Opened the chat"}</p>
                <p className="text-sm text-slate-400">
                  {c.messages.filter((m) => m.role === "visitor").length} messages · {c.pageUrl ? new URL(c.pageUrl).pathname : "website"} · {ago(c.startedAt)}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                {missed && <Pill tone="amber">Couldn&apos;t answer</Pill>}
                {c.lead && <Pill tone="green">Lead: {c.lead.name}</Pill>}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
