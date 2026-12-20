import { memo, useState } from "react";
import { schoolSummary } from "@/core/catalog/schoolSummary";
import { plural } from "@/core/text/plural";
import {
  isCollectionActive,
  ownedCopies,
  useCollectionStore,
} from "@/store/useCollectionStore";
import { CardStepper } from "../CardStepper";
import { ClarificationMarker } from "../ClarificationMarker";
import type { CardEntryProps } from "../cardEntryProps";
import { ErrataMarker } from "../ErrataMarker";
import { StatusBadge } from "../StatusBadge";
import { CardDetails } from "./CardDetails";
import styles from "./CardRow.module.css";

/**
 * A card with its points and a stepper. Tapping it opens the card image and
 * text. When the collection is configured, shows a used/owned count and flags
 * when spellbook copies exceed what the player owns.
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
    const productCopies = useCollectionStore((s) => s.productCopies);
    const deductedFlat = useCollectionStore((s) => s.deductedFlat);
    const collectionActive = isCollectionActive(productCopies);
    const owned = collectionActive
      ? ownedCopies(card.id, productCopies, deductedFlat)
      : null;
    const overLimit = owned !== null && count > owned;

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
              {details}
              <StatusBadge status={card.status} />
            </span>
            {problem === null ? null : (
              <span className={styles.problem}>{problem}</span>
            )}
            {overLimit ? (
              <span className={styles.problem}>
                Exceeds owned ({count}/{owned})
              </span>
            ) : null}
          </button>
          <span className={styles.points}>{plural(points, "pt", "pts")}</span>
          {collectionActive ? (
            <span
              className={styles.owned}
              data-over-limit={overLimit}
              title={
                owned === null
                  ? "How many copies you own is not known for this card"
                  : `${owned} copies owned`
              }
            >
              {count}/{owned === null ? "?" : owned}
            </span>
          ) : null}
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
