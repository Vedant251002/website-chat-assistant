"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Overview", icon: "▦" },
  { href: "/conversations", label: "Conversations", icon: "💬" },
  { href: "/leads", label: "Leads", icon: "☎" },
  { href: "/knowledge", label: "What it knows", icon: "📄" },
  { href: "/install", label: "Add to your website", icon: "</>" },
];

export function Nav() {
  const path = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {LINKS.map((l) => {
        const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${active ? "bg-sky-500/10 font-medium text-sky-300" : "text-slate-300 hover:bg-white/[0.06]"}`}
          >
            <span className="w-6 text-center text-xs">{l.icon}</span>
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
