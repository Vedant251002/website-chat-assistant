import { describe, expect, it } from "vitest";
import { chunkText, rank, words } from "../src/lib/search";
import { htmlToText, isPrivateAddress } from "../src/lib/fetchPage";
import { allow } from "../src/lib/limit";

describe("search", () => {
  it("splits text at headings", () => {
    const chunks = chunkText("# Timings\nOpen 9 to 5.\n# Parking\nFree parking downstairs.");
    expect(chunks).toEqual([
      { heading: "Timings", text: "Open 9 to 5." },
      { heading: "Parking", text: "Free parking downstairs." },
    ]);
  });

  it("treats everyday words the same (price/cost, kids/children) and ignores filler", () => {
    expect(words("How much does it cost for kids?")).toEqual(["price", "child"]);
    expect(words("Takes two visits")).toEqual(["take", "two", "visit"]);
  });

  it("ranks the part that matches the question first", () => {
    const parts = [
      { heading: "Parking", text: "Free parking in the basement." },
      { heading: "Whitening", text: "Whitening costs ₹8,000." },
    ];
    const [top] = rank("price of whitening", parts);
    expect(top.heading).toBe("Whitening");
    expect(top.coverage).toBeGreaterThan(0.9);
  });
});

describe("reading web pages", () => {
  it("keeps headings and drops menus and scripts", () => {
    const { title, text } = htmlToText("<title>Clinic &amp; Co</title><nav>Home</nav><h2>Timings</h2><p>Open 9&nbsp;to 5</p><script>x()</script>");
    expect(title).toBe("Clinic & Co");
    expect(text).toBe("# Timings\nOpen 9 to 5");
  });

  it("refuses private network addresses", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "192.168.0.10", "172.20.0.1", "169.254.169.254", "::1", "::ffff:10.0.0.1"]) expect(isPrivateAddress(ip)).toBe(true);
    for (const ip of ["8.8.8.8", "172.32.0.1", "2606:4700::1111"]) expect(isPrivateAddress(ip)).toBe(false);
  });
});

describe("message limit", () => {
  it("stops a visitor after too many messages a minute", () => {
    const t = 1_000_000;
    for (let i = 0; i < 3; i++) expect(allow("v1", 3, 60_000, t + i)).toBe(true);
    expect(allow("v1", 3, 60_000, t + 10)).toBe(false);
    expect(allow("v1", 3, 60_000, t + 61_000)).toBe(true);
  });
});
