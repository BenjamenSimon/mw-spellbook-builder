import { memo, useState } from "react";
import { schoolSummary } from "@/core/catalog/schoolSummary";
import { copiesOver, exceedsOwned } from "@/core/rules/ownership";
import { plural } from "@/core/text/plural";
import { CardStepper } from "../CardStepper";
import { ClarificationMarker } from "../ClarificationMarker";
import type { CardEntryProps } from "../cardEntryProps";
import { ErrataMarker } from "../ErrataMarker";
import { OwnershipLine } from "../OwnershipLine";
import { StatusBadge } from "../StatusBadge";
import { useOwnership } from "../useOwnership";
import { CardDetails } from "./CardDetails";
import styles from "./CardRow.module.css";

/**
 * A card with its points and a stepper. Tapping it opens the card image and
 * text. When the collection is configured, its details line says how many
 * copies are owned and used, and the row flags when spellbook copies exceed
 * what the player owns.
 */
export const CardRow = memo(
  ({
    card,
    count,
    points,
    blockedReason,
    problem = null,
    onAdd,
    onRemove,
  }: CardEntryProps) => {
    const [expanded, setExpanded] = useState(false);
    const ownership = useOwnership(card.id, count);
    const over =
      ownership !== null && exceedsOwned(ownership) ? copiesOver(ownership) : 0;
    const overLimit = over > 0;

    const details = [schoolSummary(card), ...card.subtypes].join(" · ");

    return (
      <li
        className={styles.row}
        data-in-spellbook={count > 0}
        data-problem={problem !== null || overLimit}
      >
        <div className={styles.main}>
          <button
            type="button"
            className={styles.summary}
            aria-expanded={expanded}
            onClick={() => setExpanded((isExpanded) => !isExpanded)}
          >
            <span className={styles.heading}>
              <span className={styles.name} data-card-name={true}>
                {card.name}
              </span>
              <ErrataMarker card={card} />
              <ClarificationMarker card={card} />
            </span>
            <span className={styles.details}>
              <span className={styles.detailsText}>
                {details}
                <StatusBadge status={card.status} />
              </span>
              {ownership ? (
                <span className={styles.ownership}>
                  <OwnershipLine ownership={ownership} />
                </span>
              ) : null}
            </span>
            {problem === null ? null : (
              <span className={styles.problem}>{problem}</span>
            )}
            {overLimit ? (
              <span className={styles.problem}>Exceeds owned by {over}</span>
            ) : null}
          </button>
          <span className={styles.points}>{plural(points, "pt", "pts")}</span>
          <CardStepper
            card={card}
            count={count}
            blockedReason={blockedReason}
            onAdd={onAdd}
            onRemove={onRemove}
          />
        </div>
        {expanded ? <CardDetails card={card} /> : null}
      </li>
    );
  },
);
