import { create } from "zustand";
import { readStoredJson, writeStored } from "@/core/persistence/storage";
import { cardCopyCounts, PRODUCTS } from "@/data/collectionData";
import { provenanceFor } from "@/data/provenance";

const STORAGE_KEY = "mw-spellbook-builder:collection";
const DEDUCT_KEY = "mw-spellbook-builder:deduct-books";

const readProductCopies = (): number[] => {
  const stored = readStoredJson(STORAGE_KEY);
  if (Array.isArray(stored) && stored.length === PRODUCTS.length) {
    return stored.map((v) => (typeof v === "number" ? Math.max(0, v) : 0));
  }
  return new Array<number>(PRODUCTS.length).fill(0);
};

/**
 * Deducted spellbooks are persisted as { key → cardCounts } where `key` is
 * "mageId::name".
 */
const readDeducted = (): Record<string, Record<string, number>> => {
  const stored = readStoredJson(DEDUCT_KEY);
  if (stored && typeof stored === "object" && !Array.isArray(stored)) {
    return stored as Record<string, Record<string, number>>;
  }
  return {};
};

/** Sums card counts across all deducted spellbooks into one flat map. */
const flattenDeducted = (
  deducted: Record<string, Record<string, number>>,
): Record<string, number> => {
  const result: Record<string, number> = {};
  for (const counts of Object.values(deducted)) {
    for (const [id, n] of Object.entries(counts)) {
      result[id] = (result[id] ?? 0) + n;
    }
  }
  return result;
};

/**
 * True when the products a card appears in are known and the user owns none of
 * them, so they own none of the card whatever its copy counts are.
 */
const ownsNoProductOf = (cardId: string, productCopies: number[]): boolean => {
  const sets = provenanceFor(cardId)?.sets ?? [];

  return (
    sets.length > 0 &&
    sets.every((set) => (productCopies[PRODUCTS.indexOf(set)] ?? 0) === 0)
  );
};

/**
 * How many physical copies of a card the user has available, accounting for
 * collection settings and spellbooks deducted from the global count.
 * Returns null when that cannot be known: the card has no copy counts and the
 * user owns a product it appears in, or nothing places it in a product.
 */
export const ownedCopies = (
  cardId: string,
  productCopies: number[],
  deductedFlat: Record<string, number> = {},
): number | null => {
  const counts = cardCopyCounts[cardId.toLowerCase()];
  if (!counts) {
    return ownsNoProductOf(cardId, productCopies) ? 0 : null;
  }
  const owned = counts.reduce(
    (sum, cardCount, i) => sum + cardCount * (productCopies[i] ?? 0),
    0,
  );
  const deducted = deductedFlat[cardId] ?? 0;
  return Math.max(0, owned - deducted);
};

/** Whether any product has been configured (at least one copy count > 0). */
export const isCollectionActive = (productCopies: number[]): boolean =>
  productCopies.some((n) => n > 0);

/** The names of the products the player has at least one copy of. */
export const ownedProducts = (productCopies: number[]): string[] =>
  PRODUCTS.filter((_, index) => (productCopies[index] ?? 0) > 0);

interface CollectionState {
  productCopies: number[];
  /**
   * Saved spellbooks toggled to deduct from the collection.
   * key ("mageId::name") → that spellbook's card counts.
   */
  deducted: Record<string, Record<string, number>>;
  /** Flat sum of all deducted card counts; rebuilt when deducted changes. */
  deductedFlat: Record<string, number>;

  setProductCopies: (index: number, count: number) => void;
  toggleDeduct: (key: string, counts: Record<string, number>) => void;
  isDeducted: (key: string) => boolean;
  reset: () => void;
}

export const useCollectionStore = create<CollectionState>()((set, get) => {
  const deducted = readDeducted();
  return {
    productCopies: readProductCopies(),
    deducted,
    deductedFlat: flattenDeducted(deducted),

    setProductCopies: (index, count) => {
      const next = [...get().productCopies];
      next[index] = Math.max(0, count);
      writeStored(STORAGE_KEY, JSON.stringify(next));
      set({ productCopies: next });
    },

    toggleDeduct: (key, counts) => {
      const next = { ...get().deducted };
      if (next[key]) {
        delete next[key];
      } else {
        next[key] = counts;
      }
      writeStored(DEDUCT_KEY, JSON.stringify(next));
      set({ deducted: next, deductedFlat: flattenDeducted(next) });
    },

    isDeducted: (key) => Boolean(get().deducted[key]),

    reset: () => {
      const zeros = new Array<number>(PRODUCTS.length).fill(0);
      writeStored(STORAGE_KEY, JSON.stringify(zeros));
      set({ productCopies: zeros });
    },
  };
});
