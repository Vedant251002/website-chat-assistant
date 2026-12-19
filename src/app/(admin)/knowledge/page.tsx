import { prisma } from "@/lib/db";
import { AddTextForm, AddUrlForm } from "@/components/KnowledgeForms";
import { deleteSource } from "../../actions";

export const dynamic = "force-dynamic";

export default async function Knowledge() {
  const sources = await prisma.source.findMany({ orderBy: { createdAt: "asc" }, include: { _count: { select: { chunks: true } } } });
  return (
    <div className="space-y-5">
      <div>
        <h1 className="glow-text text-3xl font-semibold tracking-tight">What it knows</h1>
        <p className="text-sm text-slate-400">The assistant answers only from these pages. If something isn&apos;t here, it says so and offers a call back.</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card space-y-3 p-5">
          <h2 className="font-semibold">Add a page from your website</h2>
          <AddUrlForm />
        </section>
        <section className="card space-y-3 p-5">
          <h2 className="font-semibold">Or write the answers yourself</h2>
          <AddTextForm />
        </section>
      </div>
      <div className="card divide-y divide-white/5">
        {sources.map((s) => (
          <div key={s.id} className="flex items-start justify-between gap-4 px-5 py-3">
            <div className="min-w-0">
              <p className="font-medium">{s.title}</p>
              <p className="truncate text-sm text-slate-400">
                {s.url ?? "Written in the dashboard"} · {s._count.chunks} parts
              </p>
              <p className="mt-1 line-clamp-2 text-sm text-slate-300">{s.text.replace(/^#+\s*/gm, "").replace(/\n+/g, " · ").slice(0, 220)}</p>
            </div>
            <form action={deleteSource}>
              <input type="hidden" name="id" value={s.id} />
              <button className="text-xs text-rose-400 hover:underline">Remove</button>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}
