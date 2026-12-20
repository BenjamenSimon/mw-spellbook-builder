import type { Card } from "@/core/rules/types";
import { hasClarification } from "@/data/clarifications";
import styles from "./ClarificationMarker.module.css";

/** What the marker says: where to read the Supplement's note on the card. */
export const CLARIFICATION_HINT =
  "The official Rules and Codex Supplement has a clarification for this card. Its wording is in the card's details.";

/**
 * A teal "i" for a card the official Supplement clarifies, so it can be spotted
 * in a list without opening the card. It sits beside the gold errata "!", and a
 * card with both shows both. With `labelled` it also says "Clarification", for
 * places with room, such as under a grid tile. A card the Supplement has no
 * clarification for shows nothing.
 */
export const ClarificationMarker = ({
  card,
  labelled = false,
}: {
  card: Card;
  labelled?: boolean;
}) => {
  if (!hasClarification(card.id)) {
    return null;
  }

  return (
    <span
      className={styles.marker}
      data-labelled={labelled}
      role="img"
      aria-label="Has clarification"
      title={CLARIFICATION_HINT}
    >
      {labelled ? "i Clarification" : "i"}
    </span>
  );
};
