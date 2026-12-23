import {
  loadSavedSpellbook,
  saveSpellbook,
} from "@/core/persistence/savedSpellbooks";
import type { Mage } from "@/core/rules/types";
import { summarizeSpellbook } from "@/core/rules/validateSpellbook";
import { findSharedSpellbook } from "@/core/share-link/findSharedSpellbook";
import type { DecodedSpellbook } from "@/core/share-link/spellbookCodec";
import {
  spellbookProblems,
  unknownCardsLine,
} from "@/core/share-link/spellbookNotes";
import { plural } from "@/core/text/plural";
import { cardsById, spellbookMage } from "@/data/catalog";

export interface ImportOutcome {
  saved: boolean;
  message: string;
  /** What was left out of the saved spellbook, or needs fixing in it. */
  problems: string[];
}

const UNREADABLE =
  "No spellbook could be read from that. Paste a share link or code, or choose a saved .txt file.";

const refused = (message: string): ImportOutcome => ({
  saved: false,
  message,
  problems: [],
});

const noMage = (unknownMage: string | null): string =>
  unknownMage === null
    ? "It names no mage, so it cannot be saved."
    : `Its mage (${unknownMage}) is not in the catalog, so it cannot be saved.`;

const problemsOf = (
  { spellbook, unknownCodes }: DecodedSpellbook,
  mage: Mage,
): string[] => {
  const { issues, overBy } = summarizeSpellbook(spellbook, mage, cardsById);
  const unknown =
    unknownCodes.length > 0
      ? [unknownCardsLine(unknownCodes.length, "in it")]
      : [];
  const over =
    overBy > 0 ? [`Over budget by ${plural(overBy, "point", "points")}`] : [];

  return [
    ...unknown,
    ...over,
    ...spellbookProblems(issues, mage, spellbook.counts, cardsById),
  ];
};

/**
 * Saves a shared spellbook under the name, for its mage. It never replaces a
 * saved spellbook, and leaves the open one alone.
 */
export const importSharedSpellbook = (
  text: string,
  name: string,
): ImportOutcome => {
  const decoded = findSharedSpellbook(text);
  const title = name.trim();

  if (!decoded) {
    return refused(UNREADABLE);
  }

  const mage = spellbookMage(decoded.spellbook);

  if (!mage) {
    return refused(noMage(decoded.unknownMage));
  }

  if (title === "") {
    return refused("Give the spellbook a name.");
  }

  if (loadSavedSpellbook(mage.id, title)) {
    return refused(
      `You already have a ${mage.name} spellbook called "${title}". Choose another name.`,
    );
  }

  if (!saveSpellbook(title, decoded.spellbook)) {
    return refused("It could not be saved: browser storage is unavailable.");
  }

  return {
    saved: true,
    message: `Saved as "${title}" under ${mage.name}.`,
    problems: problemsOf(decoded, mage),
  };
};
