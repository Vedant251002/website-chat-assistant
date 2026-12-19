"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { addSource } from "@/lib/knowledge";
import { fetchPage, PageError } from "@/lib/fetchPage";

async function site() {
  return prisma.site.findFirstOrThrow();
}

export async function addUrl(_prev: string | null, form: FormData): Promise<string | null> {
  const url = String(form.get("url") ?? "").trim();
  try {
    const page = await fetchPage(url);
    await addSource((await site()).id, { title: page.title || url, url: page.url, text: page.text });
  } catch (err) {
    return err instanceof PageError || err instanceof Error ? err.message : "Couldn't read that page.";
  }
  revalidatePath("/knowledge");
  return null;
}

export async function addText(_prev: string | null, form: FormData): Promise<string | null> {
  const input = z
    .object({ title: z.string().trim().min(2, "Add a title").max(200), text: z.string().trim().min(20, "Add a few sentences").max(100_000) })
    .safeParse(Object.fromEntries(form));
  if (!input.success) return input.error.issues[0].message;
  await addSource((await site()).id, input.data);
  revalidatePath("/knowledge");
  return null;
}

export async function deleteSource(form: FormData) {
  const id = Number(form.get("id"));
  const s = await site();
  await prisma.source.deleteMany({ where: { id, siteId: s.id } });
  revalidatePath("/knowledge");
}

export async function setLeadStatus(form: FormData) {
  const { id, status } = z.object({ id: z.coerce.number().int(), status: z.enum(["New", "Contacted", "Booked", "Not interested"]) }).parse(Object.fromEntries(form));
  await prisma.lead.update({ where: { id }, data: { status } });
  revalidatePath("/", "layout");
}

export async function saveSettings(form: FormData) {
  const d = z
    .object({
      name: z.string().trim().min(2).max(80),
      greeting: z.string().trim().min(2).max(300),
      leadPrompt: z.string().trim().min(2).max(300),
      color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    })
    .parse(Object.fromEntries(form));
  await prisma.site.update({ where: { id: (await site()).id }, data: d });
  revalidatePath("/", "layout");
}
