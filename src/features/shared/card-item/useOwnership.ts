import type { Ownership } from "@/core/rules/ownership";
import {
  isCollectionActive,
  ownedCopies,
  useCollectionStore,
} from "@/store/useCollectionStore";

/**
 * What the Collection says about the card, against the copies in the spellbook
 * being built and in the other spellbooks set to deduct. Null while no
 * Collection is set up.
 */
export const useOwnership = (
  cardId: string,
  here: number,
): Ownership | null => {
  const productCopies = useCollectionStore((state) => state.productCopies);
  const deductedFlat = useCollectionStore((state) => state.deductedFlat);

  if (!isCollectionActive(productCopies)) {
    return null;
  }

  return {
    owned: ownedCopies(cardId, productCopies),
    here,
    elsewhere: deductedFlat[cardId] ?? 0,
  };
};
