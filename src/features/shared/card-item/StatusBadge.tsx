import type { CardStatus } from "@/core/rules/types";
import styles from "./StatusBadge.module.css";

const BADGES: Partial<Record<CardStatus, { label: string; title: string }>> = {
  unknown: {
    label: "Unknown set",
    title: "No source places this card in a printed product.",
  },
  concept: {
    label: "Concept",
    title:
      "Only found in a planned set; no printed product is known to hold it.",
  },
};

/**
 * Flags a card or mage whose set is not known, or that was never printed. What
 * was printed, promos included, shows nothing.
 */
export const StatusBadge = ({ status }: { status: CardStatus }) => {
  const badge = BADGES[status];

  if (badge === undefined) {
    return null;
  }

  return (
    <span className={styles.badge} data-status={status} title={badge.title}>
      {badge.label}
    </span>
  );
};
