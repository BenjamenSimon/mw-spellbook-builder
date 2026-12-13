import type { Card } from "@/core/rules/types";
import { hasErrata } from "@/data/collectionData";
import { errataNotesFor } from "@/data/errata";
import styles from "./ErrataMarker.module.css";

/**
 * What the marker and the badge inside the card say about errata: where to read
 * it, which is the card's details when the Supplement's wording is on hand.
 */
export const errataHint = (cardId: string): string =>
  errataNotesFor(cardId).length > 0
    ? "This card has official errata. Its wording is in the card's details."
    : "This card has official errata. Check the official Rules and Codex Supplement for the corrected text.";

/**
 * A gold "!" for a card with official errata, so it can be spotted in a list
 * without opening the card. With `labelled` it also says "Errata", for places
 * with room, such as under a grid tile. A card with no errata shows nothing.
 */
export const ErrataMarker = ({
  card,
  labelled = false,
}: {
  card: Card;
  labelled?: boolean;
}) => {
  if (!hasErrata(card.id)) {
    return null;
  }

  return (
    <span
      className={styles.marker}
      data-labelled={labelled}
      role="img"
      aria-label="Has errata"
      title={errataHint(card.id)}
    >
      {labelled ? "! Errata" : "!"}
    </span>
  );
};
