// Read a public web page and turn it into plain text with "# " headings.
// Refuses addresses inside a private network, so the server can't be used to
// look at machines it shouldn't.
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export class PageError extends Error {}

export function isPrivateAddress(ip: string) {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v.startsWith("::ffff:")) return isPrivateAddress(v.slice(7));
    return v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80");
  }
  const [a, b] = ip.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

export function htmlToText(html: string) {
  const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]?.trim() ?? "";
  const body = html
    .replace(/<(head|title|script|style|noscript|svg|nav|footer|header|form)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/gi, (_m, t) => `\n# ${t}\n`)
    .replace(/<(br|\/p|\/li|\/div|\/tr|\/h[1-6])[^>]*>/gi, "\n")
    .replace(/<li[^>]*>/gi, "\n- ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/[ \t]+/g, " ")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .join("\n");
  return { title: decodeTitle(title), text: body };
}

function decodeTitle(t: string) {
  return t.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/\s+/g, " ");
}

export async function fetchPage(rawUrl: string) {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new PageError("That doesn't look like a web address.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new PageError("Only http and https pages can be added.");
  // Follow redirects by hand so every hop is checked.
  for (let hop = 0; hop < 4; hop++) {
    const { address } = await lookup(url.hostname).catch(() => {
      throw new PageError("Couldn't find that website.");
    });
    if (isPrivateAddress(address)) throw new PageError("That address is on a private network.");
    const res = await fetch(url, { redirect: "manual", headers: { "User-Agent": "WebsiteChatAssistant/1.0" }, signal: AbortSignal.timeout(15_000) });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      url = new URL(res.headers.get("location")!, url);
      continue;
    }
    if (!res.ok) throw new PageError(`The page answered with an error (${res.status}).`);
    if (!(res.headers.get("content-type") ?? "").includes("text/html")) throw new PageError("That address is not a web page.");
    const html = (await res.text()).slice(0, 2_000_000);
    return { url: url.toString(), ...htmlToText(html) };
  }
  throw new PageError("Too many redirects.");
}
