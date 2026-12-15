import { useMemo } from "react";
import { isHiddenBy } from "@/core/catalog/contentFilter";
import {
  type CatalogFilters,
  EMPTY_FILTERS,
  filterCards,
} from "@/core/catalog/filterCards";
import { filterOptions } from "@/core/catalog/filterOptions";
import { groupByType } from "@/core/catalog/groupByType";
import { spellbookGroups } from "@/core/catalog/spellbookGroups";
import type { Mage, Spellbook } from "@/core/rules/types";
import { cards, cardsById } from "@/data/catalog";
import {
  isCollectionActive,
  useCollectionStore,
} from "@/store/useCollectionStore";
import { useDisplayStore } from "@/store/useDisplayStore";
import { inOwnedSets } from "./ownedCards";

/** Whether the sets the player owns are the default set filter, and whether they alone are listed. */
export interface OwnedSetsState {
  inPlay: boolean;
  only: boolean;
}

/**
 * The cards the catalog shows: every card the mage can use, the ones the
 * filters leave, grouped by type, and what the spellbook already has of each
 * type. While a collection is set and no set chip is picked, the cards the
 * filters leave are only from the sets the player owns, unless they ask for
 * all sets.
 */
export const useCatalogCards = (
  spellbook: Spellbook,
  mage: Mage,
  filters: CatalogFilters,
) => {
  const contentFilter = useDisplayStore((state) => state.contentFilter);
  const catalogCards = useMemo(
    () => cards.filter((card) => !isHiddenBy(contentFilter, card.status)),
    [contentFilter],
  );
  const legalCards = useMemo(
    () => filterCards(catalogCards, EMPTY_FILTERS, mage),
    [catalogCards, mage],
  );
  const options = useMemo(() => filterOptions(legalCards), [legalCards]);
  const productCopies = useCollectionStore((state) => state.productCopies);
  // The sets the player owns are the default set filter, until a set chip or
  // "Show all sets" says otherwise. Nothing is owned until a product is set.
  const ownedSetsInPlay =
    isCollectionActive(productCopies) && filters.expansions.length === 0;
  const ownedOnly = ownedSetsInPlay && !filters.showUnowned;
  const shownCards = useMemo(() => {
    const matching = filterCards(catalogCards, filters, mage);

    return ownedOnly
      ? matching.filter((card) => inOwnedSets(card, productCopies))
      : matching;
  }, [catalogCards, filters, mage, ownedOnly, productCopies]);
  const groups = groupByType(shownCards);
  const spellbookGroupsByType = new Map(
    spellbookGroups(spellbook, mage, cardsById).map((spellbookGroup) => [
      spellbookGroup.type,
      spellbookGroup,
    ]),
  );

  return {
    legalCards,
    options,
    shownCards,
    groups,
    spellbookGroupsByType,
    ownedSets: { inPlay: ownedSetsInPlay, only: ownedOnly },
  };
};
