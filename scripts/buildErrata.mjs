/**
 * Builds src/data/errata.json and src/data/clarifications.json: which cards
 * have errata and what Arcane Wonders' official Rules and Codex Supplement
 * says about each (issues #7, #14), and the rest of its notes on cards, the
 * clarifications (issue #25).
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
const CLARIFICATIONS_OUTPUT = "src/data/clarifications.json";

/** Words the PDF's text layer runs together where the type changes. */
const RUN_TOGETHER = [
  ["Restrainedand", "Restrained and"],
  ["Soldiersubtype", "Soldier subtype"],
  ["Enchanter'sWardstones", "Enchanter's Wardstones"],
  ["Forcemaster'sForcefield", "Forcemaster's Forcefield"],
];

/** A line shorter than this share of the longest line ends its paragraph. */
const SHORT_LINE = 0.85;
const SENTENCE_END = /[.!?:"”)\]]$/;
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
 * own text (issue #25). Found by scoring each entry's words against the card's,
 * then checked by eye; the likely cause is an entry for an older printing.
 */
const DISCARDED = [
  {
    name: "Altar of Peace",
    reason:
      "the entry is about a mana cost paid for attacks; the card gives a defensive bonus once a round",
  },
];

const isErrata = (entry) =>
  HIGHLIGHTED.includes(entry.name) &&
  !UNHIGHLIGHTED_ENTRIES.some(
    ({ name, page }) => name === entry.name && page === entry.page,
  );
const isDiscarded = (entry) =>
  DISCARDED.some(({ name }) => name === entry.name);

const args = process.argv.slice(2);
const listAll = args.includes("--list");
const showShape = args.includes("--shape");
const pdfPath = args.find((arg) => !arg.startsWith("--")) ?? DEFAULT_PDF;

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const key = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

const rawCards = readJson("src/data/cards.json");
const cards = Array.isArray(rawCards) ? rawCards : rawCards.cards;
const sheetIds = new Set(
  readJson("src/data/collectionData.json").sheetErrataCardIds,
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

for (const { name } of DISCARDED) {
  if (!entries.some((entry) => entry.name === name)) {
    throw new Error(`${name} is discarded, but the Supplement has no entry`);
  }
}

const notes = {};
const without = [];
const errataEntries = entries.filter(isErrata);

for (const card of [...flagged].sort((a, b) => a.name.localeCompare(b.name))) {
  const found = errataEntries.filter((entry) => entry.name === card.name);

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

// The other entries are clarifications, unless discarded. A name shared by two
// cards, such as an Arena and an Academy printing, gives both the same notes.
const clarified = entries.filter(
  (entry) => !isErrata(entry) && !isDiscarded(entry),
);
const clarifiedNames = new Set(clarified.map((entry) => entry.name));
const clarifications = {};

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
const writeNotes = (path, wording) => {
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
const listed = (names) => [...names].sort().join(", ") || "none";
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
  console.log(
    entries.map((entry) => `p${entry.page} ${entry.name}`).join(" | "),
  );
}

console.log(`Entries in the section: ${entries.length}`);
console.log(
  `Highlighted cards with wording: ${Object.keys(notes).length} of ${flagged.length}`,
);
console.log(
  `Highlighted, but no entry in the Supplement: ${without.join(", ") || "none"}`,
);
console.log(`Flagged by the spreadsheet, not highlighted: ${listed(sheetOnly)}`);
console.log(
  `Highlighted, not flagged by the spreadsheet: ${listed(highlightedOnly)}`,
);
console.log(
  `Entries that read like errata but are not highlighted: ${lookalikes.join("; ") || "none"}`,
);
console.log(
  `Clarifications: ${clarified.length} entries on ${Object.keys(clarifications).length} cards`,
);
console.log(
  `Discarded as a different effect: ${DISCARDED.map(({ name, reason }) => `${name} (${reason})`).join("; ") || "none"}`,
);
console.log(`Wrote ${OUTPUT} and ${CLARIFICATIONS_OUTPUT}`);
