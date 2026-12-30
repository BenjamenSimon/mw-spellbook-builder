import { magesById } from "@/data/catalog";
import { mageImage, mageStatsImage, mageStatsNote } from "./mageImage";

describe("mageImage", () => {
  it("points at the mage card image by its code", () => {
    const wizard = magesById.get("wizard");

    expect(wizard && mageImage(wizard)).toBe("/cards/4208e1b0.webp");
  });

  it("is null for a mage without a card", () => {
    const wizard = magesById.get("wizard");

    expect(wizard && mageImage({ ...wizard, imageCardId: null })).toBeNull();
  });
});

describe("mageStatsImage", () => {
  it("points at the mage stats card image by its code", () => {
    const wizard = magesById.get("wizard");

    expect(wizard && mageStatsImage(wizard)).toBe("/cards/56ee2c14.webp");
  });

  it("is null for a mage without a stats card", () => {
    const wizard = magesById.get("wizard");

    expect(
      wizard && mageStatsImage({ ...wizard, statsCardId: null }),
    ).toBeNull();
  });
});

describe("mageStatsNote", () => {
  it("is null when the card image prints the mage's Channeling", () => {
    const wizard = magesById.get("wizard");

    expect(wizard && mageStatsNote(wizard)).toBeNull();
  });

  it("says what the card image prints when it differs", () => {
    const beastmaster = magesById.get("beastmaster");
    const note = beastmaster && mageStatsNote(beastmaster);

    expect(note).toContain("prints Channeling 10");
    expect(note).toContain("give 9");
  });
});
