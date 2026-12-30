/**
 * Builds two data files from sjsujt's Mage Wars Arena Card List v4.xlsx:
 *
 *   src/data/collectionData.json  copies of each card per product (for the
 *                                 collection tracker) and the spreadsheet's
 *                                 errata flags, which scripts/buildErrata.ts
 *                                 only uses as a cross-check
 *   src/data/provenance.json      the products each card and mage appears in,
 *                                 whether it was ever printed, and the source;
 *                                 for promo cards, their category and the
 *                                 promo packs they came in (PROMO_PACKS)
 *
 * Usage: npx tsx scripts/buildCollectionData.ts <path-to-xlsx>
 *
 * The spreadsheet is at https://boardgamegeek.com/files/thing/101721 (a free
 * BoardGameGeek login is needed).
 *
 * Cards are matched to the spreadsheet by name, not only by OCTGN id: the
 * spreadsheet records copies against one id per printing, while the module
 * uses another id for the same card, and matching by id alone left about a
 * hundred cards without counts. Arena and Academy versions of a name are kept
 * apart.
 *
 * A card's sets come from, in order of trust: the spreadsheet's copy counts,
 * the product its printed card code belongs to, the OCTGN set it is filed
 * under. A card in none of these is "unknown"; a card only planned for the
 * unreleased Lost Grimoire Vol. 2 is "concept", including the cards listed in
 * SEEN_IN_LG2_THREAD.
 */

import { readFile, writeFile } from "node:fs/promises";
import type { Card, CardStatus } from "@/core/rules/types";
import { mages } from "@/data/mages";
import type { PromoInfo, Provenance } from "@/data/provenance";
import {
  FIRST_PRODUCT_COLUMN,
  isAcademyProduct,
  isPlannedSet,
  LG2,
  LG2_INDEX,
  ON_LG2_SHEETS,
  PRODUCTS,
  PROMO,
  PROMO_INDEX,
  productForCode,
  productForOctgnSet,
  SEEN_IN_LG2_THREAD,
} from "./lib/cardListTables";
import { PROMO_PACKS } from "./lib/promoPacks";
import { type CellValue, readSheets } from "./lib/readXlsx";

const COLLECTION_PATH = "src/data/collectionData.json";
const PROVENANCE_PATH = "src/data/provenance.json";
const CARD_PATHS = ["src/data/cards.json", "src/data/addedCards.json"];

const OCTGN_SHEET = "OCTGN List";
const STATS_SHEET = "Card Stats";
const CARDS_SHEET = "All Cards";
const ERRATA_SHEET = "Errata List";

// Columns of the "All Cards" sheet, from 0.
const TYPE_COLUMN = 1;
const NAME_COLUMN = 2;
const CODE_COLUMN = 3;
/** Rows above the cards: a version row and the headings. */
const HEADING_ROWS = 2;
/** Anything shorter in the OCTGN List's id column is not an id. */
const SHORTEST_ID = 11;

// The spreadsheet files the Adramelech Warlock under another id than the module
// the app is built from. It is the same mage (the OCTGN List calls it
// "Adramelech Warlock"), and the set it gives is Forged in Fire.
const SHEET_ID_OF_MAGE: Record<string, string> = {
  "e7b094ae-8d94-4bda-81a5-73c11012ee52":
    "4f27a0aa-8ef2-42cc-ae24-1ae0bf0f8a64",
};

type AppCard = Pick<Card, "id" | "name" | "format">;

/** Where a card's row of copies belongs. */
type Side = "academy" | "arena" | "both" | "none";

/** One row of the "All Cards" sheet. */
interface SheetRow {
  guid: string;
  name: string;
  type: string;
  printedId: string;
  counts: number[];
  side: Side;
}

const report = (line: string) => process.stdout.write(`${line}\n`);

const clean = (value: CellValue | undefined): string =>
  String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
const nameKey = (value: string): string =>
  clean(value)
    .toLowerCase()
    .replace(/[’'`´]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const guidOf = (value: CellValue | undefined): string =>
  typeof value === "string" ? value.trim().toLowerCase() : "";
const isGuid = (text: string): boolean =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-/.test(text);
const codePrefix = (code: string): string =>
  code.match(/^(MWPROMO|[A-Za-z]+\d?)/)?.[1] ?? "?";

const bump = (tally: Record<string, number>, key: string) => {
  tally[key] = (tally[key] ?? 0) + 1;
};
const listed = (tally: Record<string, number>): string =>
  Object.entries(tally)
    .sort((a, b) => b[1] - a[1])
    .map(([key, count]) => `${key} ${count}`)
    .join(", ");

const xlsxPath = process.argv[2];

if (!xlsxPath) {
  throw new Error(
    "Usage: npx tsx scripts/buildCollectionData.ts <path-to-xlsx>",
  );
}

const sheets = readSheets(await readFile(xlsxPath), [
  OCTGN_SHEET,
  STATS_SHEET,
  CARDS_SHEET,
  ERRATA_SHEET,
]);
const rowsOf = (sheet: string): CellValue[][] => sheets.get(sheet) ?? [];

const cards: AppCard[] = (
  await Promise.all(
    CARD_PATHS.map(
      async (file) => JSON.parse(await readFile(file, "utf8")) as AppCard[],
    ),
  )
).flat();
report(`Cards in app: ${cards.length}`);

const mageImageIds = mages.flatMap((mage) => mage.imageCardId ?? []);
const mageIdSet = new Set(mageImageIds);

// A printed code belongs to one card. The spreadsheet repeats a series' last
// code on cards it has no real code for (MW1Q07 sits on four unrelated items),
// so a code shared by cards with different names says nothing about a set.
const namesByCode = new Map<string, Set<string>>();
const noteCode = (code: string, name: string) => {
  if (code === "" || code === "NA") {
    return;
  }

  const names = namesByCode.get(code) ?? new Set<string>();
  namesByCode.set(code, names.add(nameKey(name)));
};
const isRealCode = (code: string): boolean =>
  (namesByCode.get(code)?.size ?? 0) <= 1;

// --- OCTGN List: name to id map (for the errata sheet) and the set per id ---
const nameToGuid = new Map<string, string>();
const octgnSetByGuid = new Map<string, string>();

for (const [name, guid, set] of rowsOf(OCTGN_SHEET).slice(HEADING_ROWS)) {
  if (typeof name !== "string" || typeof guid !== "string") {
    continue;
  }

  if (name === "" || guid.length < SHORTEST_ID) {
    continue;
  }

  const id = guidOf(guid);

  if (!nameToGuid.has(name.trim())) {
    nameToGuid.set(name.trim(), id);
  }

  if (!octgnSetByGuid.has(id) && clean(set)) {
    octgnSetByGuid.set(id, clean(set));
  }
}

// --- Card Stats: OCTGN set and printed code per id ---
const [, statsHeadings = [], ...statsRows] = rowsOf(STATS_SHEET);
const statsColumns = statsHeadings.map(clean);
const setColumn = statsColumns.indexOf("Set");
const codeColumn = statsColumns.indexOf("Card Id");
const statsNameColumn = statsColumns.indexOf("_name");
const statsCodeByGuid = new Map<string, string>();

for (const row of statsRows) {
  const id = guidOf(row[0]);

  if (!isGuid(id)) {
    continue;
  }

  const set = clean(row[setColumn]);
  const code = clean(row[codeColumn]);

  if (set) {
    octgnSetByGuid.set(id, set);
  }

  if (code && code !== "NA") {
    statsCodeByGuid.set(id, code);
  }

  noteCode(code, clean(row[statsNameColumn]));
}

// --- All Cards: one row per OCTGN id, with copies per product ---
const sideOf = (counts: number[], printedId: string): Side => {
  const academy = counts.some(
    (count, index) => count > 0 && isAcademyProduct(PRODUCTS[index] ?? ""),
  );
  const arena = counts.some(
    (count, index) =>
      count > 0 &&
      !isAcademyProduct(PRODUCTS[index] ?? "") &&
      index !== PROMO_INDEX,
  );

  if (academy) {
    return arena ? "both" : "academy";
  }

  if (arena) {
    return "arena";
  }

  if ((counts[PROMO_INDEX] ?? 0) > 0) {
    return printedId.startsWith("MWAPROMO") ? "academy" : "arena";
  }

  return "none";
};

const sheetRowByGuid = new Map<string, SheetRow>();
const sheetRowsByName = new Map<string, SheetRow[]>();

for (const row of rowsOf(CARDS_SHEET).slice(HEADING_ROWS)) {
  const guid = guidOf(row[0]);

  if (!isGuid(guid)) {
    continue;
  }

  const counts = PRODUCTS.map((_, index) => {
    const value = row[FIRST_PRODUCT_COLUMN + index];

    return typeof value === "number" && value > 0 ? Math.round(value) : 0;
  });
  const printedId = clean(row[CODE_COLUMN]);
  const name = clean(row[NAME_COLUMN]);
  noteCode(printedId, name);
  const sheetRow: SheetRow = {
    guid,
    name,
    type: clean(row[TYPE_COLUMN]),
    printedId: printedId === "NA" ? "" : printedId,
    counts,
    side: sideOf(counts, printedId),
  };
  sheetRowByGuid.set(guid, sheetRow);

  if (mageIdSet.has(guid) || sheetRow.side === "none") {
    continue;
  }

  const key = nameKey(name);
  sheetRowsByName.set(key, [...(sheetRowsByName.get(key) ?? []), sheetRow]);
}

/** Every row that counts copies of the card. */
const familyRows = (card: AppCard): SheetRow[] => {
  const family = new Set<SheetRow>();

  for (const row of sheetRowsByName.get(nameKey(card.name)) ?? []) {
    if (row.side === "both" || row.side === card.format) {
      family.add(row);
    }
  }

  const own = sheetRowByGuid.get(card.id.toLowerCase());

  if (own) {
    family.add(own);
  }

  return [...family];
};

const statusOf = (sets: string[], planned: boolean): CardStatus => {
  if (sets.length > 0) {
    return sets.every((set) => set === PROMO) ? "promo" : "printed";
  }

  return planned ? "concept" : "unknown";
};

// A card you can buy in a set is that set's card, so it lists Promo only when
// no other product has it. The promo block still records that it was given out
// as a promo too.
const shopSets = (sets: string[]): string[] => {
  const inShops = sets.filter((set) => set !== PROMO);

  return inShops.length > 0 ? inShops : sets;
};

// --- Promo cards: category, and the packs they came in ---
// "exclusive": the promo is the only product the card is in. "reprint": the
// card is also in a printed set; a Dice Tower promo that was later printed in
// Lost Grimoire counts, even though the spreadsheet has no Promo copies for it.
// "Alternate art" (a promo with its own art for a card that is also in a set)
// cannot be read from the data, so it waits for a check by eye.
const packIdsByName = new Map<string, string[]>();

for (const pack of PROMO_PACKS) {
  for (const name of pack.cards) {
    const key = nameKey(name);
    packIdsByName.set(key, [...(packIdsByName.get(key) ?? []), pack.id]);
  }
}

const promoOf = (sets: string[], packs: string[]): { promo?: PromoInfo } => {
  if (!sets.includes(PROMO) && packs.length === 0) {
    return {};
  }

  const onlyPromo = sets.every((set) => set === PROMO);

  return { promo: { category: onlyPromo ? "exclusive" : "reprint", packs } };
};

const promoPackSummary = Object.fromEntries(
  PROMO_PACKS.map(
    ({ id, name, year, how, evidence, cardCount, sources }) =>
      [id, { name, year, how, evidence, cardCount, sources }] as const,
  ),
);

// --- One entry per app card ---
const cardCopyCounts: Record<string, number[]> = {};
const provenanceCards: Record<string, Provenance> = {};
const bySource: Record<string, number> = {};
const byStatus: Record<string, number> = {};
const unmappedPrefixes: Record<string, number> = {};

/** The products the spreadsheet, the card code or OCTGN put the card in. */
const setsOf = (counts: number[], printedCode: string, octgnSet: string) => {
  const counted = PRODUCTS.filter(
    (product, index) => product !== LG2 && (counts[index] ?? 0) > 0,
  );
  const codeProduct = productForCode(printedCode);

  if (counted.length > 0) {
    // Reprinted in a later product, but first printed as a promo. This feeds
    // the promo block; shopSets keeps Promo out of the card's listed sets.
    return codeProduct === PROMO && !counted.includes(PROMO)
      ? {
          sets: PRODUCTS.filter(
            (product) => product === PROMO || counted.includes(product),
          ),
          source: "copies+code",
        }
      : { sets: counted, source: "copies" };
  }

  if (codeProduct) {
    return { sets: [codeProduct], source: "code" };
  }

  const octgnProduct = productForOctgnSet(octgnSet);

  return octgnProduct
    ? { sets: [octgnProduct], source: "octgn" }
    : { sets: [], source: "none" };
};

for (const card of cards) {
  const id = card.id.toLowerCase();
  const family = familyRows(card);
  const counts = PRODUCTS.map((_, index) =>
    family.reduce((sum, row) => sum + (row.counts[index] ?? 0), 0),
  );

  const octgnSet = octgnSetByGuid.get(id) ?? "";
  const listedCode =
    family.find((row) => row.guid === id && row.printedId)?.printedId ||
    family.find((row) => row.printedId)?.printedId ||
    statsCodeByGuid.get(id) ||
    "";
  const printedCode = isRealCode(listedCode) ? listedCode : "";

  if (printedCode && !productForCode(printedCode)) {
    bump(unmappedPrefixes, codePrefix(printedCode));
  }

  const found = setsOf(counts, printedCode, octgnSet);
  let planned =
    isPlannedSet(octgnSet) ||
    (counts[LG2_INDEX] ?? 0) > 0 ||
    ON_LG2_SHEETS.has(id);
  let source = found.source;

  if (found.sets.length === 0 && !planned && SEEN_IN_LG2_THREAD.has(id)) {
    planned = true;
    source = "thread";
  }

  const status = statusOf(found.sets, planned);
  bump(bySource, source);
  bump(byStatus, status);

  provenanceCards[id] = {
    sets: shopSets(found.sets),
    plannedIn: planned ? [LG2] : [],
    status,
    source,
    code: printedCode,
    ...promoOf(found.sets, packIdsByName.get(nameKey(card.name)) ?? []),
  };

  if (counts.some((count) => count > 0)) {
    cardCopyCounts[id] = counts;
  }
}

const cardNameKeys = new Set(cards.map((card) => nameKey(card.name)));
const missingPackCards = PROMO_PACKS.flatMap((pack) =>
  pack.cards
    .filter((name) => !cardNameKeys.has(nameKey(name)))
    .map((name) => `${pack.id}: ${name}`),
);

if (missingPackCards.length > 0) {
  throw new Error(
    `Promo pack cards that match no card: ${missingPackCards.join(", ")}`,
  );
}

// --- Mages: the same rules, by the id of the mage's image card ---
const provenanceMages: Record<string, Provenance> = {};

for (const id of mageImageIds) {
  const sheetId = SHEET_ID_OF_MAGE[id] ?? id;
  const counts = sheetRowByGuid.get(sheetId)?.counts ?? PRODUCTS.map(() => 0);
  const octgnSet = octgnSetByGuid.get(sheetId) ?? "";
  const { sets, source } = setsOf(counts, "", octgnSet);
  const planned = isPlannedSet(octgnSet) || (counts[LG2_INDEX] ?? 0) > 0;
  provenanceMages[id] = {
    sets,
    plannedIn: planned ? [LG2] : [],
    status: statusOf(sets, planned),
    source,
    code: "",
  };
}

// --- Errata List ---
// The app's errata flags come from the Supplement (scripts/buildErrata.ts);
// the spreadsheet's flags are kept only to cross-check them.
// The "Errata?" column marks errata in print. "LG2 Planned Errata" is a separate
// column for changes planned in the unreleased Lost Grimoire Vol. 2; those are
// not errata yet, so they are ignored here.
const [errataHeadings = [], ...errataRows] = rowsOf(ERRATA_SHEET);
const errataColumn = errataHeadings.map(clean).indexOf("Errata?");

if (errataColumn < 0) {
  throw new Error('The Errata List sheet has no "Errata?" column');
}

const sheetErrataCardIds = new Set<string>();
const cardIds = new Set(cards.map((card) => card.id.toLowerCase()));

for (const row of errataRows) {
  const name = String(row[1] ?? "");

  if (name === "" || name === "Total Card Copies" || !row[errataColumn]) {
    continue;
  }

  const guid = nameToGuid.get(name.trim());

  if (guid && cardIds.has(guid)) {
    sheetErrataCardIds.add(guid);
    continue;
  }

  // The list's name, matched against the app's cards.
  const match = cards.find(
    (card) => card.name.toLowerCase() === name.toLowerCase(),
  );

  if (match) {
    sheetErrataCardIds.add(match.id.toLowerCase());
  }
}

// --- Write: one card per line keeps the diffs readable ---
const oneLinePerKey = (entries: object): string =>
  `{\n${Object.entries(entries)
    .map(
      ([key, value]) => `    ${JSON.stringify(key)}: ${JSON.stringify(value)}`,
    )
    .join(",\n")}\n  }`;

await writeFile(
  COLLECTION_PATH,
  `{\n  "products": ${JSON.stringify(PRODUCTS)},\n  "cardCopyCounts": ${oneLinePerKey(cardCopyCounts)},\n  "sheetErrataCardIds": ${JSON.stringify([...sheetErrataCardIds].sort())}\n}\n`,
);
await writeFile(
  PROVENANCE_PATH,
  `{\n  "cards": ${oneLinePerKey(provenanceCards)},\n  "mages": ${oneLinePerKey(provenanceMages)},\n  "promoPacks": ${oneLinePerKey(promoPackSummary)}\n}\n`,
);

// --- Report ---
const promos = cards.filter(
  (card) => provenanceCards[card.id.toLowerCase()]?.promo,
);
const untraced = promos.filter(
  (card) => provenanceCards[card.id.toLowerCase()]?.promo?.packs.length === 0,
);
report(`Cards with copy counts: ${Object.keys(cardCopyCounts).length}`);
report(`Sets found from: ${listed(bySource)}`);
report(`Status: ${listed(byStatus)}`);
report(
  `Promo cards: ${promos.length}, with no traced pack: ${untraced.length}`,
);
report(`Spreadsheet errata flags: ${sheetErrataCardIds.size}`);
report(
  `Card codes with no known product: ${listed(unmappedPrefixes) || "none"}`,
);
report(`Written: ${COLLECTION_PATH}, ${PROVENANCE_PATH}`);
