import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { saveSettings } from "../../actions";

export const dynamic = "force-dynamic";

export default async function Install() {
  const site = await prisma.site.findFirstOrThrow();
  const h = headers();
  const origin = process.env.PUBLIC_URL ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const snippet = `<script src="${origin}/widget.js" data-site-key="${site.key}" data-color="${site.color}" async></script>`;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="glow-text text-3xl font-semibold tracking-tight">Add to your website</h1>
        <p className="text-sm text-slate-400">Paste this one line just before &lt;/body&gt; on your website, or in the &ldquo;custom code&rdquo; box of WordPress, Wix or Shopify.</p>
      </div>
      <pre className="card overflow-x-auto p-4 text-xs">{snippet}</pre>
      <a href="/demo-site" target="_blank" className="btn-outline">
        See it on a sample website
      </a>
      <form action={saveSettings} className="card grid gap-4 p-5 text-sm md:grid-cols-2">
        <label className="block">
          <span className="text-slate-300">Business name</span>
          <input name="name" defaultValue={site.name} className="input mt-1" />
        </label>
        <label className="block">
          <span className="text-slate-300">Colour</span>
          <input name="color" type="color" defaultValue={site.color} className="mt-1 h-10 w-20 rounded border border-white/15" />
        </label>
        <label className="block md:col-span-2">
          <span className="text-slate-300">First message</span>
          <input name="greeting" defaultValue={site.greeting} className="input mt-1" />
        </label>
        <label className="block md:col-span-2">
          <span className="text-slate-300">When it can&apos;t answer, or someone wants a call</span>
          <input name="leadPrompt" defaultValue={site.leadPrompt} className="input mt-1" />
        </label>
        <div>
          <button className="btn-primary">Save</button>
        </div>
      </form>
    </div>
  );
}
