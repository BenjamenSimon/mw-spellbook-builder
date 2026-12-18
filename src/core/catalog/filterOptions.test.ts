import { makeCard } from "@/core/rules/fixtures";
import { filterOptions } from "./filterOptions";

const LEVEL_TWO = 2;
const LEVEL_THREE = 3;

const cards = [
  makeCard({
    type: "Incantation",
    subtypes: ["Mana"],
    schools: [{ school: "Water", level: LEVEL_THREE }],
    sets: ["Forcemaster vs Warlord"],
  }),
  makeCard({
    type: "Attack",
    subtypes: ["Lightning", "Mana"],
    schools: [
      { school: "Air", level: 1 },
      { school: "Fire", level: 1 },
    ],
    sets: ["Core Set"],
  }),
];

describe("filterOptions", () => {
  it("lists types in catalog order and schools in school order", () => {
    const options = filterOptions(cards);

    expect(options.types).toEqual(["Attack", "Incantation"]);
    expect(options.schools).toEqual(["Air", "Fire", "Water"]);
  });

  it("lists each subtype and expansion once, sorted", () => {
    const options = filterOptions(cards);

    expect(options.subtypes).toEqual(["Lightning", "Mana"]);
    expect(options.expansions).toEqual(["Core Set", "Forcemaster vs Warlord"]);
  });

  it("lists total levels in ascending order", () => {
    expect(filterOptions(cards).levels).toEqual([LEVEL_TWO, LEVEL_THREE]);
  });
});

describe("filterOptions expansions", () => {
  it("lists each product once, even for cards in several, with the stand-ins last", () => {
    const options = filterOptions([
      makeCard({ sets: ["Forcemaster vs Warlord", "Core Set"] }),
      makeCard({ sets: ["Core Set"] }),
      makeCard({ sets: [], status: "unknown" }),
      makeCard({ sets: [], status: "concept" }),
    ]);

    expect(options.expansions).toEqual([
      "Core Set",
      "Forcemaster vs Warlord",
      "Planned only (concept)",
      "Unknown set",
    ]);
  });

  it("lists the products in the Collection's order, not alphabetically", () => {
    const inOrder = [
      "Core Set",
      "Core Set (2015)",
      "Forcemaster vs Warlord",
      "Conquest of Kumanjaro",
      "Druid vs Necromancer",
      "Forged in Fire",
      "Battlegrounds: Domination",
      "Paladin vs Siren",
      "Lost Grimoire",
      "Promo",
      "Academy Core Set",
      "Academy Monk",
    ];
    const options = filterOptions(
      [...inOrder].reverse().map((set) => makeCard({ sets: [set] })),
    );

    expect(options.expansions).toEqual(inOrder);
  });
});
