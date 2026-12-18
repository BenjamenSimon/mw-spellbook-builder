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
import type { Card, Mage, Spellbook } from "@/core/rules/types";
import { cards, cardsById } from "@/data/catalog";
import { useDisplayStore } from "@/store/useDisplayStore";

/**
 * Every card the mage can use that the Content shown level lets through, and
 * the filter chips those cards offer.
 */
export const useLegalCards = (mage: Mage) => {
  const contentFilter = useDisplayStore((state) => state.contentFilter);
  const legalCards = useMemo(
    () =>
      filterCards(
        cards.filter((card) => !isHiddenBy(contentFilter, card.status)),
        EMPTY_FILTERS,
        mage,
      ),
    [contentFilter, mage],
  );
  const options = useMemo(() => filterOptions(legalCards), [legalCards]);

  return { legalCards, options };
};

/**
 * The cards the catalog shows: the legal cards the filters leave, grouped by
 * type, and what the spellbook already has of each type.
 */
export const useCatalogCards = (
  spellbook: Spellbook,
  mage: Mage,
  filters: CatalogFilters,
  legalCards: Card[],
) => {
  const shownCards = useMemo(
    () => filterCards(legalCards, filters, mage),
    [legalCards, filters, mage],
  );
  const groups = groupByType(shownCards);
  const spellbookGroupsByType = new Map(
    spellbookGroups(spellbook, mage, cardsById).map((spellbookGroup) => [
      spellbookGroup.type,
      spellbookGroup,
    ]),
  );

  return { shownCards, groups, spellbookGroupsByType };
};
