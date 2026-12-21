import { savedSpellbookKey } from "@/core/persistence/savedSpellbooks";
import {
  copiesElsewhere,
  OPEN_SPELLBOOK_COUNTS_ONCE,
  type Ownership,
} from "@/core/rules/ownership";
import {
  isCollectionActive,
  ownedCopies,
  useCollectionStore,
} from "@/store/useCollectionStore";
import { useSpellbookStore } from "@/store/useSpellbookStore";

/**
 * What the Collection says about the card, against the copies in the spellbook
 * being built and in the spellbooks set to deduct. The open spellbook counts
 * again when it is itself set to deduct; see OPEN_SPELLBOOK_COUNTS_ONCE. Null
 * while no Collection is set up.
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
    elsewhere: copiesElsewhere(
      deductedFlat[cardId] ?? 0,
      openCopies,
      OPEN_SPELLBOOK_COUNTS_ONCE,
    ),
  };
};
