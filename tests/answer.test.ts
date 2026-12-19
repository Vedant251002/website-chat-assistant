import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "../src/lib/db";
import { answer } from "../src/lib/answer";

afterAll(() => prisma.$disconnect());

async function ask(q: string, previous = "") {
  const site = await prisma.site.findUniqueOrThrow({ where: { key: "demo-sunrise-dental" } });
  return answer(site.id, q, previous);
}

describe("answers from the clinic's own website", () => {
  it("answers prices with the exact figure and says where it came from", async () => {
    const a = await ask("How much is a root canal?");
    expect(a.text).toContain("₹6,500");
    expect(a.answered).toBe(true);
    expect(a.sources[0].title).toBe("Sunrise Dental Care website");
  });

  it("understands everyday words (kids, where, hurt)", async () => {
    expect((await ask("Do you treat kids?")).text).toContain("children");
    expect((await ask("Where is the clinic?")).text).toContain("Shivalik Plaza");
    expect((await ask("Does a root canal hurt?")).text).toContain("little or no pain");
  });

  it("keeps the subject in a follow-up question", async () => {
    const a = await ask("Is the crown included?", "How much is a root canal?");
    expect(a.text).toContain("crown is charged separately");
  });

  it("says it doesn't know instead of guessing, and offers a call back", async () => {
    for (const q of ["Do you do laser treatment?", "Do you give a medical certificate for office?"]) {
      const a = await ask(q);
      expect(a.answered).toBe(false);
      expect(a.askForContact).toBe(true);
      expect(a.text).toMatch(/not sure/);
    }
  });

  it("goes straight to the call-back form when asked", async () => {
    const a = await ask("Please call me");
    expect(a.askForContact).toBe(true);
    expect(a.text).toContain("front desk will call you back");
  });
});
