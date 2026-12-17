import type { Card } from "@/core/rules/types";
import { cards } from "@/data/catalog";
import { PRODUCTS } from "@/data/collectionData";
import { inOwnedSets } from "./ownedCards";

const owning = (...products: string[]): number[] =>
  PRODUCTS.map((product) => (products.includes(product) ? 1 : 0));

const named = (name: string): Card => {
  const card = cards.find((candidate) => candidate.name === name);

  if (!card) {
    throw new Error(`No card named ${name}`);
  }

  return card;
};

const withStatus = (status: Card["status"]): Card => {
  const card = cards.find((candidate) => candidate.status === status);

  if (!card) {
    throw new Error(`No ${status} card`);
  }

  return card;
};

describe("inOwnedSets", () => {
  it("includes a card that a product the player owns has", () => {
    expect(inOwnedSets(named("Fireball"), owning("Core Set"))).toBe(true);
  });

  it("leaves out a card that is only in products the player does not own", () => {
    expect(inOwnedSets(named("Acid Ball"), owning("Core Set"))).toBe(false);
    expect(
      inOwnedSets(named("Acid Ball"), owning("Druid vs Necromancer")),
    ).toBe(true);
  });

  it("keeps a card no source places in a product, as it may be theirs", () => {
    const unplaced: Card = {
      ...named("Fireball"),
      id: "unplaced",
      sets: [],
      status: "unknown",
    };

    expect(inOwnedSets(unplaced, owning("Core Set"))).toBe(true);
  });

  it("leaves out a card found only in a planned set", () => {
    expect(inOwnedSets(withStatus("concept"), owning("Core Set"))).toBe(false);
  });
});
