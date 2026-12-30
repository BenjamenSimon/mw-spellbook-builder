import { cards, magesById } from "@/data/catalog";
import { errataCardIds, PRODUCTS } from "@/data/collectionData";
import { mageProvenanceFor } from "@/data/provenance";
import { ownedCopies } from "@/store/useCollectionStore";

const named = (name: string) => cards.filter((card) => card.name === name);

const copiesOf = (owned: Record<string, number>): number[] =>
  PRODUCTS.map((product) => owned[product] ?? 0);

// What spellbookbuilder.com shows for Core Set x2, Forcemaster vs Warlord x1
// and Druid vs Necromancer x1.
const DISPEL_COPIES = 15;
const DISSOLVE_COPIES = 14;
const PROMO_PRODUCT = "Promo";

describe("card provenance", () => {
  it("places every printed card in a product, and no other card", () => {
    for (const card of cards) {
      const placed = card.sets.length > 0;
      const printed = card.status === "printed" || card.status === "promo";

      expect(placed, card.name).toBe(printed);
    }
  });

  it("only names products from the collection list", () => {
    for (const card of cards) {
      for (const set of card.sets) {
        expect(PRODUCTS, card.name).toContain(set);
      }
    }
  });

  it("puts Killer Bees in the Academy Druid expansion, not the Core Set", () => {
    expect(named("Killer Bees")[0]?.sets).toEqual(["Academy Druid"]);
  });

  it("lists a card printed in several products under all of them", () => {
    expect(named("Dispel")[0]?.sets).toEqual(
      expect.arrayContaining([
        "Core Set",
        "Core Set (2015)",
        "Druid vs Necromancer",
      ]),
    );
  });

  it("files a card seen only in the Lost Grimoire 2 thread as concept", () => {
    expect(named("Teleportation Scrolls")[0]).toMatchObject({
      sets: [],
      plannedIn: ["Lost Grimoire Vol. 2"],
      status: "concept",
    });
  });

  it("files the two hand-added playtest cards as concept", () => {
    for (const name of ["Seismic Hammer", "Steam Elemental"]) {
      expect(named(name)[0], name).toMatchObject({
        sets: [],
        plannedIn: ["Lost Grimoire Vol. 2"],
        status: "concept",
      });
    }
  });

  it("tags a printed card on the Lost Grimoire 2 card sheets as planned for it", () => {
    for (const name of ["Dig In", "Remove Curse"]) {
      expect(named(name)[0], name).toMatchObject({
        status: "printed",
        plannedIn: ["Lost Grimoire Vol. 2"],
      });
    }
  });

  it("leaves no card unknown", () => {
    expect(cards.filter((card) => card.status === "unknown")).toEqual([]);
  });

  it("keeps a promo that is also planned for Lost Grimoire Vol. 2 a promo", () => {
    expect(named("Flame Strike")[0]).toMatchObject({
      sets: ["Promo"],
      status: "promo",
      plannedIn: ["Lost Grimoire Vol. 2"],
    });
  });
});

describe("mage provenance", () => {
  const provenanceOf = (id: string) =>
    mageProvenanceFor(magesById.get(id)?.imageCardId ?? null);

  it("marks the mages only the unreleased Lost Grimoire Vol. 2 has as concept", () => {
    for (const id of [
      "sistarran-wizard",
      "salenia-forcemaster",
      "elementalist",
      "monk",
    ]) {
      expect(provenanceOf(id)?.status, id).toBe("concept");
    }
  });

  it("places the Adramelech Warlock in Forged in Fire, where the spreadsheet files it by name", () => {
    expect(provenanceOf("adramelech-warlock")).toMatchObject({
      status: "printed",
      sets: ["Forged in Fire"],
    });
  });

  it("leaves no mage unknown", () => {
    for (const id of magesById.keys()) {
      expect(provenanceOf(id)?.status, id).not.toBe("unknown");
    }
  });

  it("places a Core Set mage in both Core Set printings", () => {
    expect(provenanceOf("wizard")?.sets).toEqual([
      "Core Set",
      "Core Set (2015)",
    ]);
  });
});

describe("owned copies across sets", () => {
  // The same collection gives these totals in the Own column of
  // spellbookbuilder.com.
  const owned = copiesOf({
    "Core Set": 2,
    "Forcemaster vs Warlord": 1,
    "Druid vs Necromancer": 1,
  });
  const idOf = (name: string) => named(name)[0]?.id ?? "";

  it("adds the copies from every owned product that holds the card", () => {
    expect(ownedCopies(idOf("Dispel"), owned)).toBe(DISPEL_COPIES);
    expect(ownedCopies(idOf("Dissolve"), owned)).toBe(DISSOLVE_COPIES);
  });
});

describe("errata flags", () => {
  const flagged = (name: string) =>
    named(name).some((card) => errataCardIds.has(card.id.toLowerCase()));

  it("flags cards with an errata in print", () => {
    // The yellow marks on spellbookbuilder.com agree.
    for (const name of ["Decoy", "Tanglevine", "Force Push"]) {
      expect(flagged(name), name).toBe(true);
    }
  });

  it("does not flag cards whose errata is only planned for Lost Grimoire Vol. 2", () => {
    for (const name of ["Killer Bees", "Alluring Orchid"]) {
      expect(flagged(name), name).toBe(false);
    }
  });

  it("does not flag a card with no errata", () => {
    expect(flagged("Fireball")).toBe(false);
  });
});

describe("concept cards", () => {
  it("treats a card found only in Lost Grimoire Vol. 2 as concept, whatever code it carries", () => {
    // Nunchucks carries MW1Q07, a code three other unrelated cards share.
    expect(named("Nunchucks")[0]).toMatchObject({
      sets: [],
      status: "concept",
      plannedIn: ["Lost Grimoire Vol. 2"],
    });
  });
});

describe("owned copies when a card has no copy counts", () => {
  const eekerId = named("Eeker")[0]?.id ?? "";

  it("is zero when the user owns none of the products the card appears in", () => {
    expect(ownedCopies(eekerId, copiesOf({ "Core Set": 2 }))).toBe(0);
  });

  it("is unknown when the user owns a product the card appears in", () => {
    expect(ownedCopies(eekerId, copiesOf({ [PROMO_PRODUCT]: 1 }))).toBeNull();
  });

  it("is unknown for a card no source places in a product", () => {
    const scrollsId = named("Teleportation Scrolls")[0]?.id ?? "";

    expect(ownedCopies(scrollsId, copiesOf({ "Core Set": 2 }))).toBeNull();
  });
});
