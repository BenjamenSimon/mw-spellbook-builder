/**
 * Read-only audit: where does each card's set label come from, and do the
 * sources agree? Changes no card data. Writes
 *   data-audit/audit.csv          one row per card
 *   data-audit/audit-summary.md   counts, conflicts, key cards, mages
 *
 * Usage: node scripts/auditProvenance.mjs <path-to-xlsx>
 *   (sjsujt's Card List v4.xlsx, see scripts/buildCollectionData.mjs)
 */

import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const XLSX = require("xlsx");

const xlsxPath = process.argv[2];
if (!xlsxPath) {
  console.error("Usage: node scripts/auditProvenance.mjs <path-to-xlsx>");
  process.exit(1);
}

const clean = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
const lower = (v) => clean(v).toLowerCase();
const guidOf = (v) => (typeof v === "string" ? v.trim().toLowerCase() : "");
const isGuid = (g) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-/.test(g);
const tally = (items, keyFn) => {
  const m = new Map();
  for (const x of items) {
    const k = keyFn(x);
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};
const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const productList = (p) => Object.entries(p).map(([k, v]) => `${k} x${v}`).join(" | ");

const cards = JSON.parse(readFileSync("src/data/cards.json", "utf8"));
const coll = JSON.parse(readFileSync("src/data/collectionData.json", "utf8"));
const wb = XLSX.readFile(xlsxPath, { cellDates: false, raw: true });
const rows = (sheet) => XLSX.utils.sheet_to_json(wb.Sheets[sheet], { header: 1, defval: null, raw: true });

// ---- All Cards: printed card code + copies per product (columns F-AA)
const all = rows("All Cards");
const productCols = all[1].map((h, i) => ({ name: clean(h), i })).filter(({ i }) => i >= 5 && i <= 26);
const allByGuid = new Map();
const allByName = new Map();
for (const r of all.slice(2)) {
  const g = guidOf(r[0]);
  if (!isGuid(g)) continue;
  const products = {};
  for (const { name, i } of productCols) {
    const v = r[i];
    if (typeof v === "number" && v > 0) products[name] = Math.round(v);
  }
  const rec = { guid: g, type: clean(r[1]), name: clean(r[2]), printedId: clean(r[3]), products };
  allByGuid.set(g, rec);
  const k = lower(rec.name);
  if (!allByName.has(k)) allByName.set(k, []);
  allByName.get(k).push(rec);
}

// ---- Card Stats: one "Set" label per card
const st = rows("Card Stats");
const sh = st[1].map(clean);
const iName = sh.indexOf("_name"), iType = sh.indexOf("Type"), iCid = sh.indexOf("Card Id"), iSet = sh.indexOf("Set");
const statsByGuid = new Map();
for (const r of st.slice(2)) {
  const g = guidOf(r[0]);
  if (!isGuid(g) || statsByGuid.has(g)) continue;
  statsByGuid.set(g, { name: clean(r[iName]), type: clean(r[iType]), cardId: clean(r[iCid]), set: clean(r[iSet]) });
}

// ---- OCTGN List: one row per (card, OCTGN set)
const oc = rows("OCTGN List");
const octgnByGuid = new Map();
for (const r of oc.slice(2)) {
  const g = guidOf(r[1]);
  if (!isGuid(g)) continue;
  if (!octgnByGuid.has(g)) octgnByGuid.set(g, new Set());
  octgnByGuid.get(g).add(clean(r[2]));
}

// ---- Errata List: separate "Errata?" and "LG2 Planned Errata" flags
const er = rows("Errata List");
const eh = er[0].map(clean);
const iErr = eh.indexOf("Errata?"), iLg2Err = eh.indexOf("LG2 Planned Errata");
const errataByName = new Map();
for (const r of er.slice(1)) {
  const name = clean(r[1]);
  if (!name || name === "Total Card Copies") continue;
  errataByName.set(lower(name), { errata: !!r[iErr], lg2: !!r[iLg2Err] });
}
const appErrata = new Set(coll.errataCardIds ?? []);
const tracked = coll.cardCopyCounts ?? {};

// ---- heuristic status from the spreadsheet product columns (for discussion only)
const isLg2 = (p) => /lost grimoire vol\. 2/i.test(p);
const isPromo = (p) => /^promo/i.test(p);
function candidateStatus(products, octgnSets, statsSet) {
  const keys = Object.keys(products);
  if (keys.some((k) => !isLg2(k) && !isPromo(k))) return "printed";
  if (keys.some(isPromo)) return "promo";
  if (keys.some(isLg2)) return "concept-lg2";
  if (octgnSets.length || statsSet) return "online-only?";
  return "no-source";
}

// ---- one record per app card
const recs = cards.map((c) => {
  const id = c.id.toLowerCase();
  const a = allByGuid.get(id);
  const s = statsByGuid.get(id);
  const o = [...(octgnByGuid.get(id) ?? [])];
  const e = errataByName.get(lower(c.name));
  const products = a ? a.products : {};
  return {
    id,
    name: c.name,
    format: c.format ?? "",
    type: c.type ?? "",
    appLabel: c.expansion ?? "",
    statsSet: s?.set ?? "",
    octgnSets: o,
    products,
    printedId: a?.printedId || s?.cardId || "",
    inAll: !!a,
    inStats: !!s,
    inOctgn: o.length > 0,
    nameMatches: (allByName.get(lower(c.name)) ?? []).filter((x) => x.guid !== id).map((x) => x.guid.slice(0, 8)),
    status: candidateStatus(products, o, s?.set),
    errata: e?.errata ? "Y" : "",
    lg2Errata: e?.lg2 ? "Y" : "",
    appErrata: appErrata.has(id) ? "Y" : "",
    tracked: !!tracked[id],
  };
});
const untracked = recs.filter((r) => !r.tracked);
const untrackedReason = (r) =>
  r.inAll
    ? Object.keys(r.products).length
      ? "in All Cards with copies (should be tracked)"
      : "in All Cards but zero copies in every product"
    : r.nameMatches.length
      ? "same name in All Cards under a different id"
      : "not in All Cards";

// ---- mages (image card ids, as in buildCollectionData.mjs)
const MAGE_IDS = [
  "4208e1b0-b570-42de-9e62-5ce15b97b91e", "11f1c87f-9858-4720-8383-358000f66fe5", "2253ac7a-0146-4022-bd2e-4f5403ad8e1d",
  "e7b094ae-8d94-4bda-81a5-73c11012ee52", "2b2ab8c5-65c0-4a49-8fab-e01e7d2c145f", "e0a0b790-fbfb-4a08-a12e-77e415134391",
  "b5de32e7-8b57-44f2-a25a-b7bae56bffb7", "dcc4eb0b-a61f-4000-b873-7840fd0b0688", "d20c9d4a-65a7-4018-bffc-16ed0cb62912",
  "6b830552-8420-4797-bbb5-3ec5bb768265", "7f88625f-591b-41ef-861d-4a89a4a57f24", "d3c7466b-2e15-436b-a6e8-799aa7132136",
  "5cf0be26-ce65-405f-9c4a-312f31bceedb", "b52ee3c1-ee9f-494c-8c45-55f2b1ff6313", "97d362aa-8ea9-4000-a711-45d716b55a47",
  "30a60bad-bf32-46a2-a69e-e949d288b7ac", "6d6d6058-2d93-4146-9661-84824315e18a", "16d22e1d-f763-40ca-9158-da704aafc43f",
];
const mageRows = MAGE_IDS.map((id) => {
  const a = allByGuid.get(id), s = statsByGuid.get(id);
  const appCard = cards.find((c) => c.id.toLowerCase() === id);
  return {
    name: a?.name || s?.name || appCard?.name || id.slice(0, 8),
    products: a ? productList(a.products) || "(zero copies)" : "(not in All Cards)",
    statsSet: s?.set || "(none)",
    octgn: [...(octgnByGuid.get(id) ?? [])].join("; ") || "(none)",
    mapped: coll.mageProducts?.[id] ?? "(none)",
  };
});

const KEY = ["Killer Bees", "Alluring Orchid", "Teleportation Scrolls", "Dispel", "Dissolve", "Flame Strike", "Force Push", "Bearskin", "Fireball", "Ankh of Asyra", "Blur"];
const prefix = (id) => (id ? id.match(/^(MWPROMO|[A-Za-z]+\d?)/)?.[1] ?? "?" : "(none)");

// ---- summary
const L = [];
const h2 = (t) => L.push("", `## ${t}`, "");
L.push(
  "# Card data audit",
  "",
  "Generated by `scripts/auditProvenance.mjs` from `cards.json`, `collectionData.json` and the BoardGameGeek card-list spreadsheet. Read-only: no card data was changed. The status column is a heuristic from the spreadsheet's product columns, for discussion rather than a final classification.",
);

h2("Totals");
L.push(`- Cards in the app: ${recs.length} (${tally(recs, (r) => r.format || "?").map(([k, n]) => `${k} ${n}`).join(", ")})`);
L.push(`- Found in the spreadsheet: All Cards ${recs.filter((r) => r.inAll).length}, Card Stats ${recs.filter((r) => r.inStats).length}, OCTGN List ${recs.filter((r) => r.inOctgn).length}`);
L.push(`- Found in none of the three sheets: ${recs.filter((r) => !r.inAll && !r.inStats && !r.inOctgn).length}`);
L.push(`- With copy counts in the app: ${recs.filter((r) => r.tracked).length}; without: ${untracked.length}`);

h2("Candidate status");
for (const [k, n] of tally(recs, (r) => r.status)) L.push(`- ${k}: ${n}`);

h2("App label vs spreadsheet Card Stats set (top 40 pairs)");
L.push("| App label | Spreadsheet set | Cards |", "| --- | --- | ---: |");
for (const [k, n] of tally(recs, (r) => `${r.appLabel} | ${r.statsSet || "(none)"}`).slice(0, 40)) L.push(`| ${k} | ${n} |`);

h2("Label vocabularies");
L.push("App labels: " + tally(recs, (r) => r.appLabel).map(([k, n]) => `${k} (${n})`).join("; "));
L.push("", "Card Stats sets: " + tally(recs.filter((r) => r.statsSet), (r) => r.statsSet).map(([k, n]) => `${k} (${n})`).join("; "));
const octSets = new Map();
for (const r of recs) for (const s of r.octgnSets) octSets.set(s, (octSets.get(s) ?? 0) + 1);
L.push("", "OCTGN List sets: " + [...octSets.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} (${n})`).join("; "));

h2("Printed card code prefixes (spreadsheet 'Card ID')");
for (const [k, n] of tally(recs, (r) => prefix(r.printedId)).slice(0, 25)) {
  const top = tally(recs.filter((r) => prefix(r.printedId) === k), (r) => r.appLabel).slice(0, 3).map(([a, c]) => `${a} ${c}`).join(", ");
  L.push(`- ${k}: ${n} (app labels: ${top})`);
}

h2("Key cards");
L.push("| Card | App label | Card Stats set | OCTGN sets | Products with copies | Printed code | Status | Counts in app |", "| --- | --- | --- | --- | --- | --- | --- | --- |");
for (const name of KEY) {
  const hits = recs.filter((x) => lower(x.name) === lower(name));
  if (!hits.length) L.push(`| ${name} | (not in app) | | | | | | |`);
  for (const r of hits) {
    L.push(`| ${r.name} (${r.format}) | ${r.appLabel} | ${r.statsSet || "-"} | ${r.octgnSets.join("; ") || "-"} | ${productList(r.products) || "-"} | ${r.printedId || "-"} | ${r.status} | ${r.tracked ? "yes" : "no"} |`);
  }
}

h2(`Cards without copy counts (${untracked.length})`);
for (const [k, n] of tally(untracked, untrackedReason)) L.push(`- ${k}: ${n}`);
L.push("", "By candidate status: " + tally(untracked, (r) => r.status).map(([k, n]) => `${k} ${n}`).join(", "));
L.push("By format: " + tally(untracked, (r) => r.format || "?").map(([k, n]) => `${k} ${n}`).join(", "));
L.push("", "First 40: " + untracked.slice(0, 40).map((r) => r.name).join(", "));

h2("Errata flags");
const errRows = [...errataByName.values()];
L.push(`- Rows on the spreadsheet's Errata List: ${errRows.length}`);
L.push(`- "Errata?" = Y: ${errRows.filter((v) => v.errata).length}; "LG2 Planned Errata" = Y: ${errRows.filter((v) => v.lg2).length}`);
L.push(`- Cards the app flags as errata today: ${recs.filter((r) => r.appErrata).length}`);
L.push(`- Of those: real errata ${recs.filter((r) => r.appErrata && r.errata).length}; planned for Lost Grimoire 2 only ${recs.filter((r) => r.appErrata && !r.errata && r.lg2Errata).length}; neither ${recs.filter((r) => r.appErrata && !r.errata && !r.lg2Errata).length}`);
L.push(`- Real errata the app does not flag: ${recs.filter((r) => r.errata && !r.appErrata).length}`);

h2("Mages");
L.push("| Mage | Spreadsheet products | Card Stats set | OCTGN sets | App maps to |", "| --- | --- | --- | --- | --- |");
for (const m of mageRows) L.push(`| ${m.name} | ${m.products} | ${m.statsSet} | ${m.octgn} | ${m.mapped} |`);

// ---- files
const header = ["id", "name", "format", "type", "app_label", "card_stats_set", "octgn_sets", "products_with_copies", "printed_code", "candidate_status", "in_all_cards", "in_card_stats", "in_octgn_list", "same_name_other_id", "errata", "lg2_planned_errata", "app_flags_errata", "has_copy_counts"];
const lines = [header.join(",")];
for (const r of recs) {
  lines.push(
    [r.id, r.name, r.format, r.type, r.appLabel, r.statsSet, r.octgnSets.join(" | "), productList(r.products), r.printedId, r.status, r.inAll ? "Y" : "", r.inStats ? "Y" : "", r.inOctgn ? "Y" : "", r.nameMatches.join(" "), r.errata, r.lg2Errata, r.appErrata, r.tracked ? "Y" : ""]
      .map(cell)
      .join(","),
  );
}
mkdirSync("data-audit", { recursive: true });
writeFileSync("data-audit/audit.csv", lines.join("\n") + "\n");
writeFileSync("data-audit/audit-summary.md", L.join("\n") + "\n");
console.log(L.join("\n"));
console.log(`\nWrote data-audit/audit.csv (${recs.length} rows) and data-audit/audit-summary.md`);
