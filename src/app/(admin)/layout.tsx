import { Nav } from "@/components/Nav";
import { prisma } from "@/lib/db";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const site = await prisma.site.findFirst();
  return (
    <div className="flex min-h-screen">
      <div className="hidden w-60 shrink-0 border-r border-white/10 bg-white/[0.04] md:block">
        <aside className="sticky top-0 flex h-screen flex-col px-4 py-6">
          <div className="mb-8 flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl logo-glow text-lg text-white">💬</div>
            <div>
              <p className="font-semibold leading-tight">Chat Assistant</p>
              <p className="text-xs text-slate-400">{site?.name ?? "Your website"}</p>
            </div>
          </div>
          <Nav />
        </aside>
      </div>
      <main className="flex-1 overflow-x-hidden">
        <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">{children}</div>
      </main>
    </div>
  );
}
