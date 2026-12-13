/**
 * Builds src/data/errata.json: what Arcane Wonders' official Rules and Codex
 * Supplement says about each card flagged as having errata (issues #7, #14).
 *
 * Usage:
 *   node scripts/buildErrata.mjs [path-to-pdf] [--list] [--shape]
 *
 * The PDF is the "Mage Wars Official Rules and Codex Supplement", December
 * 2016:
 *   https://www.arcanewonders.com/wp-content/uploads/2021/05/Mage_Wars_Rules_Supplement.pdf
 * Save it as raw-input/Mage_Wars_Rules_Supplement.pdf, or pass its path. The
 * script runs `pdftotext` (Poppler), so that must be on the PATH.
 *
 * The section "SPELLS: Clarifications and Errata" has one entry per card: its
 * name (with its product in brackets when it needs one), then the notes. We
 * keep the entries of the flagged cards, each with the page it starts on. The
 * printed page numbers are the PDF's own page numbers.
 *
 * The Supplement marks errata with a yellow highlight, which the text layer
 * does not carry. So which cards count as having errata still comes from the
 * spreadsheet flags in collectionData.json. The report lists the flagged cards
 * the Supplement has no entry for, and the entries that read like errata but
 * are not flagged.
 *
 * --list   also lists every entry found, to check the headings.
 * --shape  also shows how each kept entry was split into paragraphs.
 */

import { execFileSync } from "child_process";
import { readFileSync, writeFileSync } from "fs";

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

/** Words the PDF's text layer runs together where the type changes. */
const RUN_TOGETHER = [
  ["Restrainedand", "Restrained and"],
  ["Soldiersubtype", "Soldier subtype"],
];

/** A line shorter than this share of the longest line ends its paragraph. */
const SHORT_LINE = 0.85;
const SENTENCE_END = /[.!?:"”)\]]$/;
const BULLET = /^[\uFFFD•]/;
const READS_LIKE_ERRATA =
  /current text|has been updated|updated to|now reads?|now has|now gains?|added the|changed to/i;

const args = process.argv.slice(2);
const listAll = args.includes("--list");
const showShape = args.includes("--shape");
const pdfPath = args.find((arg) => !arg.startsWith("--")) ?? DEFAULT_PDF;

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const key = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

const rawCards = readJson("src/data/cards.json");
const cards = Array.isArray(rawCards) ? rawCards : rawCards.cards;
const flaggedIds = new Set(
  readJson("src/data/collectionData.json").errataCardIds,
);
const flagged = cards.filter((card) => flaggedIds.has(card.id.toLowerCase()));
const nameOfKey = new Map(cards.map((card) => [key(card.name), card.name]));

const pages = execFileSync("pdftotext", ["-layout", pdfPath, "-"], {
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
}).split("\f");
const firstPage = pages.findIndex((page) => page.includes(SECTION_HEADING));

if (firstPage === -1) {
  throw new Error(`"${SECTION_HEADING}" is not in ${pdfPath}`);
}

// Every entry of the section: { name, page, lines }. A line that is only a
// card's name, perhaps followed by its product in brackets, starts an entry.
const entries = [];
let widest = 0;
let current = null;

for (let index = firstPage; index < pages.length; index++) {
  for (const raw of pages[index].split("\n")) {
    const line = raw.trim();

    if (line === "" || /^\d+$/.test(line) || line.startsWith("SPELLS: Clar")) {
      continue;
    }

    widest = Math.max(widest, line.length);

    const bracketed = line.match(/^(.*?)\s*\(([^()]*)\)\s*$/);
    const title = bracketed ? bracketed[1] : line;
    const name = nameOfKey.get(key(title));

    if (name && !/[.,;:!?]$/.test(title)) {
      current = { name, page: index + 1, lines: [] };
      entries.push(current);
    } else if (current) {
      current.lines.push(line);
    }
  }
}

const tidy = (paragraph) =>
  RUN_TOGETHER.reduce(
    (result, [wrong, right]) => result.replaceAll(wrong, right),
    paragraph,
  ).replace(/\s+/g, " ");

// The text has one line per printed line. A line that ends a sentence and
// falls short of the full width ends its paragraph; a bullet starts one.
const paragraphsOf = (lines) => {
  const paragraphs = [];
  let open = false;

  for (const raw of lines) {
    const bullet = BULLET.test(raw);
    const line = bullet ? `• ${raw.slice(1).trim()}` : raw;

    if (open && !bullet) {
      const last = paragraphs.length - 1;
      const hyphenated = /[A-Za-z]-$/.test(paragraphs[last]);

      paragraphs[last] += hyphenated ? line : ` ${line}`;
    } else {
      paragraphs.push(line);
    }

    open = !(SENTENCE_END.test(line) && line.length < widest * SHORT_LINE);
  }

  return paragraphs.map(tidy);
};

const notes = {};
const without = [];

for (const card of [...flagged].sort((a, b) => a.name.localeCompare(b.name))) {
  const found = entries.filter((entry) => entry.name === card.name);

  if (found.length === 0) {
    without.push(card.name);
    continue;
  }

  notes[card.id.toLowerCase()] = found.map((entry) => ({
    page: entry.page,
    paragraphs: paragraphsOf(entry.lines),
  }));

  if (showShape) {
    for (const note of notes[card.id.toLowerCase()]) {
      const shape = note.paragraphs
        .map((paragraph) => `${paragraph.length}:${paragraph.slice(0, 12)}`)
        .join(" | ");

      console.log(`${card.name} p${note.page}: ${shape}`);
    }
  }
}

// One card per line, so a change to the wording shows up in a diff.
const rows = Object.entries(notes).map(
  ([id, list]) => `    ${JSON.stringify(id)}: ${JSON.stringify(list)}`,
);

writeFileSync(
  OUTPUT,
  `{\n  "source": ${JSON.stringify(SOURCE)},\n  "notes": {\n${rows.join(",\n")}\n  }\n}\n`,
);

const flaggedNames = new Set(flagged.map((card) => card.name));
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
  console.log(
    entries.map((entry) => `p${entry.page} ${entry.name}`).join(" | "),
  );
}

console.log(`Entries in the section: ${entries.length}`);
console.log(
  `Flagged cards with wording: ${Object.keys(notes).length} of ${flagged.length}`,
);
console.log(
  `Flagged, but no entry in the Supplement: ${without.join(", ") || "none"}`,
);
console.log(
  `Entries that read like errata but are not flagged: ${lookalikes.join("; ") || "none"}`,
);
console.log(`Wrote ${OUTPUT}`);
