import type { Card, Mage, Spellbook } from "@/core/rules/types";
import { cards, magesById } from "@/data/catalog";
import { useSpellbookStore } from "@/store/useSpellbookStore";

// Test fixtures for the builder screens, built on the real catalog.

export const FIREBALL = "d8562a1d-6a95-4ca4-99aa-91c5ca769a33";
export const LIGHTNING_BOLT = "9217f8a0-e46d-401e-b8b6-477100eaba54";
export const MANA_CRYSTAL = "9efdd1ac-d30c-4773-9ccd-f916470f4861";
const ALFIYA = "05102a2c-509c-41c1-a751-787f4c499f40";
const WATER_ELEMENTAL = "b9ced997-b7fb-4cef-9f57-7264f3fea633";

const FIREBALL_COPIES = 3;
const BOLT_COPIES = 2;
const CRYSTAL_COPIES = 2;
const BOLT_LIMIT = 4;
const ALFIYA_COPIES = 4;
const ELEMENTAL_COPIES = 3;
const FIREBALL_OVER_LIMIT = 5;

const wizardOrThrow = (): Mage => {
  const wizard = magesById.get("wizard");

  if (!wizard) {
    throw new Error("The catalog has no Wizard");
  }

  return wizard;
};

export const wizard = wizardOrThrow();

/** The catalog card with this name; the test fails when there is none. */
export const catalogCard = (name: string): Card => {
  const card = cards.find((candidate) => candidate.name === name);

  if (!card) {
    throw new Error(`No card named ${name}`);
  }

  return card;
};

const wizardSpellbook = (counts: Spellbook["counts"]): Spellbook => ({
  mageId: wizard.id,
  counts,
});

/**
 * 18 / 120: Fireball 3 x 4 (Fire, untrained), Lightning Bolt 2 x 2, Mana
 * Crystal 2 x 1.
 */
export const smallSpellbook = wizardSpellbook({
  [FIREBALL]: FIREBALL_COPIES,
  [LIGHTNING_BOLT]: BOLT_COPIES,
  [MANA_CRYSTAL]: CRYSTAL_COPIES,
});

/**
 * 122 / 120: the small spellbook with 4 Lightning Bolts, 4 Alfiya (16 each) and
 * 3 Water Elementals (12 each).
 */
export const overBudgetSpellbook = wizardSpellbook({
  [FIREBALL]: FIREBALL_COPIES,
  [LIGHTNING_BOLT]: BOLT_LIMIT,
  [MANA_CRYSTAL]: CRYSTAL_COPIES,
  [ALFIYA]: ALFIYA_COPIES,
  [WATER_ELEMENTAL]: ELEMENTAL_COPIES,
});

/**
 * The small spellbook with 5 Fireballs: 26 / 120, one problem (max 4 copies).
 */
export const tooManyCopiesSpellbook = wizardSpellbook({
  [FIREBALL]: FIREBALL_OVER_LIMIT,
  [LIGHTNING_BOLT]: BOLT_COPIES,
  [MANA_CRYSTAL]: CRYSTAL_COPIES,
});

/** The over-budget spellbook with 5 Fireballs: 130 / 120 and one problem. */
export const overWithProblemSpellbook = {
  ...overBudgetSpellbook,
  counts: { ...overBudgetSpellbook.counts, [FIREBALL]: FIREBALL_OVER_LIMIT },
};

/**
 * Empties the app's spellbook store and its storage, for a test to start from
 * no spellbook.
 */
export const resetSpellbookStore = () => {
  localStorage.clear();
  useSpellbookStore.setState({
    spellbook: { mageId: null, counts: {} },
    name: null,
  });
};
