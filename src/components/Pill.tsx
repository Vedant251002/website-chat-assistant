export function Pill({ tone, children }: { tone: "green" | "amber" | "sky" | "slate" | "rose"; children: React.ReactNode }) {
  const t = { green: "bg-emerald-500/10 text-emerald-300", amber: "bg-amber-500/10 text-amber-300", sky: "bg-sky-500/10 text-sky-300", slate: "bg-white/[0.06] text-slate-300", rose: "bg-rose-500/10 text-rose-300" }[tone];
  return <span className={`pill ${t}`}>{children}</span>;
}

export const LEAD_TONE = { New: "sky", Contacted: "amber", Booked: "green", "Not interested": "slate" } as const;

export function ago(d: Date, now = new Date()) {
  const m = Math.round((now.getTime() - d.getTime()) / 60_000);
  if (m < 60) return `${Math.max(1, m)} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}
