// One-shot investigation: fetch every legacy set name + card count from sIKE23/Mage-Wars.
// Run with: node scripts/investigateSets.mjs

const BASE = "https://raw.githubusercontent.com/sIKE23/Mage-Wars/master/GameDatabase/9acef3d0-efa8-4d3f-a10c-54812baecdda/Sets";

const SET_IDS = [
  "044e91fe-c322-4ed9-ac55-ffc0e55df940",
  "0a6c39c9-b8d2-453d-b4dd-4e3ec475b8a7",
  "0f38e296-f074-4867-9440-b246c0addc38",
  "12e9ddaf-63c4-4282-8ab7-8712967f5cc4",
  "1ed38377-a44b-4530-ae54-a32a034dc335",
  "2b573ac7-f7f6-49e5-a26f-5070573374f1",
  "4943fc26-46c8-4f48-90d4-7db5d6ce6952",
  "53c31411-eba8-4394-8f5d-92ab68160c01",
  "79bd6aae-e0f9-4291-8455-8ee4f62e4d70",
  "8c377c82-86af-45ca-ac7c-75230b803532",
  "98d1623f-49b6-4138-b4d3-873f997e0bb4",
  "a27a7cb8-7d98-46e4-bf71-a940b7350afe",
  "ac23b0f6-73c1-488b-9376-f3e81e0afc3a",
  "bb000089-50b6-48b5-809d-c27bc94e8794",
  "be733b2f-7104-4de5-a64f-11dc0bb8e3a1",
  "d67b8ee8-c4fe-45ef-a010-b5309904e2d2",
  "d9d7e352-5bae-4dd2-8354-8132d9603fdd",
  "deca5fd4-167d-4530-ade9-177c23ca54d3",
  "e452c577-bf1f-4b75-b5b3-c10540295ed1",
  "ebf54167-43c4-48f0-a4ac-d0cd1ddeb6de",
  "f0333ee7-847e-4272-93f5-16356581fcac",
  "fc3d683e-c63e-4257-93d8-cad598015d1e",
  "ffed488f-d9ce-48a9-aed9-88b105ede18b",
];

const setName = (xml) => xml.match(/set[^>]+name="([^"]+)"/)?.[1] ?? "???";
const cardIds = (xml) => [...xml.matchAll(/card[^>]+id="([0-9a-f-]{36})"/g)].map(m => m[1]);

// Fetch all sets in parallel
const results = await Promise.all(
  SET_IDS.map(async (id) => {
    const r = await fetch(`${BASE}/${id}/set.xml`);
    const xml = await r.text();
    return { id, name: setName(xml), cards: cardIds(xml) };
  })
);

// Sort by set name for readability
results.sort((a, b) => a.name.localeCompare(b.name));

for (const { id, name, cards } of results) {
  console.log(`${id}  [${cards.length} cards]  ${name}`);
}

// Cross-reference: find cards in multiple sets (the mislabeling candidates)
const cardToSets = new Map();
for (const { name, cards } of results) {
  for (const id of cards) {
    if (!cardToSets.has(id)) cardToSets.set(id, []);
    cardToSets.get(id).push(name);
  }
}

// Load cards.json to check current labels
import { readFileSync } from "fs";
const appCards = JSON.parse(readFileSync("src/data/cards.json", "utf8"));
const appById = new Map(appCards.map(c => [c.id, c]));

console.log("\n--- Cards in multiple legacy sets ---");
for (const [id, sets] of cardToSets) {
  if (sets.length < 2) continue;
  const app = appById.get(id);
  if (!app) continue;
  const sortedFirst = sets.slice().sort()[0];
  if (app.expansion !== sortedFirst) continue; // label matches first UUID sort - expected
  console.log(`${app.name.padEnd(45)} app="${app.expansion}" sets=[${sets.join(", ")}]`);
}

console.log("\n--- Promo set cards vs current app labels ---");
const promoSet = results.find(r => r.name.toLowerCase().includes("promo"));
if (promoSet) {
  console.log(`Promo set: ${promoSet.name} (${promoSet.id})`);
  for (const id of promoSet.cards) {
    const app = appById.get(id);
    if (!app) continue;
    if (app.expansion !== promoSet.name) {
      console.log(`  MISLABELED: ${app.name.padEnd(40)} currently="${app.expansion}"`);
    }
  }
} else {
  console.log("No set with 'promo' in its name found. Set names:");
  results.forEach(r => console.log("  " + r.name));
}
