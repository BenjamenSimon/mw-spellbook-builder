import {
  exceedsOwned,
  type Ownership,
  ownedBreakdown,
  ownedLine,
} from "@/core/rules/ownership";
import styles from "./OwnershipLine.module.css";

/**
 * How many copies of a card the Collection holds and how many spellbooks use,
 * such as "5 owned (3 used)". Hovering it gives the split between this
 * spellbook and the others. It turns red when this spellbook takes more copies
 * than are left.
 */
export const OwnershipLine = ({ ownership }: { ownership: Ownership }) => (
  <span
    className={styles.line}
    data-over={exceedsOwned(ownership)}
    title={ownedBreakdown(ownership)}
  >
    {ownedLine(ownership)}
  </span>
);
