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
import { useDisplayStore } from "@/store/useDisplayStore";

/**
 * The cards the catalog shows: every card the mage can use, the ones the
 * filters leave, grouped by type, and what the spellbook already has of each
 * type.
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
  const shownCards = useMemo(
    () => filterCards(catalogCards, filters, mage),
    [catalogCards, filters, mage],
  );
  const groups = groupByType(shownCards);
  const spellbookGroupsByType = new Map(
    spellbookGroups(spellbook, mage, cardsById).map((spellbookGroup) => [
      spellbookGroup.type,
      spellbookGroup,
    ]),
  );

  return { legalCards, options, shownCards, groups, spellbookGroupsByType };
};
