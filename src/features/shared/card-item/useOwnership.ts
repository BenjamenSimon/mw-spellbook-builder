import { savedSpellbookKey } from "@/core/persistence/savedSpellbooks";
import type { Ownership } from "@/core/rules/ownership";
import {
  isCollectionActive,
  ownedCopies,
  useCollectionStore,
} from "@/store/useCollectionStore";
import { useSpellbookStore } from "@/store/useSpellbookStore";

/**
 * What the Collection says about the card, against the copies in the spellbook
 * being built and in the other spellbooks set to deduct. The open spellbook does
 * not count twice: when it is a saved spellbook that is itself set to deduct,
 * its own deduction is left out of "elsewhere". Null while no Collection is set
 * up.
 */
export const useOwnership = (
  cardId: string,
  here: number,
): Ownership | null => {
  const productCopies = useCollectionStore((state) => state.productCopies);
  const deducted = useCollectionStore((state) => state.deducted);
  const deductedFlat = useCollectionStore((state) => state.deductedFlat);
  // Only the mage and the name, so adding a card does not render every row.
  const mageId = useSpellbookStore((state) => state.spellbook.mageId);
  const name = useSpellbookStore((state) => state.name);

  if (!isCollectionActive(productCopies)) {
    return null;
  }

  const openCopies =
    name === null
      ? 0
      : (deducted[savedSpellbookKey(mageId, name)]?.[cardId] ?? 0);

  return {
    owned: ownedCopies(cardId, productCopies),
    here,
    elsewhere: Math.max(0, (deductedFlat[cardId] ?? 0) - openCopies),
  };
};
