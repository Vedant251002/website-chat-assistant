import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Conversation({ params }: { params: { id: string } }) {
  const c = await prisma.conversation.findUnique({ where: { id: Number(params.id) || 0 }, include: { messages: { orderBy: { createdAt: "asc" } }, lead: true, site: true } });
  if (!c) notFound();
  const time = (d: Date) => d.toLocaleString("en-IN", { timeZone: process.env.APP_TIME_ZONE ?? "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  return (
    <div className="space-y-5">
      <Link href="/conversations" className="text-sm text-sky-300">
        ← All conversations
      </Link>
      <div className="grid gap-5 lg:grid-cols-3">
        <section className="card space-y-3 p-5 lg:col-span-2">
          {c.messages.map((m) => {
            const sources = JSON.parse(m.sources) as { title: string }[];
            return (
              <div key={m.id} className={`flex ${m.role === "visitor" ? "justify-end" : ""}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${m.role === "visitor" ? "bg-sky-600 text-white" : m.answered ? "bg-white/[0.06]" : "bg-amber-500/10 ring-1 ring-amber-500/30"}`}>
                  <p className="whitespace-pre-line">{m.text}</p>
                  <p className={`mt-1 text-[11px] ${m.role === "visitor" ? "text-sky-200" : "text-slate-400"}`}>
                    {time(m.createdAt)}
                    {sources.length > 0 && ` · from ${sources.map((s) => s.title).join(", ")}`}
                    {!m.answered && " · not in your pages"}
                  </p>
                </div>
              </div>
            );
          })}
        </section>
        <section className="card h-fit space-y-2 p-5 text-sm">
          <h2 className="font-semibold">Details</h2>
          <p>
            <span className="text-slate-400">Started:</span> {time(c.startedAt)}
          </p>
          {c.pageUrl && (
            <p className="break-all">
              <span className="text-slate-400">On page:</span> {c.pageUrl}
            </p>
          )}
          {c.lead ? (
            <div className="rounded-lg bg-emerald-500/10 p-3">
              <p className="font-medium text-emerald-300">Left their details</p>
              <p>{c.lead.name}</p>
              <p>{c.lead.phone}</p>
              {c.lead.email && <p>{c.lead.email}</p>}
              {c.lead.note && <p className="text-slate-300">{c.lead.note}</p>}
            </div>
          ) : (
            <p className="text-slate-400">No contact details left.</p>
          )}
        </section>
      </div>
    </div>
  );
}
