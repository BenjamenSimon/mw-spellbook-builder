// What the card list spreadsheet's columns and codes stand for, and the cards
// placed by hand.

// Product names matching the spreadsheet's columns F to AA.
// Must stay in the spreadsheet's column order.
export const PRODUCTS: readonly string[] = [
  "Core Set",
  "Core Set (2015)",
  "Core Spell Tome 1",
  "Core Spell Tome 2",
  "Forcemaster vs Warlord",
  "Conquest of Kumanjaro",
  "Druid vs Necromancer",
  "Forged in Fire",
  "Battlegrounds: Domination",
  "Paladin vs Siren",
  "Lost Grimoire",
  "Lost Grimoire Vol. 2", // not on sale: the sheet says "Upcoming"
  "Promo",
  "Academy Core Set",
  "Academy Priestess",
  "Academy Warlock",
  "Academy Forcemaster",
  "Academy Warlord",
  "Academy Elementalist",
  "Academy Druid",
  "Academy Necromancer",
  "Academy Monk",
];
/** The column of the first product (F). */
export const FIRST_PRODUCT_COLUMN = 5;
export const LG2 = "Lost Grimoire Vol. 2";
export const PROMO = "Promo";
export const LG2_INDEX = PRODUCTS.indexOf(LG2);
export const PROMO_INDEX = PRODUCTS.indexOf(PROMO);
export const isAcademyProduct = (name: string): boolean =>
  name.startsWith("Academy");

// Cards that neither the spreadsheet nor OCTGN places, but that appear on page 3
// of the Lost Grimoire Vol. 2 playtest thread (checked 17 December 2026):
// https://boardgamegeek.com/thread/2614149
export const SEEN_IN_LG2_THREAD: ReadonlySet<string> = new Set([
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
// pack) that the spreadsheet does not mark as planned for it.
export const ON_LG2_SHEETS: ReadonlySet<string> = new Set([
  "0e5f4d50-4db2-4fda-8f23-2c2c0369e54a", // Dig In
  "a6ea76f6-55a4-4eb6-a354-110ded298275", // Remove Curse
]);

// The OCTGN set a card is filed under (spreadsheet "Card Stats" sheet) → the
// product it belongs to. "Lost Grimoire 2" is the planned, unreleased set.
const OCTGN_SET_PRODUCTS: readonly [RegExp, string][] = [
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
export const isPlannedSet = (name: string): boolean =>
  /^lost grimoire (2|vol\. 2)/i.test(name);
export const productForOctgnSet = (name: string): string | null =>
  OCTGN_SET_PRODUCTS.find(([pattern]) => pattern.test(name))?.[1] ?? null;

// The printed card code (as in the card footer) → the product it belongs to.
// Only a fallback for cards whose copies the spreadsheet does not list.
const CODE_PRODUCTS: readonly [RegExp, string][] = [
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
export const productForCode = (code: string): string | null =>
  CODE_PRODUCTS.find(([pattern]) => pattern.test(code))?.[1] ?? null;
