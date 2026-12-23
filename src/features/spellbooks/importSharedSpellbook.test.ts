import { spellbookFileText } from "@/core/export/spellbookText";
import {
  loadSavedSpellbook,
  savedSpellbooks,
  saveSpellbook,
} from "@/core/persistence/savedSpellbooks";
import { summarizeSpellbook } from "@/core/rules/validateSpellbook";
import { buildShareUrl } from "@/core/share-link/shareUrl";
import { encodeSpellbook } from "@/core/share-link/spellbookCodec";
import { cardsById } from "@/data/catalog";
import {
  overBudgetSpellbook,
  resetSpellbookStore,
  smallSpellbook,
  wizard,
} from "@/features/shared/testSpellbooks";
import { importSharedSpellbook } from "./importSharedSpellbook";

const NAME = "Tourney";
const code = encodeSpellbook(smallSpellbook);
const link = buildShareUrl({
  encoded: code,
  origin: "http://localhost:5173",
  magePath: "/wizard",
});
const savedFile = spellbookFileText(
  smallSpellbook,
  wizard,
  summarizeSpellbook(smallSpellbook, wizard, cardsById),
  cardsById,
);

beforeEach(resetSpellbookStore);

describe("importing a spellbook", () => {
  it.each([
    ["a share link", link],
    ["a bare code", ` ${code} `],
    ["a pasted message", `My book\n\n3x Fireball\n\n${link}`],
    ["a saved .txt file", savedFile],
  ])("saves the spellbook from %s under its mage", (_from, text) => {
    expect(importSharedSpellbook(text, NAME).saved).toBe(true);
    expect(loadSavedSpellbook("wizard", NAME)).toEqual(smallSpellbook);
  });

  it("does not replace a saved spellbook of the same name", () => {
    saveSpellbook(NAME, overBudgetSpellbook);

    expect(importSharedSpellbook(code, NAME).message).toContain("already have");
    expect(loadSavedSpellbook("wizard", NAME)).toEqual(overBudgetSpellbook);
  });

  it("says when nothing could be read", () => {
    expect(importSharedSpellbook("3x Fireball", NAME).saved).toBe(false);
    expect(savedSpellbooks("wizard")).toEqual([]);
  });

  it("says what needs fixing in a spellbook it saved", () => {
    const shared = encodeSpellbook(overBudgetSpellbook);

    expect(importSharedSpellbook(shared, NAME).problems).toEqual([
      "Over budget by 2 points",
    ]);
  });
});
