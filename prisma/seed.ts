// Demo data: a fictional dental clinic whose sample website is in public/demo-site.
// The assistant learns from that page exactly as it would from a real website,
// then a week of visitor chats is replayed through the real answering code.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import { htmlToText } from "../src/lib/fetchPage";
import { addSource } from "../src/lib/knowledge";
import { answer } from "../src/lib/answer";

const prisma = new PrismaClient();

const CHATS: { hoursAgo: number; page: string; questions: string[]; lead?: { name: string; phone: string; note?: string; status?: string } }[] = [
  { hoursAgo: 150, page: "/", questions: ["What are your timings?", "Are you open on Sunday?"] },
  { hoursAgo: 141, page: "/#treatments", questions: ["How much is a root canal?", "Is the crown included?"], lead: { name: "Nirali Shah", phone: "98250 41122", note: "Root canal on lower molar", status: "Booked" } },
  { hoursAgo: 128, page: "/", questions: ["Do you accept insurance?"] },
  { hoursAgo: 119, page: "/#treatments", questions: ["Price of clear aligners?", "Is the consultation free?"], lead: { name: "Aditya Rao", phone: "99099 23810", note: "Interested in aligners", status: "Contacted" } },
  { hoursAgo: 104, page: "/", questions: ["Do you do gum surgery?"], lead: { name: "Hemant Joshi", phone: "97240 55019", note: "Gum bleeding, asked about surgery", status: "Contacted" } },
  { hoursAgo: 96, page: "/#faq", questions: ["Can I pay in EMI?", "Can I pay by UPI?"] },
  { hoursAgo: 80, page: "/", questions: ["Is there parking?"] },
  { hoursAgo: 73, page: "/#treatments", questions: ["How long does teeth whitening take?", "How much does it cost?"] },
  { hoursAgo: 60, page: "/", questions: ["Do you treat kids?"] },
  { hoursAgo: 51, page: "/", questions: ["Do you give a medical certificate for office?"] },
  { hoursAgo: 40, page: "/#treatments", questions: ["How much is an implant?"], lead: { name: "Farida Lokhandwala", phone: "98980 76321", note: "Missing upper tooth" } },
  { hoursAgo: 30, page: "/", questions: ["Does a root canal hurt?"] },
  { hoursAgo: 22, page: "/", questions: ["Where is the clinic?", "Is there a lift?"] },
  { hoursAgo: 9, page: "/", questions: ["I have bad tooth pain, can I come today?", "Please call me"], lead: { name: "Kunal Bhatt", phone: "90990 11834", note: "Severe tooth pain, wants a slot today" } },
  { hoursAgo: 3, page: "/", questions: ["Do you do laser treatment?"] },
];

async function main() {
  await prisma.lead.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.chunk.deleteMany();
  await prisma.source.deleteMany();
  await prisma.site.deleteMany();
  await prisma.$executeRawUnsafe("DELETE FROM sqlite_sequence").catch(() => undefined);

  const site = await prisma.site.create({
    data: {
      key: "demo-sunrise-dental",
      name: "Sunrise Dental Care",
      greeting: "Hi! I'm the Sunrise Dental Care assistant. Ask me about treatments, prices or timings.",
      color: "#0e7490",
      leadPrompt: "Leave your name and number and our front desk will call you back during clinic hours.",
    },
  });

  const page = htmlToText(readFileSync(join(__dirname, "..", "public", "demo-site", "index.html"), "utf8"));
  await addSource(site.id, { title: "Sunrise Dental Care website", url: "https://sunrise-dental.example/", text: page.text });
  await addSource(site.id, {
    title: "Appointment and cancellation policy",
    text: [
      "# Cancelling or moving an appointment",
      "Please tell us at least 4 hours before your appointment if you need to cancel or move it. There is no charge for moving an appointment.",
      "# What to bring",
      "Bring any old X-rays, a list of medicines you take, and your insurance card if you have one.",
    ].join("\n"),
  });

  const now = Date.now();
  for (const chat of CHATS) {
    let t = now - chat.hoursAgo * 3_600_000;
    const conversation = await prisma.conversation.create({
      data: { siteId: site.id, visitorId: `seed-visitor-${chat.hoursAgo}`, pageUrl: `https://sunrise-dental.example${chat.page}`, startedAt: new Date(t) },
    });
    let previous = "";
    for (const q of chat.questions) {
      t += 40_000;
      await prisma.message.create({ data: { conversationId: conversation.id, role: "visitor", text: q, createdAt: new Date(t) } });
      const reply = await answer(site.id, q, previous);
      previous = q;
      t += 3_000;
      await prisma.message.create({
        data: { conversationId: conversation.id, role: "assistant", text: reply.text, sources: JSON.stringify(reply.sources), answered: reply.answered, askForContact: reply.askForContact, createdAt: new Date(t) },
      });
    }
    if (chat.lead) {
      t += 60_000;
      await prisma.lead.create({
        data: { siteId: site.id, conversationId: conversation.id, name: chat.lead.name, phone: chat.lead.phone, note: chat.lead.note ?? "", status: chat.lead.status ?? "New", createdAt: new Date(t) },
      });
      await prisma.message.create({
        data: { conversationId: conversation.id, role: "assistant", text: `Thanks ${chat.lead.name}! The ${site.name} team will call you on ${chat.lead.phone} soon.`, createdAt: new Date(t + 1000) },
      });
    }
  }
  console.log(`Demo data ready: ${CHATS.length} chats. Sample website: /demo-site/`);
}

main().finally(() => prisma.$disconnect());
