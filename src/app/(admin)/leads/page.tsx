import Link from "next/link";
import { prisma } from "@/lib/db";
import { ago } from "@/components/Pill";
import { setLeadStatus } from "../../actions";

export const dynamic = "force-dynamic";
const STATUSES = ["New", "Contacted", "Booked", "Not interested"];

export default async function Leads() {
  const rows = await prisma.lead.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="space-y-5">
      <div>
        <h1 className="glow-text text-3xl font-semibold tracking-tight">Leads</h1>
        <p className="text-sm text-slate-400">People who asked to be called back from the chat.</p>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-white/[0.03] text-left text-xs uppercase tracking-wide text-slate-400">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Note</th>
              <th className="px-4 py-3">When</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {rows.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-3 font-medium">
                  {l.conversationId ? (
                    <Link className="hover:underline" href={`/conversations/${l.conversationId}`}>
                      {l.name}
                    </Link>
                  ) : (
                    l.name
                  )}
                  {l.email && <p className="text-xs font-normal text-slate-400">{l.email}</p>}
                </td>
                <td className="px-4 py-3">
                  <a className="text-sky-300" href={`tel:${l.phone.replace(/\s/g, "")}`}>
                    {l.phone}
                  </a>
                </td>
                <td className="px-4 py-3 text-slate-300">{l.note || "–"}</td>
                <td className="px-4 py-3 text-slate-400">{ago(l.createdAt)}</td>
                <td className="px-4 py-3">
                  <form action={setLeadStatus} className="flex gap-1">
                    <input type="hidden" name="id" value={l.id} />
                    <select name="status" defaultValue={l.status} className="rounded-md border border-white/10 px-2 py-1 text-sm">
                      {STATUSES.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                    <button className="rounded-md px-2 text-xs text-sky-300 hover:bg-sky-500/10">Save</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
