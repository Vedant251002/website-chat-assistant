// Finds the parts of the business's pages that best match a question (BM25),
// and splits pages into small parts for that.

const STOP = new Set(
  "a also an and any are as at bad be by can come could do does for from get have how i if in is it long many me much my need of on or our please really should tell than that the there this to very want we what when which who will with would you your".split(" "),
);

// Different words visitors use for the same thing.
const SAME: Record<string, string> = {
  kid: "child", kids: "child", children: "child", child: "child",
  where: "location", address: "location", located: "location", location: "location",
  hurt: "pain", hurts: "pain", painful: "pain", pain: "pain",
  fee: "price", fees: "price", cost: "price", costs: "price", charge: "price", charges: "price", price: "price", prices: "price", rate: "price",
  timing: "time", timings: "time", hours: "time", open: "time",
  treat: "treatment", treated: "treatment",
  today: "day", tomorrow: "day",
};

/** Words about a detail (price, time, place) rather than the subject itself. */
export const DETAIL_WORDS = new Set(["price", "time", "location"]);

export function words(text: string) {
  return (text.toLowerCase().match(/[a-z0-9₹]+/g) ?? [])
    .map((w) => SAME[w] ?? w)
    .filter((w) => !STOP.has(w))
    .map(stem);
}

// Very light stemming so "cleaning" matches "clean" and "braces" matches "brace".
function stem(w: string) {
  if (w.length > 5 && w.endsWith("ing")) return w.slice(0, -3);
  if (w.length > 4 && /(ch|sh|ss|x|z)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

/** Split a page into parts of a few paragraphs, each with the heading above it ("# Heading" lines). */
export function chunkText(text: string, maxWords = 120) {
  const chunks: { heading: string; text: string }[] = [];
  let heading = "";
  let buf: string[] = [];
  const flush = () => {
    const body = buf.join("\n").trim();
    if (body) chunks.push({ heading, text: body });
    buf = [];
  };
  for (const raw of text.split(/\n+/)) {
    const line = raw.trim();
    if (!line) continue;
    if (/^#{1,4}\s/.test(line)) {
      flush();
      heading = line.replace(/^#+\s*/, "");
      continue;
    }
    if (buf.join(" ").split(/\s+/).length + line.split(/\s+/).length > maxWords) flush();
    buf.push(line);
  }
  flush();
  return chunks;
}

export type Scored<T> = T & { score: number; coverage: number };

/**
 * Score each part against the question. `context` (the visitor's previous
 * question) counts half, so a follow-up like "is the crown included?" stays on
 * the same subject. `coverage` is how much of the question's meaning the part
 * matches: rare words count more, and words found nowhere in the pages count
 * fully against it.
 */
export function rank<T extends { heading: string; text: string }>(question: string, chunks: T[], context = "", k1 = 1.4, b = 0.75): Scored<T>[] {
  const weights = new Map<string, number>();
  for (const t of words(context)) weights.set(t, 0.5);
  for (const t of words(question)) weights.set(t, 1);
  if (!weights.size || !chunks.length) return [];
  const docs = chunks.map((c) => words(`${c.heading} ${c.heading} ${c.text}`));
  const avg = docs.reduce((a, d) => a + d.length, 0) / docs.length;
  const idf = new Map(
    [...weights.keys()].map((t) => {
      const df = docs.filter((d) => d.includes(t)).length;
      return [t, Math.log(1 + (docs.length - df + 0.5) / (df + 0.5))];
    }),
  );
  const own = words(question);
  const total = own.reduce((a, t) => a + idf.get(t)!, 0);
  return chunks
    .map((c, i) => {
      const d = docs[i];
      let score = 0;
      for (const [t, w] of weights) {
        const tf = d.filter((x) => x === t).length;
        if (tf) score += (w * idf.get(t)! * tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * d.length) / avg));
      }
      const matched = own.filter((t) => d.includes(t)).reduce((a, t) => a + idf.get(t)!, 0);
      const ctxMatched = [...weights].some(([t, w]) => w < 1 && d.includes(t));
      return { ...c, score, coverage: total ? matched / total + (ctxMatched ? 0.25 : 0) : 0 };
    })
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score);
}

/** The 1–3 sentences of a part that match the question best, in their original order. */
export function bestSentences(question: string, text: string, max = 3, heading = "") {
  const q = new Set(words(question));
  const headingMatches = words(heading).some((w) => q.has(w));
  const sentences = text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
  // The first sentence under a matching heading usually is the answer.
  const scored = sentences.map((s, i) => ({ s, i, hits: words(s).filter((w) => q.has(w)).length + (i === 0 && headingMatches ? 1 : 0) }));
  const top = scored.filter((x) => x.hits > 0).sort((a, b) => b.hits - a.hits || a.i - b.i).slice(0, max);
  if (!top.length) return sentences.slice(0, 2).join(" ");
  return top.sort((a, b) => a.i - b.i).map((x) => x.s).join(" ");
}
