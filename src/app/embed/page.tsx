import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ChatWindow } from "@/components/ChatWindow";

export const dynamic = "force-dynamic";

const SUGGESTIONS = ["What are your timings?", "How much does it cost?", "Book an appointment"];

export default async function Embed({ searchParams }: { searchParams: { key?: string; page?: string } }) {
  const site = searchParams.key ? await prisma.site.findUnique({ where: { key: searchParams.key } }) : null;
  if (!site) notFound();
  return <ChatWindow siteKey={site.key} name={site.name} greeting={site.greeting} color={site.color} page={searchParams.page?.slice(0, 500) ?? null} suggestions={SUGGESTIONS} />;
}
