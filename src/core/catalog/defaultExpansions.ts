import { UNKNOWN_SET } from "./cardSets";

/**
 * The Expansion chips a mage's catalog starts with: the sets the player owns
 * that some of the mage's cards come in, plus the Unknown set, because a card
 * no source places in a product may be theirs. Nothing when none of the sets
 * on offer is owned, so the list is not cut down to unplaced cards alone.
 */
export const defaultExpansions = (
  available: string[],
  ownedProducts: string[],
): string[] => {
  const owned = available.filter((set) => ownedProducts.includes(set));

  if (owned.length === 0) {
    return [];
  }

  return available.filter((set) => owned.includes(set) || set === UNKNOWN_SET);
};
