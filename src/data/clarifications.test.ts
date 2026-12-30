import { cards } from "@/data/catalog";
import {
  clarificationNotesFor,
  clarificationSource,
  hasClarification,
} from "./clarifications";
import { hasErrata } from "./collectionData";
import { errataNotesFor } from "./errata";

const CLARIFIED_CARDS = 124;
const FIRST_PAGE = 25;
const LAST_PAGE = 46;
const ROUSE_THE_BEAST_ERRATA_PAGE = 40;
const ROUSE_THE_BEAST_CLARIFICATION_PAGE = 42;

const clarified = cards.filter((card) => hasClarification(card.id));

const cardNamed = (name: string) => {
  const card = cards.find((candidate) => candidate.name === name);

  if (!card) {
    throw new Error(`No card named ${name}`);
  }

  return card;
};

describe("clarification wording", () => {
  it("covers each card the Supplement clarifies, once", () => {
    expect(clarified).toHaveLength(CLARIFIED_CARDS);
    expect(new Set(clarified.map((card) => card.name)).size).toBe(
      CLARIFIED_CARDS,
    );
  });

  it("gives every note a page in the Supplement's section, and its paragraphs", () => {
    for (const card of clarified) {
      for (const note of clarificationNotesFor(card.id)) {
        expect(note.page).toBeGreaterThanOrEqual(FIRST_PAGE);
        expect(note.page).toBeLessThanOrEqual(LAST_PAGE);
        expect(note.paragraphs.length).toBeGreaterThan(0);
        expect(
          note.paragraphs.every((paragraph) => paragraph.trim() !== ""),
        ).toBe(true);
      }
    }
  });

  it("repeats no paragraph within a note", () => {
    for (const card of clarified) {
      for (const note of clarificationNotesFor(card.id)) {
        expect(new Set(note.paragraphs).size).toBe(note.paragraphs.length);
      }
    }
  });

  it("has no stray glyphs or run-together words", () => {
    const wording = clarified
      .flatMap((card) => clarificationNotesFor(card.id))
      .flatMap((note) => note.paragraphs)
      .join("\n");

    expect(wording).not.toContain("\uFFFD");
    expect(wording).not.toContain("'sWardstones");
    expect(wording).not.toContain("'sForcefield");
  });

  it("says where the wording comes from", () => {
    expect(clarificationSource.url).toContain("arcanewonders.com");
  });
});

describe("which cards the Supplement clarifies", () => {
  it("includes Akiro's Favor, whose entry reads like errata but is not highlighted", () => {
    const { id } = cardNamed("Akiro's Favor");

    expect(hasClarification(id)).toBe(true);
    expect(hasErrata(id)).toBe(false);
  });

  it("leaves out the Altar of Peace, whose entry describes a different effect", () => {
    const { id } = cardNamed("Altar of Peace");

    expect(hasClarification(id)).toBe(false);
    expect(hasErrata(id)).toBe(false);
  });

  it("has nothing for a card the Supplement has no entry for", () => {
    expect(hasClarification(cardNamed("Fireball").id)).toBe(false);
  });

  it("has nothing for a card whose only entry is its errata", () => {
    expect(hasClarification(cardNamed("Tanglevine").id)).toBe(false);
  });

  it("keeps Rouse the Beast's second entry as a clarification beside its erratum", () => {
    const { id } = cardNamed("Rouse the Beast");

    expect(clarificationNotesFor(id).map((note) => note.page)).toEqual([
      ROUSE_THE_BEAST_CLARIFICATION_PAGE,
    ]);
    expect(errataNotesFor(id).map((note) => note.page)).toEqual([
      ROUSE_THE_BEAST_ERRATA_PAGE,
    ]);
  });
});
