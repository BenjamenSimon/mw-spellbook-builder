import { cards } from "@/data/catalog";
import { errataCardIds } from "./collectionData";
import { errataNotesFor, errataSource } from "./errata";

const FLAGGED_CARDS = 26;
const TANGLEVINE_PAGE = 44;
const ROUSE_THE_BEAST_ERRATA_PAGE = 40;

const flagged = cards.filter((card) =>
  errataCardIds.has(card.id.toLowerCase()),
);

const notesOf = (name: string) =>
  flagged
    .filter((card) => card.name === name)
    .flatMap((card) => errataNotesFor(card.id));

describe("errata wording", () => {
  it("has wording for every flagged card", () => {
    const missing = flagged
      .filter((card) => errataNotesFor(card.id).length === 0)
      .map((card) => card.name);

    expect(missing).toEqual([]);
  });

  it("gives every note a page and its paragraphs", () => {
    for (const card of flagged) {
      for (const note of errataNotesFor(card.id)) {
        expect(note.page).toBeGreaterThan(0);
        expect(note.paragraphs.length).toBeGreaterThan(0);
        expect(
          note.paragraphs.every((paragraph) => paragraph.trim() !== ""),
        ).toBe(true);
      }
    }
  });

  it("repeats no paragraph within a note", () => {
    for (const card of flagged) {
      for (const note of errataNotesFor(card.id)) {
        expect(new Set(note.paragraphs).size).toBe(note.paragraphs.length);
      }
    }
  });

  it("puts Tanglevine's entry on its page", () => {
    const [note] = notesOf("Tanglevine");

    expect(note?.page).toBe(TANGLEVINE_PAGE);
    expect(note?.paragraphs.join(" ")).toContain("Unmovable");
  });

  it("keeps only Rouse the Beast's highlighted entry, on page 40", () => {
    expect(notesOf("Rouse the Beast").map((note) => note.page)).toEqual([
      ROUSE_THE_BEAST_ERRATA_PAGE,
    ]);
  });

  it("has no stray glyphs or run-together words", () => {
    const wording = flagged
      .flatMap((card) => errataNotesFor(card.id))
      .flatMap((note) => note.paragraphs)
      .join("\n");

    expect(wording).not.toContain("\uFFFD");
    expect(wording).not.toContain("Restrainedand");
    expect(wording).not.toContain("Soldiersubtype");
  });

  it("says where the wording comes from", () => {
    expect(errataSource.url).toContain("arcanewonders.com");
  });
});

describe("errata flags", () => {
  it("follow the Supplement's yellow highlight, not the spreadsheet's list", () => {
    const names = flagged.map((card) => card.name);

    expect(names).toHaveLength(FLAGGED_CARDS);
    expect(names).toContain("Moonglow Amulet");
    expect(names).toContain("Wizard's Tower");
    expect(names).not.toContain("Moonglow Faerie");
    expect(names).not.toContain("Altar of Peace");
    expect(names).not.toContain("Akiro's Favor");
  });
});
