import { useCollectionStore } from "@/store/useCollectionStore";
import styles from "./DeductSwitch.module.css";

interface DeductSwitchProps {
  /** Identifies the spellbook in the Collection's deduction store. */
  spellbookKey: string;
  /** The spellbook's card counts, taken off the Collection while it is on. */
  counts: Record<string, number>;
  name: string;
}

/**
 * A switch that takes a spellbook's cards off the copies the Collection holds:
 * off at the left, on at the right. It reads the saved state, so it moves as
 * soon as it is clicked.
 */
export const DeductSwitch = ({
  spellbookKey,
  counts,
  name,
}: DeductSwitchProps) => {
  const deducted = useCollectionStore((state) =>
    Boolean(state.deducted[spellbookKey]),
  );
  const toggleDeduct = useCollectionStore((state) => state.toggleDeduct);

  return (
    <input
      type="checkbox"
      role="switch"
      aria-checked={deducted}
      className={styles.switch}
      checked={deducted}
      aria-label={`Deduct ${name} from your collection`}
      title={
        deducted
          ? "Stop deducting this spellbook from your collection"
          : "Deduct this spellbook's cards from your available collection"
      }
      onChange={() => toggleDeduct(spellbookKey, counts)}
    />
  );
};
