import {
  type SavedSpellbook,
  savedSpellbookKey,
} from "@/core/persistence/savedSpellbooks";
import { summarizeSpellbook } from "@/core/rules/validateSpellbook";
import { plural } from "@/core/text/plural";
import { cardsById, spellbookMage } from "@/data/catalog";
import {
  isCollectionActive,
  useCollectionStore,
} from "@/store/useCollectionStore";
import { TrashIcon } from "../../TrashIcon";
import { DeductSwitch } from "../deduct-switch/DeductSwitch";
import styles from "./SavedSpellbookRow.module.css";

interface SavedSpellbookRowProps {
  savedSpellbook: SavedSpellbook;
  onLoad: (savedSpellbook: SavedSpellbook) => void;
  onDelete?: (name: string) => void;
}

/**
 * One saved spellbook: load it, delete it, or toggle it as "deducted" from
 * the global collection count. The deduct toggle only appears when collection
 * tracking is active (at least one product owned).
 */
export const SavedSpellbookRow = ({
  savedSpellbook,
  onLoad,
  onDelete,
}: SavedSpellbookRowProps) => {
  const { name, spellbook } = savedSpellbook;
  const mage = spellbookMage(spellbook);
  const points = mage
    ? summarizeSpellbook(spellbook, mage, cardsById).points
    : 0;

  const productCopies = useCollectionStore((s) => s.productCopies);
  const collectionActive = isCollectionActive(productCopies);

  return (
    <li className={styles.row}>
      <button
        type="button"
        className={styles.load}
        onClick={() => onLoad(savedSpellbook)}
      >
        <span className={styles.name}>{name}</span>
        <span className={styles.points}>{plural(points, "pt", "pts")}</span>
      </button>
      {collectionActive ? (
        <DeductSwitch
          spellbookKey={savedSpellbookKey(spellbook.mageId, name)}
          counts={spellbook.counts}
          name={name}
        />
      ) : null}
      {onDelete ? (
        <button
          type="button"
          className={styles.delete}
          aria-label={`Delete ${name}`}
          title={`Delete ${name}`}
          onClick={() => onDelete(name)}
        >
          <TrashIcon />
        </button>
      ) : null}
    </li>
  );
};
