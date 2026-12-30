/**
 * Builds src/data/errata.json and src/data/clarifications.json: which cards
 * have errata and what Arcane Wonders' official Rules and Codex Supplement
 * says about each, and the rest of its notes on cards, the clarifications.
 *
 * Usage:
 *   npx tsx scripts/buildErrata.ts [path-to-pdf] [--list] [--shape]
 *
 * The PDF is the "Mage Wars Official Rules and Codex Supplement", December
 * 2016:
 *   https://www.arcanewonders.com/wp-content/uploads/2021/05/Mage_Wars_Rules_Supplement.pdf
 * Save it as raw-input/Mage_Wars_Rules_Supplement.pdf, or pass its path. The
 * script runs `pdftotext` (Poppler), so that must be on the PATH.
 *
 * The section "SPELLS: Clarifications and Errata" has one entry per card: its
 * name (with its product in brackets when it needs one), then the notes. We
 * keep every entry, each with the page it starts on, and split them by the
 * highlight below: errata go to errata.json, the rest to clarifications.json,
 * except the entries in DISCARDED. The page numbers are the PDF's own page
 * numbers.
 *
 * The Supplement marks errata with a yellow highlight, which the text layer
 * does not carry. HIGHLIGHTED below lists the cards whose entries carry it, and
 * the errata flags in the app follow that list, through errata.json. The
 * spreadsheet's flags in collectionData.json are only a cross-check. The report
 * lists the highlighted cards the Supplement has no entry for, where the
 * spreadsheet disagrees, and the entries that read like errata but are not
 * highlighted (those are clarifications).
 *
 * --list   also lists every entry found, to check the headings.
 * --shape  also shows how each kept entry was split into paragraphs.
 */

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import type { Card } from "@/core/rules/types";

const PDF_URL =
  "https://www.arcanewonders.com/wp-content/uploads/2021/05/Mage_Wars_Rules_Supplement.pdf";
const SOURCE = {
  title: "Mage Wars Official Rules and Codex Supplement",
  date: "December 2016",
  url: PDF_URL,
};
const DEFAULT_PDF = "raw-input/Mage_Wars_Rules_Supplement.pdf";
const SECTION_HEADING = "SPELLS: Clarifications and Errata";
const OUTPUT = "src/data/errata.json";
const CLARIFICATIONS_OUTPUT = "src/data/clarifications.json";

/** One card's entry in the Supplement, as printed lines. */
interface Entry {
  name: string;
  page: number;
  lines: string[];
}

interface Note {
  page: number;
  paragraphs: string[];
}

/** By card id (OCTGN GUID). */
type Notes = Record<string, Note[]>;

/** Room for the whole PDF as text. */
const MAX_TEXT_BYTES = 67_108_864;
/** How much of each paragraph --shape shows. */
const PREVIEW_LENGTH = 12;

/** Words the PDF's text layer runs together where the type changes. */
const RUN_TOGETHER = [
  ["Restrainedand", "Restrained and"],
  ["Soldiersubtype", "Soldier subtype"],
  ["Enchanter'sWardstones", "Enchanter's Wardstones"],
  ["Forcemaster'sForcefield", "Forcemaster's Forcefield"],
];

/** A line shorter than this share of the longest line ends its paragraph. */
const SHORT_LINE = 0.85;
const SENTENCE_END = /[.!?:")\]]$/;
const BULLET = /^[\uFFFD•]/;
const READS_LIKE_ERRATA =
  /current text|has been updated|updated to|now reads?|now has|now gains?|added the|changed to/i;

/**
 * The cards whose entries in the Supplement carry the yellow highlight, its
 * mark for errata. Checked on 18 December 2026 with pdf.js, which lists the
 * yellow fills behind the text: 57 shapes on pages 25 to 46, one per
 * highlighted line, all inside the entries of these cards. Akiro's Favor reads
 * like errata but carries no highlight, so it is left out.
 */
const HIGHLIGHTED = [
  "Akiro's Hammer",
  "Ballista",
  "Battle Fury",
  "Decoy",
  "Drain Soul",
  "Force Bash",
  "Force Push",
  "Garrison Post",
  "Gate to Hell",
  "Ghoul Rot",
  "Goblin Builder",
  "Hand of Bim-Shalla",
  "Hydrothermal Vent",
  "Idol of Pestilence",
  "Malacoda",
  "Mind Control",
  "Mohktari, Great Tree of Life",
  "Moonglow Amulet",
  "Reverse Attack",
  "Reverse Magic",
  "Rouse the Beast",
  "Skeletal Sentry",
  "Stumble",
  "Tanglevine",
  "Temple of Light",
  "Wizard's Tower",
];

/**
 * Entries of a highlighted card that carry no highlight themselves. Rouse the
 * Beast has a second entry on page 42; only the one on page 40 is highlighted,
 * so the second is a clarification.
 */
const UNHIGHLIGHTED_ENTRIES = [{ name: "Rouse the Beast", page: 42 }];

/**
 * Entries left out because they describe a different effect from the card's
 * own text. Found by scoring each entry's words against the card's, then checked
 * by eye; the likely cause is an entry for an older printing.
 */
const DISCARDED = [
  {
    name: "Altar of Peace",
    reason:
      "the entry is about a mana cost paid for attacks; the card gives a defensive bonus once a round",
  },
];

const isErrata = (entry: Entry): boolean =>
  HIGHLIGHTED.includes(entry.name) &&
  !UNHIGHLIGHTED_ENTRIES.some(
    ({ name, page }) => name === entry.name && page === entry.page,
  );
const isDiscarded = (entry: Entry): boolean =>
  DISCARDED.some(({ name }) => name === entry.name);

const args = process.argv.slice(2);
const listAll = args.includes("--list");
const showShape = args.includes("--shape");
const pdfPath = args.find((arg) => !arg.startsWith("--")) ?? DEFAULT_PDF;

const report = (line: string) => process.stdout.write(`${line}\n`);
const readJson = <T>(path: string): T =>
  JSON.parse(readFileSync(path, "utf8")) as T;
const key = (text: string): string =>
  text.toLowerCase().replace(/[^a-z0-9]/g, "");

const cards = readJson<Card[]>("src/data/cards.json");
const sheetIds = new Set(
  readJson<{ sheetErrataCardIds: string[] }>("src/data/collectionData.json")
    .sheetErrataCardIds,
);
const flagged = cards.filter((card) => HIGHLIGHTED.includes(card.name));
const nameOfKey = new Map(cards.map((card) => [key(card.name), card.name]));

// Each highlighted name must be exactly one card, or the flags would drift.
for (const name of HIGHLIGHTED) {
  const matches = cards.filter((card) => card.name === name).length;

  if (matches !== 1) {
    throw new Error(`${name} matches ${matches} cards, expected one`);
  }
}

// Poppler releases differ in how they give quotes and dashes, so the text is
// asked for as UTF-8 and brought to the plain ones: the output is then the same
// on every machine.
const pages = execFileSync(
  "pdftotext",
  ["-layout", "-enc", "UTF-8", pdfPath, "-"],
  { encoding: "utf8", maxBuffer: MAX_TEXT_BYTES },
)
  .replace(/[‘’]/g, "'")
  .replace(/[“”]/g, '"')
  .replace(/[–—]/g, "-")
  .split("\f");
const firstPage = pages.findIndex((page) => page.includes(SECTION_HEADING));

if (firstPage === -1) {
  throw new Error(`"${SECTION_HEADING}" is not in ${pdfPath}`);
}

// Every entry of the section: { name, page, lines }. A line that is only a
// card's name, perhaps followed by its product in brackets, starts an entry.
const entries: Entry[] = [];
let widest = 0;
let current: Entry | null = null;

for (let index = firstPage; index < pages.length; index++) {
  for (const raw of (pages[index] ?? "").split("\n")) {
    const line = raw.trim();

    if (line === "" || /^\d+$/.test(line) || line.startsWith("SPELLS: Clar")) {
      continue;
    }

    widest = Math.max(widest, line.length);

    const bracketed = line.match(/^(.*?)\s*\(([^()]*)\)\s*$/);
    const title = bracketed?.[1] ?? line;
    const name = nameOfKey.get(key(title));

    if (name && !/[.,;:!?]$/.test(title)) {
      current = { name, page: index + 1, lines: [] };
      entries.push(current);
    } else if (current) {
      current.lines.push(line);
    }
  }
}

const tidy = (paragraph: string): string =>
  RUN_TOGETHER.reduce(
    (result, [wrong, right]) => result.replaceAll(wrong, right),
    paragraph,
  ).replace(/\s+/g, " ");

// The text has one line per printed line. A line that ends a sentence and
// falls short of the full width ends its paragraph; a bullet starts one.
const paragraphsOf = (lines: string[]): string[] => {
  const paragraphs: string[] = [];
  let open = false;

  for (const raw of lines) {
    const bullet = BULLET.test(raw);
    const line = bullet ? `• ${raw.slice(1).trim()}` : raw;

    if (open && !bullet) {
      const last = paragraphs.length - 1;
      const before = paragraphs[last] ?? "";
      const hyphenated = /[A-Za-z]-$/.test(before);

      paragraphs[last] = before + (hyphenated ? line : ` ${line}`);
    } else {
      paragraphs.push(line);
    }

    open = !(SENTENCE_END.test(line) && line.length < widest * SHORT_LINE);
  }

  return paragraphs.map(tidy);
};

for (const { name } of DISCARDED) {
  if (!entries.some((entry) => entry.name === name)) {
    throw new Error(`${name} is discarded, but the Supplement has no entry`);
  }
}

const notes: Notes = {};
const without: string[] = [];
const errataEntries = entries.filter(isErrata);

for (const card of [...flagged].sort((a, b) => a.name.localeCompare(b.name))) {
  const found = errataEntries.filter((entry) => entry.name === card.name);

  if (found.length === 0) {
    without.push(card.name);
    continue;
  }

  const written = found.map((entry) => ({
    page: entry.page,
    paragraphs: paragraphsOf(entry.lines),
  }));
  notes[card.id.toLowerCase()] = written;

  if (showShape) {
    for (const note of written) {
      const shape = note.paragraphs
        .map(
          (paragraph) =>
            `${paragraph.length}:${paragraph.slice(0, PREVIEW_LENGTH)}`,
        )
        .join(" | ");

      report(`${card.name} p${note.page}: ${shape}`);
    }
  }
}

// The other entries are clarifications, unless discarded. A name shared by two
// cards, such as an Arena and an Academy printing, gives both the same notes.
const clarified = entries.filter(
  (entry) => !isErrata(entry) && !isDiscarded(entry),
);
const clarifiedNames = new Set(clarified.map((entry) => entry.name));
const clarifications: Notes = {};

for (const card of cards
  .filter((candidate) => clarifiedNames.has(candidate.name))
  .sort((a, b) => a.name.localeCompare(b.name))) {
  clarifications[card.id.toLowerCase()] = clarified
    .filter((entry) => entry.name === card.name)
    .map((entry) => ({
      page: entry.page,
      paragraphs: paragraphsOf(entry.lines),
    }));
}

// One card per line, so a change to the wording shows up in a diff.
const writeNotes = (path: string, wording: Notes) => {
  const rows = Object.entries(wording).map(
    ([id, list]) => `    ${JSON.stringify(id)}: ${JSON.stringify(list)}`,
  );

  writeFileSync(
    path,
    `{\n  "source": ${JSON.stringify(SOURCE)},\n  "notes": {\n${rows.join(",\n")}\n  }\n}\n`,
  );
};

writeNotes(OUTPUT, notes);
writeNotes(CLARIFICATIONS_OUTPUT, clarifications);

const flaggedNames = new Set(flagged.map((card) => card.name));
const sheetNames = new Set(
  cards
    .filter((card) => sheetIds.has(card.id.toLowerCase()))
    .map((card) => card.name),
);
const listed = (names: string[]): string =>
  [...names].sort().join(", ") || "none";
const sheetOnly = [...sheetNames].filter((name) => !flaggedNames.has(name));
const highlightedOnly = [...flaggedNames].filter(
  (name) => !sheetNames.has(name),
);
const lookalikes = [
  ...new Set(
    entries
      .filter(
        (entry) =>
          !flaggedNames.has(entry.name) &&
          READS_LIKE_ERRATA.test(entry.lines.join(" ")),
      )
      .map((entry) => `${entry.name} (p${entry.page})`),
  ),
];

if (listAll) {
  report(entries.map((entry) => `p${entry.page} ${entry.name}`).join(" | "));
}

report(`Entries in the section: ${entries.length}`);
report(
  `Highlighted cards with wording: ${Object.keys(notes).length} of ${flagged.length}`,
);
report(
  `Highlighted, but no entry in the Supplement: ${without.join(", ") || "none"}`,
);
report(`Flagged by the spreadsheet, not highlighted: ${listed(sheetOnly)}`);
report(
  `Highlighted, not flagged by the spreadsheet: ${listed(highlightedOnly)}`,
);
report(
  `Entries that read like errata but are not highlighted: ${lookalikes.join("; ") || "none"}`,
);
report(
  `Clarifications: ${clarified.length} entries on ${Object.keys(clarifications).length} cards`,
);
report(
  `Discarded as a different effect: ${DISCARDED.map(({ name, reason }) => `${name} (${reason})`).join("; ") || "none"}`,
);
report(`Wrote ${OUTPUT} and ${CLARIFICATIONS_OUTPUT}`);
