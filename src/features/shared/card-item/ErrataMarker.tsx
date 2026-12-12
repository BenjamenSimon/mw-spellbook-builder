import type { Card } from "@/core/rules/types";
import { hasErrata } from "@/data/collectionData";
import styles from "./ErrataMarker.module.css";

/** What the marker and the badge inside the card say about errata. */
export const ERRATA_HINT =
  "This card has official errata — check the latest Codex for the corrected text.";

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
      title={ERRATA_HINT}
    >
      {labelled ? "! Errata" : "!"}
    </span>
  );
};
