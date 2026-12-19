// Answers a visitor's question only from the business's own pages.
// Without an AI key it quotes the best-matching sentences (free, no internet);
// with a key, an AI model writes the answer from the same parts.
import { prisma } from "./db";
import { bestSentences, DETAIL_WORDS, rank, words } from "./search";

export type Answer = { text: string; sources: { title: string; url: string | null }[]; answered: boolean; askForContact: boolean };

const CONTACT = /\b(call me|call back|callback|contact|book|booking|appointment|speak|talk to|human|person|someone|quote|visit)\b/i;
const GREETING = /^(hi|hello|hey|namaste|good (morning|afternoon|evening))\b[!. ]*$/i;
const THANKS = /^(thanks|thank you|ok|okay|great|cool)\b[!. ]*$/i;

export async function answer(siteId: number, question: string, previousQuestion = ""): Promise<Answer> {
  const site = await prisma.site.findUniqueOrThrow({ where: { id: siteId } });
  const q = question.trim();
  if (GREETING.test(q)) return { text: site.greeting, sources: [], answered: true, askForContact: false };
  if (THANKS.test(q)) return { text: "You're welcome! Anything else I can help with?", sources: [], answered: true, askForContact: false };

  const wantsContact = CONTACT.test(q);
  // "Please call me" has nothing else to answer: go straight to the call-back form.
  const rest = q.replace(new RegExp(CONTACT.source, "gi"), " ");
  if (wantsContact && !words(rest).length) return { text: site.leadPrompt, sources: [], answered: true, askForContact: true };

  const chunks = await prisma.chunk.findMany({ where: { source: { siteId } }, include: { source: true } });
  const ranked = rank(rest, chunks, previousQuestion);
  const top = ranked[0];

  if (!top || top.score < 1.2 || top.coverage < 0.5) {
    return {
      text: wantsContact ? site.leadPrompt : `I'm not sure about that one. ${site.leadPrompt}`,
      sources: [],
      answered: wantsContact,
      askForContact: true,
    };
  }

  // A second part can add what the first doesn't cover ("does a root canal hurt?").
  const topWords = new Set(words(`${top.heading} ${top.text}`));
  const second = ranked
    .slice(1, 4)
    .find((c) => c.score >= top.score * 0.3 && words(rest).some((t) => !DETAIL_WORDS.has(t) && !topWords.has(t) && words(`${c.heading} ${c.text}`).includes(t)));
  const used = second ? [top, second] : [top];
  const sources = [...new Map(used.map((c) => [c.source.id, { title: c.source.title, url: c.source.url }])).values()];

  const ai = await answerWithAi(site.name, previousQuestion ? `${previousQuestion}\n${q}` : q, ranked.slice(0, 4).map((c) => `${c.heading}\n${c.text}`));
  if (ai === "UNKNOWN") return { text: `I'm not sure about that one. ${site.leadPrompt}`, sources: [], answered: false, askForContact: true };
  const text = ai ?? used.map((c) => bestSentences(`${q} ${previousQuestion}`, c.text, c === top ? 2 : 1, c.heading)).join(" ");
  return { text: wantsContact ? `${text}\n\n${site.leadPrompt}` : text, sources, answered: true, askForContact: wantsContact };
}

async function answerWithAi(business: string, question: string, parts: string[]): Promise<string | null> {
  const key = process.env.AI_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(`${process.env.AI_BASE_URL ?? "https://api.openai.com/v1"}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: process.env.AI_MODEL ?? "gpt-4o-mini",
        temperature: 0.2,
        max_tokens: 220,
        messages: [
          {
            role: "system",
            content:
              `You answer website visitors for ${business}. Answer in 1 to 3 short, friendly sentences using ONLY the information below. ` +
              "Never invent prices, times, offers or medical advice. If the information doesn't answer the question, reply with exactly UNKNOWN.\n\n" +
              parts.join("\n---\n"),
          },
          { role: "user", content: question },
        ],
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
}
