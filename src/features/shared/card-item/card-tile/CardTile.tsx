import { memo, useState } from "react";
import { plural } from "@/core/text/plural";
import { CardDetailModal } from "../CardDetailModal";
import { CardStepper } from "../CardStepper";
import { ClarificationMarker } from "../ClarificationMarker";
import type { CardEntryProps } from "../cardEntryProps";
import { ErrataMarker } from "../ErrataMarker";
import { OwnershipLine } from "../OwnershipLine";
import { StatusBadge } from "../StatusBadge";
import { useOwnership } from "../useOwnership";
import styles from "./CardTile.module.css";

/**
 * A card image with its points and a stepper, for the grid view. Tapping the
 * image opens a detail modal with oracle text and tappable keywords — matching
 * the list view's inline expansion.
 */
export const CardTile = memo(
  ({
    card,
    count,
    points,
    blockedReason,
    problem = null,
    onAdd,
    onRemove,
  }: CardEntryProps) => {
    const [detailOpen, setDetailOpen] = useState(false);
    const ownership = useOwnership(card.id, count);

    return (
      <li
        className={styles.tile}
        data-in-spellbook={count > 0}
        data-problem={problem !== null}
      >
        <div className={styles.art} data-landscape={card.landscape}>
          <div className={styles.frame}>
            {card.image ? (
              <button
                type="button"
                className={styles.imageButton}
                aria-label={`View ${card.name} details`}
                onClick={() => setDetailOpen(true)}
              >
                <img
                  className={styles.image}
                  src={card.image}
                  alt={card.name}
                  loading="lazy"
                />
              </button>
            ) : (
              <span className={styles.placeholder}>{card.name}</span>
            )}
            <span className={styles.points}>{plural(points, "pt", "pts")}</span>
          </div>
        </div>
        <CardStepper
          card={card}
          count={count}
          blockedReason={blockedReason}
          onAdd={onAdd}
          onRemove={onRemove}
        />
        {ownership ? (
          <span className={styles.ownership}>
            <OwnershipLine ownership={ownership} />
          </span>
        ) : null}
        <ErrataMarker card={card} labelled={true} />
        <ClarificationMarker card={card} labelled={true} />
        <StatusBadge status={card.status} />
        {problem === null ? null : (
          <span className={styles.problem}>{problem}</span>
        )}
        <CardDetailModal
          open={detailOpen}
          card={card}
          onClose={() => setDetailOpen(false)}
        />
      </li>
    );
  },
);
