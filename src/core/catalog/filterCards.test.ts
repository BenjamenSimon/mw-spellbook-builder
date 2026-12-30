import { makeCard, warlock, wizard } from "@/core/rules/fixtures";
import type { Card } from "@/core/rules/types";
import { NOT_PRINTED_SET, UNKNOWN_SET } from "./cardSets";
import {
  activeFilterCount,
  type CatalogFilters,
  EMPTY_FILTERS,
  filterCards,
  isFiltering,
  toggleValue,
} from "./filterCards";

const LEVEL_TWO = 2;

const fireAttack = makeCard({
  id: "fire-attack",
  name: "Fireball",
  type: "Attack",
  schools: [{ school: "Fire", level: LEVEL_TWO }],
  sets: ["Core Set"],
});
const waterAttack = makeCard({
  id: "water-attack",
  name: "Geyser",
  type: "Attack",
  schools: [{ school: "Water", level: 1 }],
  sets: ["Druid vs Necromancer"],
});
const fireCreature = makeCard({
  id: "fire-creature",
  name: "Fire Imp",
  type: "Creature",
  subtypes: ["Imp"],
  schools: [{ school: "Fire", level: 1 }],
  sets: ["Core Set"],
});
const warlockOnly = makeCard({
  id: "warlock-only",
  name: "Hellfire",
  type: "Attack",
  onlyFor: "Warlock",
  schools: [{ school: "Fire", level: 1 }],
});

const CARDS: Card[] = [fireAttack, waterAttack, fireCreature, warlockOnly];

const ids = (filters: Partial<CatalogFilters>) =>
  filterCards(CARDS, { ...EMPTY_FILTERS, ...filters }, wizard).map(
    (card) => card.id,
  );

describe("filterCards", () => {
  it("returns every legal card for empty filters", () => {
    expect(ids({})).toEqual(["fire-attack", "water-attack", "fire-creature"]);
  });

  it("never returns a card the mage cannot use, even when it matches", () => {
    expect(ids({ query: "hellfire" })).toEqual([]);
  });

  it("ORs values within a filter group", () => {
    expect(ids({ types: ["Attack", "Creature"] })).toEqual([
      "fire-attack",
      "water-attack",
      "fire-creature",
    ]);
    expect(ids({ schools: ["Fire", "Water"] })).toEqual([
      "fire-attack",
      "water-attack",
      "fire-creature",
    ]);
  });

  it("ANDs across filter groups", () => {
    expect(ids({ types: ["Attack"], schools: ["Fire"] })).toEqual([
      "fire-attack",
    ]);
  });

  it("filters by subtype, expansion and level", () => {
    expect(ids({ subtypes: ["Imp"] })).toEqual(["fire-creature"]);
    expect(ids({ expansions: ["Druid vs Necromancer"] })).toEqual([
      "water-attack",
    ]);
    expect(ids({ levels: [LEVEL_TWO] })).toEqual(["fire-attack"]);
  });

  it('keeps only the "Only" cards of the mage when asked', () => {
    const onlyCards = filterCards(
      CARDS,
      { ...EMPTY_FILTERS, onlyCards: true },
      warlock,
    );

    expect(onlyCards.map((card) => card.id)).toEqual(["warlock-only"]);
  });

  it("combines the query with the other filters", () => {
    expect(ids({ query: "fire", types: ["Creature"] })).toEqual([
      "fire-creature",
    ]);
  });
});

describe("toggleValue", () => {
  it("adds a value that is not selected", () => {
    expect(toggleValue(["Fire"], "Air")).toEqual(["Fire", "Air"]);
  });

  it("removes a value that is selected", () => {
    expect(toggleValue(["Fire", "Air"], "Fire")).toEqual(["Air"]);
  });
});

describe("activeFilterCount", () => {
  it("counts selected chips, not the query", () => {
    const filters: CatalogFilters = {
      ...EMPTY_FILTERS,
      query: "bolt",
      types: ["Attack"],
      schools: ["Fire", "Air"],
    };
    const SelectedChips = 3;

    expect(activeFilterCount(filters)).toBe(SelectedChips);
  });

  it('counts the "Only" filter as one more', () => {
    const ChipAndOnly = 2;

    expect(
      activeFilterCount({
        ...EMPTY_FILTERS,
        schools: ["Fire"],
        onlyCards: true,
      }),
    ).toBe(ChipAndOnly);
  });
});

describe("isFiltering", () => {
  it("is false with no query and no chips, even with blank spaces typed", () => {
    expect(isFiltering(EMPTY_FILTERS)).toBe(false);
    expect(isFiltering({ ...EMPTY_FILTERS, query: "  " })).toBe(false);
  });

  it("is true with a query or a chip", () => {
    expect(isFiltering({ ...EMPTY_FILTERS, query: "bolt" })).toBe(true);
    expect(isFiltering({ ...EMPTY_FILTERS, types: ["Attack"] })).toBe(true);
  });

  it('is true when only the "Only" cards are asked for', () => {
    expect(isFiltering({ ...EMPTY_FILTERS, onlyCards: true })).toBe(true);
  });
});

describe("filterCards by set", () => {
  const inTwoSets = {
    ...fireCreature,
    id: "in-two-sets",
    sets: ["Core Set", "Forged in Fire"],
  };
  const forgedOnly = {
    ...fireCreature,
    id: "forged-only",
    sets: ["Forged in Fire"],
  };
  const unplaced = {
    ...fireCreature,
    id: "unplaced",
    sets: [],
    status: "unknown" as const,
  };
  const planned = {
    ...fireCreature,
    id: "planned",
    sets: [],
    status: "concept" as const,
    plannedIn: ["Lost Grimoire Vol. 2"],
  };
  const setIds = (expansions: string[]) =>
    filterCards(
      [inTwoSets, forgedOnly, unplaced, planned],
      { ...EMPTY_FILTERS, expansions },
      wizard,
    ).map((card) => card.id);

  it("matches a card in several sets by any one of them", () => {
    expect(setIds(["Core Set"])).toEqual(["in-two-sets"]);
    expect(setIds(["Forged in Fire"])).toEqual(["in-two-sets", "forged-only"]);
  });

  it("finds cards with no set under their stand-in names", () => {
    expect(setIds([UNKNOWN_SET])).toEqual(["unplaced"]);
    expect(setIds([NOT_PRINTED_SET])).toEqual(["planned"]);
  });
});
