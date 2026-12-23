import { cards } from "@/data/catalog";
import { promoPacks, provenanceFor } from "@/data/provenance";

const PROMO_PRODUCT = "Promo";
const PROMO_CARDS = 71;
const EXCLUSIVE_CARDS = 34;
const REPRINT_CARDS = 37;
const UNTRACED_CARDS = 24;

const promoOf = (name: string) => {
  const card = cards.find((candidate) => candidate.name === name);
  return card ? provenanceFor(card.id)?.promo : undefined;
};

const promoCards = cards.filter((card) => provenanceFor(card.id)?.promo);
const inPack = (packId: string) =>
  promoCards.filter((card) =>
    provenanceFor(card.id)?.promo?.packs.includes(packId),
  );
const inCategory = (category: string) =>
  promoCards.filter(
    (card) => provenanceFor(card.id)?.promo?.category === category,
  );

describe("promo categories", () => {
  it("gives every card in the Promo product a category", () => {
    for (const card of cards.filter((c) => c.sets.includes(PROMO_PRODUCT))) {
      expect(promoOf(card.name), card.name).toBeDefined();
    }
  });

  it("counts the promo cards by category", () => {
    expect(promoCards).toHaveLength(PROMO_CARDS);
    expect(inCategory("exclusive")).toHaveLength(EXCLUSIVE_CARDS);
    expect(inCategory("reprint")).toHaveLength(REPRINT_CARDS);
  });

  it("calls a card that is only a promo exclusive", () => {
    expect(promoOf("Heart of Gravikor")).toEqual({
      category: "exclusive",
      packs: ["dice-tower-2014-funding"],
    });
  });

  it("calls a promo that is also in a printed set a reprint", () => {
    expect(promoOf("Gravikor")).toEqual({
      category: "reprint",
      packs: ["dice-tower-2013"],
    });
  });

  it("counts a Dice Tower card that is only in a set today as a reprint", () => {
    const ballista = cards.find((card) => card.name === "Ballista");

    expect(ballista?.sets).toEqual(["Lost Grimoire"]);
    expect(promoOf("Ballista")).toEqual({
      category: "reprint",
      packs: ["dice-tower-2013"],
    });
  });

  it("gives an ordinary card no promo category", () => {
    expect(promoOf("Fireball")).toBeUndefined();
  });
});

describe("promo packs", () => {
  it("holds as many cards in each pack as its source says", () => {
    for (const [id, pack] of Object.entries(promoPacks)) {
      if (pack.cardCount !== undefined) {
        expect(inPack(id), id).toHaveLength(pack.cardCount);
      }
    }
  });

  it("says how sure each list is", () => {
    expect(promoPacks["dice-tower-2014-store"]?.evidence).toBe("confirmed");
    expect(promoPacks["bgd-first-printing"]?.evidence).toBe("confirmed");
    expect(promoPacks["dice-tower-2013"]?.evidence).toBe("lead");
  });

  it("traces Ankh of Asyra to the first printing of Battlegrounds: Domination", () => {
    expect(promoOf("Ankh of Asyra")).toEqual({
      category: "exclusive",
      packs: ["bgd-first-printing"],
    });
  });

  it("leaves a promo that no source names untraced rather than guessing", () => {
    const untraced = promoCards.filter(
      (card) => provenanceFor(card.id)?.promo?.packs.length === 0,
    );

    expect(untraced).toHaveLength(UNTRACED_CARDS);
    expect(promoOf("Altar of Peace")?.packs).toEqual([]);
  });
});

describe("promo sets", () => {
  it("lists only the set for a promo that is sold in one", () => {
    const gravikor = cards.find((card) => card.name === "Gravikor");

    expect(gravikor?.sets).toEqual(["Battlegrounds: Domination"]);
  });

  it("lists Promo only for the cards that are only a promo", () => {
    const listed = cards.filter((card) => card.sets.includes(PROMO_PRODUCT));

    expect(listed).toEqual(inCategory("exclusive"));
    expect(listed.every((card) => card.sets.length === 1)).toBe(true);
  });
});
