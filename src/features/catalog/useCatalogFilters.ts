import { useMemo } from "react";
import { create } from "zustand";
import { defaultExpansions } from "@/core/catalog/defaultExpansions";
import {
  type CatalogFilters,
  EMPTY_FILTERS,
  toggleValue,
} from "@/core/catalog/filterCards";
import { type FilterScope, withScope } from "@/core/catalog/filterScope";
import type { Mage } from "@/core/rules/types";
import { ownedProducts, useCollectionStore } from "@/store/useCollectionStore";

/**
 * A chip group in the filter bar: every filter but the search query and the
 * "Only" switch.
 */
export type FilterGroupKey = Exclude<
  keyof CatalogFilters,
  "query" | "onlyCards"
>;

export type FilterValue = CatalogFilters[FilterGroupKey][number];

interface CatalogFiltersStore {
  /** The mage the filters were set for; another mage starts afresh. */
  mageId: string | null;
  filters: CatalogFilters;
  /**
   * Changes a mage's filters. A mage with none stored yet starts from
   * `initial`.
   */
  setFilters: (
    mageId: string,
    initial: CatalogFilters,
    update: (current: CatalogFilters) => CatalogFilters,
  ) => void;
  reset: () => void;
}

/**
 * Kept outside the catalog so the search and chips survive a trip to the
 * Spellbook tab. In memory only: a reload starts afresh.
 */
export const useCatalogFiltersStore = create<CatalogFiltersStore>()(
  (set, get) => ({
    mageId: null,
    filters: EMPTY_FILTERS,

    setFilters: (mageId, initial, update) => {
      const current = get().mageId === mageId ? get().filters : initial;

      set({ mageId, filters: update(current) });
    },

    reset: () => {
      set({ mageId: null, filters: EMPTY_FILTERS });
    },
  }),
);

/**
 * What a mage's filters are before the player changes one: the sets they own
 * picked as Expansion chips, as if they had picked them themselves.
 */
const useInitialFilters = (expansionOptions: string[]): CatalogFilters => {
  const productCopies = useCollectionStore((state) => state.productCopies);

  return useMemo(
    () => ({
      ...EMPTY_FILTERS,
      expansions: defaultExpansions(
        expansionOptions,
        ownedProducts(productCopies),
      ),
    }),
    [expansionOptions, productCopies],
  );
};

/**
 * A mage's filters and the ways to change them. Until the player changes one,
 * the filters follow the Collection; from then on their own picks stay, and
 * Clear filters leaves nothing picked.
 */
export const useCatalogFilters = (mage: Mage, expansionOptions: string[]) => {
  const mageId = mage.id;
  const storedMageId = useCatalogFiltersStore((state) => state.mageId);
  const storedFilters = useCatalogFiltersStore((state) => state.filters);
  const setFilters = useCatalogFiltersStore((state) => state.setFilters);
  const initial = useInitialFilters(expansionOptions);

  const filters = storedMageId === mageId ? storedFilters : initial;

  const update = (change: (current: CatalogFilters) => CatalogFilters) => {
    setFilters(mageId, initial, change);
  };

  const setQuery = (query: string) => {
    update((current) => ({ ...current, query }));
  };

  const toggle = (group: FilterGroupKey, value: FilterValue) => {
    update((current) => {
      const selected = current[group] as FilterValue[];

      return { ...current, [group]: toggleValue(selected, value) };
    });
  };

  const setScope = (scope: FilterScope) => {
    update((current) => withScope(current, scope, mage));
  };

  /** Clears the chips and keeps the search query. */
  const clearChips = () => {
    update((current) => ({ ...EMPTY_FILTERS, query: current.query }));
  };

  return { filters, setQuery, toggle, setScope, clearChips };
};
