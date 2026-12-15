import type { Card } from "@/core/rules/types";
import { ownedCopies } from "@/store/useCollectionStore";

/**
 * Whether a card belongs in the list of the sets the player owns: a product
 * they own has it, or no source places it in a product, so whether they own it
 * cannot be told and it is kept rather than lost. A card found only in a
 * planned set cannot be owned.
 */
export const inOwnedSets = (card: Card, productCopies: number[]): boolean =>
  card.status !== "concept" && ownedCopies(card.id, productCopies) !== 0;
