/**
 * Extracts copy counts, mage→product mapping, and errata flags from
 * sjsujt's Card List v4.xlsx and writes src/data/collectionData.json.
 *
 * Usage:
 *   node scripts/buildCollectionData.mjs <path-to-xlsx>
 *
 * The xlsx is available at:
 *   https://boardgamegeek.com/files/thing/101721  (requires free BGG login)
 *   Filename: Mage_Wars_Arena__Card_List_v4.xlsx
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

const OUTPUT_PATH = "src/data/collectionData.json";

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
  "Lost Grimoire Vol. 2",   // Q col 16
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

// Mage image card IDs from src/data/mages.ts. Used to identify mage rows
// in the xlsx and build the mage→product mapping.
const MAGE_IMAGE_IDS = new Set([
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
]);

// Mages not in the xlsx mage rows — manually mapped to their source product.
const MANUAL_MAGE_PRODUCTS = {
  "11f1c87f-9858-4720-8383-358000f66fe5": "Promo",             // Sistarran Wizard
  "e7b094ae-8d94-4bda-81a5-73c11012ee52": "Druid vs Necromancer", // Adramelech Warlock
  "d3c7466b-2e15-436b-a6e8-799aa7132136": "Paladin vs Siren",  // Salenia Forcemaster
  "6d6d6058-2d93-4146-9661-84824315e18a": "Academy Elementalist", // Elementalist
  "16d22e1d-f763-40ca-9158-da704aafc43f": "Academy Monk",      // Monk
};

const wb = XLSX.readFile(xlsxPath, { cellDates: false, raw: true });

// --- OCTGN List: build name → GUID map ---
const octgnSheet = wb.Sheets["OCTGN List"];
const octgnRows = XLSX.utils.sheet_to_json(octgnSheet, { header: 1, defval: null });
const nameToGuid = new Map();
// Row 0 is a version row, row 1 is headers, data starts at row 2
for (const row of octgnRows.slice(2)) {
  const name = row[0], guid = row[1];
  if (name && guid && typeof guid === "string" && guid.length > 10) {
    if (!nameToGuid.has(name.trim())) nameToGuid.set(name.trim(), guid.trim().toLowerCase());
  }
}
console.log(`OCTGN name→GUID map: ${nameToGuid.size} entries`);

// --- Load cards.json for GUID validation ---
const cards = JSON.parse(readFileSync("src/data/cards.json", "utf8"));
const cardsById = new Map(cards.map(c => [c.id.toLowerCase(), c]));
console.log(`Cards in app: ${cardsById.size}`);

// --- All Cards sheet: copy counts + mage products ---
const allSheet = wb.Sheets["All Cards"];
const allRows = XLSX.utils.sheet_to_json(allSheet, { header: 1, defval: null, raw: true });

const cardCopyCounts = {};
const mageProducts = { ...MANUAL_MAGE_PRODUCTS };

for (const row of allRows.slice(2)) {
  if (!row[0]) continue;
  const guid = typeof row[0] === "string" ? row[0].trim().toLowerCase() : null;
  if (!guid || guid.length < 30) continue;

  const counts = PRODUCTS.map((_, i) => {
    const v = row[5 + i];
    return typeof v === "number" && v > 0 ? Math.round(v) : 0;
  });

  if (MAGE_IMAGE_IDS.has(guid)) {
    if (!mageProducts[guid]) {
      const firstIdx = counts.findIndex(c => c > 0);
      if (firstIdx >= 0) mageProducts[guid] = PRODUCTS[firstIdx];
    }
    continue;
  }

  if (!cardsById.has(guid)) continue;
  if (!counts.some(c => c > 0)) continue;
  cardCopyCounts[guid] = counts;
}
console.log(`Card copy counts: ${Object.keys(cardCopyCounts).length}`);
console.log(`Mage products: ${Object.keys(mageProducts).length}`);

// --- Errata List sheet ---
const errataSheet = wb.Sheets["Errata List"];
const errataRows = XLSX.utils.sheet_to_json(errataSheet, { header: 1, defval: null });
const errataCardIds = new Set();

for (const row of errataRows.slice(1)) {
  const name = row[1];
  if (!name || name === "Total Card Copies") continue;
  const errataFlag = row[25];
  if (!errataFlag) continue;
  const guid = nameToGuid.get(name.trim());
  if (guid && cardsById.has(guid)) {
    errataCardIds.add(guid);
    continue;
  }
  // Fuzzy match by card name
  for (const card of cards) {
    if (card.name.toLowerCase() === String(name).toLowerCase()) {
      errataCardIds.add(card.id.toLowerCase());
      break;
    }
  }
}
console.log(`Errata cards: ${errataCardIds.size}`);

const output = {
  products: PRODUCTS,
  cardCopyCounts,
  mageProducts,
  errataCardIds: [...errataCardIds].sort(),
};

writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2) + "\n");
console.log(`Written: ${OUTPUT_PATH} (${Math.round(JSON.stringify(output).length / 1024)} KB)`);
