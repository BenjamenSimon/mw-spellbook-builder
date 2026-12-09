import type { Card } from "@/core/rules/types";

/** What the set filter calls a card that no source places in a product. */
export const UNKNOWN_SET = "Unknown set";

/** What the set filter calls a card that was only ever planned, never printed. */
export const NOT_PRINTED_SET = "Not printed (concept)";

const STAND_INS: readonly string[] = [UNKNOWN_SET, NOT_PRINTED_SET];

/** Whether a set label is one of the stand-ins above rather than a product. */
export const isStandIn = (set: string): boolean => STAND_INS.includes(set);

/**
 * The sets a card counts as being in, for filtering and listing: every product
 * it was printed in, or a stand-in when it has none so it can still be found.
 */
export const cardSets = (card: Pick<Card, "sets" | "status">): string[] => {
  if (card.sets.length > 0) {
    return card.sets;
  }

  return [card.status === "concept" ? NOT_PRINTED_SET : UNKNOWN_SET];
};
