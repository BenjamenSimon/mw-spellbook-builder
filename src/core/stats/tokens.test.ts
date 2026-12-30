import { makeCard } from "@/core/rules/fixtures";
import type { Card } from "@/core/rules/types";
import { magesById } from "@/data/catalog";
import { MAGE_MARKERS, tokensNeeded } from "./tokens";

const needed = (card: Partial<Card>, mageId = "wizard") =>
  tokensNeeded([makeCard(card)], mageId);

describe("tokensNeeded", () => {
  it("lists the conditions the cards can cause, in alphabetical order", () => {
    const { conditions } = needed({
      effect: "The target gains Weak and Cripple, then Stagger.",
    });

    expect(conditions).toEqual(["Cripple", "Stagger", "Weak"]);
  });

  it("finds a condition on an attack line", () => {
    expect(
      needed({ attackBar: "Melee | 3d6 | d12 7+ = Stun" }).conditions,
    ).toEqual(["Stun"]);
  });

  it("does not count Poison or Slow, which have no marker, or Burnproof as a Burn", () => {
    expect(
      needed({ effect: "Poison damage. Burnproof. Slow." }).conditions,
    ).toEqual([]);
  });

  it("tells a Zombie marker from a zombie creature", () => {
    expect(
      needed({ effect: "Target zombie creature gains Melee +1." }).conditions,
    ).toEqual([]);
    expect(
      needed({ effect: "Place a Zombie marker on that creature." }).conditions,
    ).toEqual(["Zombie"]);
  });

  it("lists the counters that spells and traits ask for", () => {
    const { spellTokens } = needed({
      traits: ["Dissipate 3", "Rage +2"],
      effect: "Pushed 1 zone in a random direction.",
    });

    expect(spellTokens).toEqual(["Dissipate", "Rage", "Compass"]);
  });

  it("adds the markers of the mage's own ability", () => {
    expect(needed({}, "beastmaster").mageMarkers).toEqual(["Pet"]);
    expect(needed({}, "anvil-throne-warlord").mageMarkers).toEqual(["Rune"]);
    expect(needed({}, "wizard").mageMarkers).toEqual([]);
  });

  it("adds none when no mage is chosen", () => {
    expect(tokensNeeded([], null).mageMarkers).toEqual([]);
  });

  it("only names mages that exist", () => {
    for (const id of Object.keys(MAGE_MARKERS)) {
      expect(magesById.has(id), id).toBe(true);
    }
  });
});
