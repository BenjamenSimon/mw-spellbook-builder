import type { SavedSpellbook } from "@/core/persistence/savedSpellbooks";
import { summarizeSpellbook } from "@/core/rules/validateSpellbook";
import { plural } from "@/core/text/plural";
import { cardsById, spellbookMage } from "@/data/catalog";
import {
  isCollectionActive,
  useCollectionStore,
} from "@/store/useCollectionStore";
import { TrashIcon } from "../../TrashIcon";
import styles from "./SavedSpellbookRow.module.css";

interface SavedSpellbookRowProps {
  savedSpellbook: SavedSpellbook;
  onLoad: (savedSpellbook: SavedSpellbook) => void;
  onDelete?: (name: string) => void;
}

/**
 * Stable key identifying a saved spellbook in the collection deduction store:
 * "mageId::name".
 */
export const savedSpellbookKey = (saved: SavedSpellbook): string =>
  `${saved.spellbook.mageId ?? "unknown"}::${saved.name}`;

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
  const toggleDeduct = useCollectionStore((s) => s.toggleDeduct);
  const isDeducted = useCollectionStore((s) => s.isDeducted);
  const key = savedSpellbookKey(savedSpellbook);
  const deducted = isDeducted(key);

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
        <button
          type="button"
          className={styles.deduct}
          aria-pressed={deducted}
          title={
            deducted
              ? "Stop deducting this spellbook from your collection"
              : "Deduct this spellbook's cards from your available collection"
          }
          onClick={() => toggleDeduct(key, spellbook.counts)}
        >
          {deducted ? "−" : "○"}
        </button>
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
