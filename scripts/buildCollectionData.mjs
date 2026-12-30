/**
 * Builds two data files from sjsujt's Mage Wars Arena Card List v4.xlsx:
 *
 *   src/data/collectionData.json  copies of each card per product (for the
 *                                 collection tracker) and the spreadsheet's
 *                                 errata flags, which scripts/buildErrata.mjs
 *                                 only uses as a cross-check
 *   src/data/provenance.json      the products each card and mage appears in,
 *                                 whether it was ever printed, and the source;
 *                                 for promo cards, their category and the
 *                                 promo packs they came in (PROMO_PACKS)
 *
 * Usage:
 *   node scripts/buildCollectionData.mjs <path-to-xlsx>
 *
 * The xlsx is available at:
 *   https://boardgamegeek.com/files/thing/101721  (requires free BGG login)
 *   Filename: Mage_Wars_Arena__Card_List_v4.xlsx
 *
 * Cards are matched to the spreadsheet by name, not only by OCTGN id: the
 * spreadsheet records copies against one id per printing, while the module
 * uses another id for the same card, and matching by id alone left about a
 * hundred cards without counts. Arena and Academy versions of a name are kept
 * apart. See issues #3 (set labels) and #6 (ownership counts).
 *
 * A card's sets come from, in order of trust: the spreadsheet's copy counts,
 * the product its printed card code belongs to, the OCTGN set it is filed
 * under. A card in none of these is "unknown"; a card only planned for the
 * unreleased Lost Grimoire Vol. 2 is "concept", including the cards listed in
 * SEEN_IN_LG2_THREAD below.
 */

import { readFileSync, writeFileSync } from "fs";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const XLSX = require("xlsx");

const xlsxPath = process.argv[2];
if (!xlsxPath) {
  console.error("Usage: node scripts/buildCollectionData.mjs <path-to-xlsx>");
  process.exit(1);
}

const COLLECTION_PATH = "src/data/collectionData.json";
const PROVENANCE_PATH = "src/data/provenance.json";

// Product names matching xlsx columns F–AA (indices 5–26).
// Must stay in sync with the xlsx column order.
const PRODUCTS = [
  "Core Set",               // F col 5
  "Core Set (2015)",        // G col 6
  "Core Spell Tome 1",      // H col 7
  "Core Spell Tome 2",      // I col 8
  "Forcemaster vs Warlord", // J col 9
  "Conquest of Kumanjaro",  // K col 10
  "Druid vs Necromancer",   // L col 11
  "Forged in Fire",         // M col 12
  "Battlegrounds: Domination", // N col 13
  "Paladin vs Siren",       // O col 14
  "Lost Grimoire",          // P col 15
  "Lost Grimoire Vol. 2",   // Q col 16 (not on sale: the sheet says "Upcoming")
  "Promo",                  // R col 17
  "Academy Core Set",       // S col 18
  "Academy Priestess",      // T col 19
  "Academy Warlock",        // U col 20
  "Academy Forcemaster",    // V col 21
  "Academy Warlord",        // W col 22
  "Academy Elementalist",   // X col 23
  "Academy Druid",          // Y col 24
  "Academy Necromancer",    // Z col 25
  "Academy Monk",           // AA col 26
];
const FIRST_PRODUCT_COL = 5;
const LG2 = "Lost Grimoire Vol. 2";
const PROMO = "Promo";
const LG2_INDEX = PRODUCTS.indexOf(LG2);
const PROMO_INDEX = PRODUCTS.indexOf(PROMO);
const isAcademyProduct = (name) => name.startsWith("Academy");

// Cards that neither the spreadsheet nor OCTGN places, but that the maintainer
// has seen on page 3 of the Lost Grimoire Vol. 2 playtest thread (checked
// 17 December 2026): https://boardgamegeek.com/thread/2614149
const SEEN_IN_LG2_THREAD = new Set([
  "a9ed42c1-ffb4-4f92-8c4e-c5aaac3b4605", // Cobra Stance
  "7df7baa0-68f3-417f-9021-3647b78d7ee8", // Dojo
  "8dedcf45-d654-4684-9748-26a4acfed3d0", // Horse Stance
  "4c8c30e6-b3fe-44d8-82dd-9c2d2c7ce7aa", // Ketsuro Sentinel
  "cbb8f012-66fd-4110-a8e3-ba5ef92dbbef", // Levitation
  "428e80d3-9296-4a50-8955-905621821abb", // Sistarran Temple
  "c535184a-a9fb-401d-8f30-b505216fe71e", // Sohei Disciple
  "acd31b98-4e7c-4ea4-a9e4-023cb82d112f", // Spark Elemental
  "4a2cc3f4-b3e0-4da2-a2d8-805cc00e1349", // Teleportation Scrolls
  "af34450c-a191-4b5c-8658-31c670979cf4", // Temporal Aid
  "e281463b-47cd-4a50-b3bb-1b9a2861d3a3", // Tiger Stance
  "dfe3be2b-e227-4499-a23a-9bc779e849c0", // Voltaric Veil
]);

// Cards on the Lost Grimoire Vol. 2 playtest card sheets (the "1.0 Wrap Up"
// pack) that the spreadsheet does not mark as planned for it (#29).
const ON_LG2_SHEETS = new Set([
  "0e5f4d50-4db2-4fda-8f23-2c2c0369e54a", // Dig In
  "a6ea76f6-55a4-4eb6-a354-110ded298275", // Remove Curse
]);

// Promo packs, and the cards each one held (issue #4). The lists were read
// from the pages under `sources` on 21 December 2026. "confirmed" means two
// independent pages give the same cards; "lead" means one page does, or only a
// community database entry, and it stays a lead until a second source agrees.
// Every name must match a card in cards.json: the script stops when one does
// not. A promo that no pack here names stays untraced; do not guess its pack.
const PROMO_PACKS = [
  {
    id: "dice-tower-2013",
    name: "Dice Tower 2013 funding campaign promo card set",
    year: 2013,
    how: "Dice Tower Kickstarter reward",
    evidence: "lead",
    cardCount: 10,
    sources: [
      "https://rulespal.com/mage-wars-dice-tower-2013/rulebook",
      "https://boardgamematcher.com/game/mage-wars-dice-tower-2013-funding-campaign-promo-card-set",
    ],
    cards: [
      "Akiro's Favor", "Ballista", "Bloodcrag Minotaur", "Critical Strike", "Gravikor",
      "Hurl Meteorite", "Lion Savagery", "Morning Star", "Temple High Guard", "Vorpal Blade",
    ],
  },
  {
    id: "dice-tower-2014-funding",
    name: "Dice Tower 2014 funding campaign promo card set",
    year: 2014,
    how: "Dice Tower Kickstarter reward",
    evidence: "lead",
    cardCount: 8,
    sources: [
      "https://rulespal.com/mage-wars-dice-tower-2014-funding-campaign-promo-card-set/rulebook",
    ],
    cards: [
      "Dragon's Breath", "Chitin Armor", "Acid Blast", "Bloodthirsty Strike",
      "Lightning Beetle", "Heart of Gravikor", "Gloves of Skill", "Flame Strike",
    ],
  },
  {
    id: "dice-tower-2014-store",
    name: "Dice Tower 2014 Non-Kickstarter promo card set",
    year: 2014,
    how: "Sold by The Dice Tower, not given to Kickstarter backers",
    evidence: "confirmed",
    cardCount: 8,
    sources: [
      "https://boardgamegeekstore.com/collections/dicetower/products/mage-wars-dice-tower-2014-non-kickstarter-promo-card-set",
      "https://rulespal.com/mage-wars-dice-tower-2014-promo/rulebook",
    ],
    cards: [
      "Lightning Strike", "Circle of Light", "Gale Force Ring", "Windstorm",
      "Wall of Poison Gas", "Pharaoh's Cheetah", "Death's Head Scorpion", "Mountain Ram",
    ],
  },
  {
    id: "dice-tower-2015",
    name: "Dice Tower 2015 funding campaign promo card set",
    year: 2015,
    how: "Dice Tower Kickstarter reward (Promo Pack A)",
    evidence: "lead",
    cardCount: 8,
    sources: [
      "https://rulespal.com/mage-wars-dice-tower-2015-funding-campaign-promo-card-set/rulebook",
      "https://boardgamematcher.com/game/mage-wars-dice-tower-2015-funding-campaign-promo-card-set",
    ],
    cards: [
      "Bind Spirit", "Life Link", "Reinforce", "Hidden Tunnels",
      "Messenger of Bim-Shalla", "Unstable Fire Imp", "Dwarf Kriegshammer", "Magma Golem",
    ],
  },
  {
    id: "dice-tower-2016",
    name: "Dice Tower Promo 2016",
    year: 2016,
    how: "Dice Tower Kickstarter reward, for Mage Wars Academy and Arena",
    evidence: "lead",
    cardCount: 8,
    sources: [
      "https://boardgamegeekstore.com/collections/dicetower/products/mage-wars-dice-tower-promo-2016",
    ],
    cards: [
      "Bound Healing", "Cowardice", "Miss", "Royal Armorer",
      "Sanctuary", "Servant of Malacoda", "Silverclaw Ratel", "Stench of Death",
    ],
  },
  {
    id: "bgd-first-printing",
    name: "Battlegrounds: Domination first printing promos",
    year: 2015,
    how: "Included in the first printing of Battlegrounds: Domination",
    evidence: "confirmed",
    cardCount: 2,
    sources: [
      "https://icv2.com/print/article/31070",
      "https://www.nobleknight.com/P/2147598378/Mage-Wars-Arena---Battlegrounds-Domination-Expansion",
      "https://dicetower.com/board-game/174451",
    ],
    cards: ["Ankh of Asyra", "Blur"],
  },
  {
    id: "organized-play",
    name: "Organized Play rewards",
    how: "Given for taking part in Organized Play",
    evidence: "lead",
    sources: [
      "https://boardmatch.app/en/game/147097",
      "https://boardgamematcher.com/game/mage-wars-staff-of-storms-promo-card",
      "https://boardgamematcher.com/game/mage-wars-bloodwave-greatbow-promo-card",
      "https://boardgamematcher.com/game/mage-wars-wall-of-force-promo-card",
    ],
    cards: ["Bloodwave Greatbow", "Oscuda", "Staff of Storms", "Wall of Force"],
  },
  {
    id: "gen-con-2014",
    name: "Gen Con 2014 promo",
    year: 2014,
    how: "Given out at Gen Con 2014",
    evidence: "lead",
    sources: ["https://boardgamematcher.com/game/mage-wars-victorian-griffin-promo-card"],
    cards: ["Victorian Griffin"],
  },
];

// Mage image card IDs from src/data/mages.ts. Used to identify mage rows
// in the xlsx and build the mage provenance.
const MAGE_IMAGE_IDS = [
  "4208e1b0-b570-42de-9e62-5ce15b97b91e",
  "11f1c87f-9858-4720-8383-358000f66fe5",
  "2253ac7a-0146-4022-bd2e-4f5403ad8e1d",
  "e7b094ae-8d94-4bda-81a5-73c11012ee52",
  "2b2ab8c5-65c0-4a49-8fab-e01e7d2c145f",
  "e0a0b790-fbfb-4a08-a12e-77e415134391",
  "b5de32e7-8b57-44f2-a25a-b7bae56bffb7",
  "dcc4eb0b-a61f-4000-b873-7840fd0b0688",
  "d20c9d4a-65a7-4018-bffc-16ed0cb62912",
  "6b830552-8420-4797-bbb5-3ec5bb768265",
  "7f88625f-591b-41ef-861d-4a89a4a57f24",
  "d3c7466b-2e15-436b-a6e8-799aa7132136",
  "5cf0be26-ce65-405f-9c4a-312f31bceedb",
  "b52ee3c1-ee9f-494c-8c45-55f2b1ff6313",
  "97d362aa-8ea9-4000-a711-45d716b55a47",
  "30a60bad-bf32-46a2-a69e-e949d288b7ac",
  "6d6d6058-2d93-4146-9661-84824315e18a",
  "16d22e1d-f763-40ca-9158-da704aafc43f",
];
const MAGE_ID_SET = new Set(MAGE_IMAGE_IDS);

// The OCTGN set a card is filed under (spreadsheet "Card Stats" sheet) → the
// product it belongs to. "Lost Grimoire 2" is the planned, unreleased set.
const OCTGN_SET_PRODUCTS = [
  [/^core set/i, "Core Set"],
  [/^paladin vs/i, "Paladin vs Siren"],
  [/^forcemaster vs/i, "Forcemaster vs Warlord"],
  [/^druid vs/i, "Druid vs Necromancer"],
  [/^academy core set/i, "Academy Core Set"],
  [/^forged in fire/i, "Forged in Fire"],
  [/^warlock expansion/i, "Academy Warlock"],
  [/^lost grimoire vol\. i$/i, "Lost Grimoire"],
  [/^forcemaster expansion/i, "Academy Forcemaster"],
  [/^warlord expansion/i, "Academy Warlord"],
  [/^battlegrounds/i, "Battlegrounds: Domination"],
  [/^necromancer expansion/i, "Academy Necromancer"],
  [/^elementalist expansion/i, "Academy Elementalist"],
  [/^conquest of/i, "Conquest of Kumanjaro"],
  [/^priestess expansion/i, "Academy Priestess"],
  [/^monk expansion/i, "Academy Monk"],
  [/^druid expansion/i, "Academy Druid"],
];
const isPlannedSet = (name) => /^lost grimoire (2|vol\. 2)/i.test(name);
const productForOctgnSet = (name) =>
  OCTGN_SET_PRODUCTS.find(([pattern]) => pattern.test(name))?.[1] ?? null;

// The printed card code (as in the card footer) → the product it belongs to.
// Only a fallback for cards whose copies the spreadsheet does not list.
const CODE_PRODUCTS = [
  [/^MWPROMO/, PROMO],
  [/^MWAPROMO/, PROMO],
  [/^MW1/, "Core Set"],
  [/^MWSTX1/, "Conquest of Kumanjaro"],
  [/^MWSTX2/, "Forged in Fire"],
  [/^MWB[DG]1/, "Battlegrounds: Domination"],
  [/^LG\d/, "Lost Grimoire"],
  [/^PS[A-Z]\d/, "Paladin vs Siren"],
  [/^DN[A-Z]\d/, "Druid vs Necromancer"],
  [/^FW[A-Z]\d/, "Forcemaster vs Warlord"],
  [/^MWA0/, "Academy Core Set"],
  [/^MWAPR/, "Academy Priestess"],
  [/^MWAWL/, "Academy Warlock"],
  [/^MWAFM/, "Academy Forcemaster"],
  [/^MWAWD/, "Academy Warlord"],
  [/^MWAEL/, "Academy Elementalist"],
  [/^MWADR/, "Academy Druid"],
  [/^MWANM/, "Academy Necromancer"],
  [/^MWAMK/, "Academy Monk"],
];
const productForCode = (code) =>
  CODE_PRODUCTS.find(([pattern]) => pattern.test(code))?.[1] ?? null;
const codePrefix = (code) =>
  code ? (code.match(/^(MWPROMO|[A-Za-z]+\d?)/)?.[1] ?? "?") : "(none)";

const clean = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
const nameKey = (v) =>
  clean(v).toLowerCase().replace(/[’'`´]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const guidOf = (v) => (typeof v === "string" ? v.trim().toLowerCase() : "");
const isGuid = (g) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-/.test(g);

// A printed code belongs to one card. The spreadsheet repeats a series' last
// code on cards it has no real code for (MW1Q07 sits on four unrelated items),
// so a code shared by cards with different names says nothing about a set.
const namesByCode = new Map();
const noteCode = (code, name) => {
  if (!code || code === "NA") return;
  if (!namesByCode.has(code)) namesByCode.set(code, new Set());
  namesByCode.get(code).add(nameKey(name));
};
const isRealCode = (code) => (namesByCode.get(code)?.size ?? 0) <= 1;

const wb = XLSX.readFile(xlsxPath, { cellDates: false, raw: true });
const rows = (sheet) =>
  XLSX.utils.sheet_to_json(wb.Sheets[sheet], { header: 1, defval: null, raw: true });

// --- OCTGN List: name → GUID map (for the errata sheet) and set per GUID ---
const octgnRows = rows("OCTGN List");
const nameToGuid = new Map();
const octgnSetByGuid = new Map();
// Row 0 is a version row, row 1 is headers, data starts at row 2
for (const row of octgnRows.slice(2)) {
  const name = row[0], guid = row[1];
  if (name && guid && typeof guid === "string" && guid.length > 10) {
    if (!nameToGuid.has(name.trim())) nameToGuid.set(name.trim(), guid.trim().toLowerCase());
    const g = guidOf(guid);
    if (!octgnSetByGuid.has(g) && clean(row[2])) octgnSetByGuid.set(g, clean(row[2]));
  }
}
console.log(`OCTGN name→GUID map: ${nameToGuid.size} entries`);

// --- Card Stats: OCTGN set and printed code per GUID ---
const statsRows = rows("Card Stats");
const statsHeader = statsRows[1].map(clean);
const iSet = statsHeader.indexOf("Set");
const iCode = statsHeader.indexOf("Card Id");
const iStatsName = statsHeader.indexOf("_name");
const statsCodeByGuid = new Map();
for (const row of statsRows.slice(2)) {
  const g = guidOf(row[0]);
  if (!isGuid(g)) continue;
  if (clean(row[iSet])) octgnSetByGuid.set(g, clean(row[iSet]));
  if (clean(row[iCode]) && clean(row[iCode]) !== "NA") statsCodeByGuid.set(g, clean(row[iCode]));
  noteCode(clean(row[iCode]), clean(row[iStatsName]));
}

// --- Load the app's cards: the generated ones and the hand-added ones ---
const cards = ["src/data/cards.json", "src/data/addedCards.json"].flatMap((file) =>
  JSON.parse(readFileSync(file, "utf8")),
);
console.log(`Cards in app: ${cards.length}`);

// --- All Cards sheet: one row per OCTGN id, copies per product ---
const sideOf = (counts, printedId) => {
  const academy = counts.some((c, i) => c > 0 && isAcademyProduct(PRODUCTS[i]));
  const arena = counts.some(
    (c, i) => c > 0 && !isAcademyProduct(PRODUCTS[i]) && i !== PROMO_INDEX,
  );
  if (academy && arena) return "both";
  if (academy) return "academy";
  if (arena) return "arena";
  if (counts[PROMO_INDEX] > 0) return printedId.startsWith("MWAPROMO") ? "academy" : "arena";
  return "none";
};

const sheetRowByGuid = new Map();
const sheetRowsByName = new Map();
for (const row of rows("All Cards").slice(2)) {
  const guid = guidOf(row[0]);
  if (!isGuid(guid)) continue;
  const counts = PRODUCTS.map((_, i) => {
    const v = row[FIRST_PRODUCT_COL + i];
    return typeof v === "number" && v > 0 ? Math.round(v) : 0;
  });
  const printedId = clean(row[3]);
  noteCode(printedId, clean(row[2]));
  const sheetRow = {
    guid,
    name: clean(row[2]),
    type: clean(row[1]),
    printedId: printedId === "NA" ? "" : printedId,
    counts,
    side: sideOf(counts, printedId),
  };
  sheetRowByGuid.set(guid, sheetRow);
  if (MAGE_ID_SET.has(guid) || sheetRow.side === "none") continue;
  const key = nameKey(sheetRow.name);
  if (!sheetRowsByName.has(key)) sheetRowsByName.set(key, []);
  sheetRowsByName.get(key).push(sheetRow);
}

const familyRows = (card) => {
  const family = new Set();
  for (const r of sheetRowsByName.get(nameKey(card.name)) ?? []) {
    if (r.side === "both" || r.side === card.format) family.add(r);
  }
  const own = sheetRowByGuid.get(card.id.toLowerCase());
  if (own) family.add(own);
  return [...family];
};

const statusOf = (sets, planned) => {
  if (sets.length > 0) return sets.every((s) => s === PROMO) ? "promo" : "printed";
  return planned ? "concept" : "unknown";
};

// Ben's rule (issue #4): a card you can buy in a set is that set's card, so it
// lists Promo only when no other product has it. The promo block still records
// that it was given out as a promo too.
const shopSets = (sets) => {
  const inShops = sets.filter((s) => s !== PROMO);
  return inShops.length > 0 ? inShops : sets;
};

// --- Promo cards: category, and the packs they came in (issue #4) ---
// "exclusive": the promo is the only product the card is in. "reprint": the
// card is also in a printed set; a Dice Tower promo that was later printed in
// Lost Grimoire counts, even though the spreadsheet has no Promo copies for it.
// "Alternate art" (a promo with its own art for a card that is also in a set)
// cannot be read from the data, so it waits for a check by eye.
const packIdsByName = new Map();
for (const pack of PROMO_PACKS) {
  for (const name of pack.cards) {
    const key = nameKey(name);
    packIdsByName.set(key, [...(packIdsByName.get(key) ?? []), pack.id]);
  }
}
const promoOf = (sets, packs) => {
  if (!sets.includes(PROMO) && packs.length === 0) return {};
  const onlyPromo = sets.every((s) => s === PROMO);
  return { promo: { category: onlyPromo ? "exclusive" : "reprint", packs } };
};
const promoPackSummary = Object.fromEntries(
  PROMO_PACKS.map((p) => [
    p.id,
    { name: p.name, year: p.year, how: p.how, evidence: p.evidence, cardCount: p.cardCount, sources: p.sources },
  ]),
);

// --- One entry per app card ---
const cardCopyCounts = {};
const provenanceCards = {};
const stats = {
  bySource: {},
  byStatus: {},
  overlaps: [],
  typeConflicts: [],
  codeDisagrees: [],
  unmappedPrefixes: {},
  placeholderCodes: [],
};
const bump = (obj, key) => {
  obj[key] = (obj[key] ?? 0) + 1;
};

for (const card of cards) {
  const id = card.id.toLowerCase();
  const family = familyRows(card);
  const counts = PRODUCTS.map((_, i) => family.reduce((sum, r) => sum + r.counts[i], 0));

  // Diagnostics: the same product counted by two sibling rows, or siblings
  // that are not the same kind of card.
  const overlapping = PRODUCTS.filter((_, i) => family.filter((r) => r.counts[i] > 0).length > 1);
  if (overlapping.length > 0) stats.overlaps.push(`${card.name} (${overlapping.join(", ")})`);
  if (new Set(family.map((r) => r.type)).size > 1) stats.typeConflicts.push(card.name);

  const octgnSet = octgnSetByGuid.get(id) ?? "";
  const listedCode =
    family.find((r) => r.guid === id && r.printedId)?.printedId ||
    family.find((r) => r.printedId)?.printedId ||
    statsCodeByGuid.get(id) ||
    "";
  const printedCode = isRealCode(listedCode) ? listedCode : "";
  if (listedCode && !printedCode) stats.placeholderCodes.push(`${card.name} (${listedCode})`);
  const codeProduct = productForCode(printedCode);
  if (printedCode && !codeProduct) bump(stats.unmappedPrefixes, codePrefix(printedCode));

  let sets = PRODUCTS.filter((p, i) => p !== LG2 && counts[i] > 0);
  let source = sets.length > 0 ? "copies" : "none";
  if (sets.length === 0 && codeProduct) {
    sets = [codeProduct];
    source = "code";
  }
  if (sets.length === 0 && productForOctgnSet(octgnSet)) {
    sets = [productForOctgnSet(octgnSet)];
    source = "octgn";
  }
  if (source === "copies" && codeProduct === PROMO && !sets.includes(PROMO)) {
    // Reprinted in a later product, but first printed as a promo. This feeds
    // the promo block; shopSets keeps Promo out of the card's listed sets.
    sets = PRODUCTS.filter((p) => p === PROMO || sets.includes(p));
    source = "copies+code";
  }
  if (source === "copies" && codeProduct && !sets.includes(codeProduct)) {
    stats.codeDisagrees.push(`${card.name}: copies ${sets.join("/")} vs code ${printedCode}`);
  }

  let planned = isPlannedSet(octgnSet) || counts[LG2_INDEX] > 0 || ON_LG2_SHEETS.has(id);
  if (sets.length === 0 && !planned && SEEN_IN_LG2_THREAD.has(id)) {
    planned = true;
    source = "thread";
  }
  const status = statusOf(sets, planned);
  bump(stats.bySource, source);
  bump(stats.byStatus, status);

  provenanceCards[id] = {
    sets: shopSets(sets),
    plannedIn: planned ? [LG2] : [],
    status,
    source,
    code: printedCode,
    ...promoOf(sets, packIdsByName.get(nameKey(card.name)) ?? []),
  };
  if (counts.some((c) => c > 0)) cardCopyCounts[id] = counts;
}
console.log(`Card copy counts: ${Object.keys(cardCopyCounts).length}`);
console.log(`Placed by the Lost Grimoire 2 thread: ${stats.bySource.thread ?? 0} of ${SEEN_IN_LG2_THREAD.size}`);
const cardNameKeys = new Set(cards.map((c) => nameKey(c.name)));
const missingPackCards = PROMO_PACKS.flatMap((pack) =>
  pack.cards.filter((name) => !cardNameKeys.has(nameKey(name))).map((name) => `${pack.id}: ${name}`),
);
if (missingPackCards.length > 0) {
  throw new Error(`Promo pack cards that match no card: ${missingPackCards.join(", ")}`);
}

// --- Mages: the same rules, by the id of the mage's image card ---
// The spreadsheet files the Adramelech Warlock under another GUID than the
// module the app is built from. It is the same mage (the OCTGN List calls it
// "Adramelech Warlock"), and the set it gives is Forged in Fire.
const SHEET_ID_OF_MAGE = {
  "e7b094ae-8d94-4bda-81a5-73c11012ee52": "4f27a0aa-8ef2-42cc-ae24-1ae0bf0f8a64",
};
const provenanceMages = {};
for (const id of MAGE_IMAGE_IDS) {
  const sheetId = SHEET_ID_OF_MAGE[id] ?? id;
  const counts = sheetRowByGuid.get(sheetId)?.counts ?? PRODUCTS.map(() => 0);
  const octgnSet = octgnSetByGuid.get(sheetId) ?? "";
  let sets = PRODUCTS.filter((p, i) => p !== LG2 && counts[i] > 0);
  let source = sets.length > 0 ? "copies" : "none";
  if (sets.length === 0 && productForOctgnSet(octgnSet)) {
    sets = [productForOctgnSet(octgnSet)];
    source = "octgn";
  }
  const planned = isPlannedSet(octgnSet) || counts[LG2_INDEX] > 0;
  provenanceMages[id] = {
    sets,
    plannedIn: planned ? [LG2] : [],
    status: statusOf(sets, planned),
    source,
    code: "",
  };
}

// --- Errata List sheet ---
// The app's errata flags come from the Supplement (scripts/buildErrata.mjs);
// the spreadsheet's flags are kept only to cross-check them.
// The "Errata?" column marks errata in print. "LG2 Planned Errata" is a separate
// column for changes planned in the unreleased Lost Grimoire Vol. 2; those are
// not errata yet, so they are ignored here.
const errataRows = rows("Errata List");
const errataColumn = errataRows[0].map(clean).indexOf("Errata?");
if (errataColumn < 0) {
  throw new Error('The Errata List sheet has no "Errata?" column');
}
const sheetErrataCardIds = new Set();
const cardsById = new Map(cards.map((c) => [c.id.toLowerCase(), c]));

for (const row of errataRows.slice(1)) {
  const name = row[1];
  if (!name || name === "Total Card Copies") continue;
  if (!row[errataColumn]) continue;
  const guid = nameToGuid.get(name.trim());
  if (guid && cardsById.has(guid)) {
    sheetErrataCardIds.add(guid);
    continue;
  }
  // Fuzzy match by card name
  for (const card of cards) {
    if (card.name.toLowerCase() === String(name).toLowerCase()) {
      sheetErrataCardIds.add(card.id.toLowerCase());
      break;
    }
  }
}
console.log(`Spreadsheet errata flags: ${sheetErrataCardIds.size}`);

// --- Write: one card per line keeps the diffs readable ---
const oneLinePerKey = (obj) =>
  "{\n" +
  Object.entries(obj)
    .map(([key, value]) => `    ${JSON.stringify(key)}: ${JSON.stringify(value)}`)
    .join(",\n") +
  "\n  }";

writeFileSync(
  COLLECTION_PATH,
  `{\n  "products": ${JSON.stringify(PRODUCTS)},\n  "cardCopyCounts": ${oneLinePerKey(cardCopyCounts)},\n  "sheetErrataCardIds": ${JSON.stringify([...sheetErrataCardIds].sort())}\n}\n`,
);
writeFileSync(
  PROVENANCE_PATH,
  `{\n  "cards": ${oneLinePerKey(provenanceCards)},\n  "mages": ${oneLinePerKey(provenanceMages)},\n  "promoPacks": ${oneLinePerKey(promoPackSummary)}\n}\n`,
);
console.log(`Written: ${COLLECTION_PATH}, ${PROVENANCE_PATH}`);

// --- Report ---
const list = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", ");
console.log(`\nSets found from: ${list(stats.bySource)}`);
console.log(`Status: ${list(stats.byStatus)}`);
const promoCards = cards.filter((c) => provenanceCards[c.id.toLowerCase()].promo);
const promoByCategory = {};
for (const c of promoCards) bump(promoByCategory, provenanceCards[c.id.toLowerCase()].promo.category);
console.log(`Promo cards: ${promoCards.length} (${list(promoByCategory)})`);
const untracedPromos = promoCards.filter((c) => provenanceCards[c.id.toLowerCase()].promo.packs.length === 0);
console.log(`Promo cards with no traced pack (${untracedPromos.length}): ${untracedPromos.map((c) => c.name).join(", ")}`);
console.log(`Mage status: ${list(Object.values(provenanceMages).reduce((o, m) => (bump(o, m.status), o), {}))}`);
console.log(`Printed codes with no known product: ${list(stats.unmappedPrefixes) || "none"}`);
console.log(`Codes ignored because several different cards share them: ${stats.placeholderCodes.length} ${stats.placeholderCodes.slice(0, 30).join(", ")}`);
const noCopies = cards.filter((c) => provenanceCards[c.id.toLowerCase()].sets.length > 0 && !cardCopyCounts[c.id.toLowerCase()]);
console.log(`Cards with a set but no copy counts (${noCopies.length}): ${noCopies.map((c) => `${c.name} [${provenanceCards[c.id.toLowerCase()].source}: ${provenanceCards[c.id.toLowerCase()].sets.join("/")}]`).join("; ")}`);
console.log(`Cards where the copy sheet and the printed code name different products: ${stats.codeDisagrees.length}`);
for (const line of stats.codeDisagrees.slice(0, 12)) console.log(`  ${line}`);
console.log(`Cards where sibling rows both count the same product: ${stats.overlaps.length}`);
for (const line of stats.overlaps.slice(0, 12)) console.log(`  ${line}`);
console.log(`Cards whose sibling rows differ in type: ${stats.typeConflicts.length} ${stats.typeConflicts.slice(0, 8).join(", ")}`);
for (const status of ["unknown", "concept"]) {
  const names = cards.filter((c) => provenanceCards[c.id.toLowerCase()].status === status).map((c) => c.name);
  console.log(`${status} (${names.length}): ${names.slice(0, 40).join(", ")}`);
}
