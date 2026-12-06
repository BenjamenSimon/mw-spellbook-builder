import { Dialog } from "@/components/dialog/Dialog";
import { PRODUCTS } from "@/data/collectionData";
import {
  isCollectionActive,
  useCollectionStore,
} from "@/store/useCollectionStore";
import styles from "./CollectionSettings.module.css";

interface CollectionSettingsProps {
  open: boolean;
  onClose: () => void;
}

// Product index boundaries — these are positional in the xlsx column order,
// so they are named constants rather than inline magic numbers.
const ARENA_PRODUCT_COUNT = 12; // Core Set … Lost Grimoire Vol. 2
const PROMO_INDEX = 12;
const ACADEMY_START_INDEX = 13;

const ARENA_INDICES = Array.from({ length: ARENA_PRODUCT_COUNT }, (_, i) => i);
const PROMO_INDICES = [PROMO_INDEX];
const ACADEMY_INDICES = Array.from(
  { length: PRODUCTS.length - ACADEMY_START_INDEX },
  (_, i) => i + ACADEMY_START_INDEX,
);

const PRODUCT_GROUPS: { label: string; indices: number[] }[] = [
  { label: "Core & Standalone Arena", indices: ARENA_INDICES },
  { label: "Promos", indices: PROMO_INDICES },
  { label: "Mage Wars Academy", indices: ACADEMY_INDICES },
];

const MAX_COPIES = 4;

/**
 * Settings panel where the player configures how many copies of each product
 * they own. Used to show owned vs. used counts per card and dim mages whose
 * source product is at 0 copies.
 */
export const CollectionSettings = ({
  open,
  onClose,
}: CollectionSettingsProps) => {
  const productCopies = useCollectionStore((s) => s.productCopies);
  const setProductCopies = useCollectionStore((s) => s.setProductCopies);
  const reset = useCollectionStore((s) => s.reset);
  const active = isCollectionActive(productCopies);

  return (
    <Dialog
      open={open}
      title="My Collection"
      onClose={onClose}
      closeButton={true}
      className={styles.dialog}
    >
      <p className={styles.intro}>
        Set how many copies of each product you own. The builder will then show
        how many physical copies of each card you have available.
      </p>
      {PRODUCT_GROUPS.map((group) => (
        <section key={group.label} className={styles.group}>
          <h3 className={styles.groupLabel}>{group.label}</h3>
          {group.indices.map((idx) => (
            <div key={idx} className={styles.row}>
              <span className={styles.productName}>{PRODUCTS[idx]}</span>
              <div className={styles.stepper}>
                <button
                  type="button"
                  className={styles.stepBtn}
                  disabled={productCopies[idx] === 0}
                  aria-label={`Remove a copy of ${PRODUCTS[idx]}`}
                  onClick={() => setProductCopies(idx, productCopies[idx] - 1)}
                >
                  −
                </button>
                <span className={styles.count} aria-hidden={true}>
                  {productCopies[idx]}
                </span>
                <button
                  type="button"
                  className={styles.stepBtn}
                  disabled={productCopies[idx] >= MAX_COPIES}
                  aria-label={`Add a copy of ${PRODUCTS[idx]}`}
                  onClick={() => setProductCopies(idx, productCopies[idx] + 1)}
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </section>
      ))}
      {active ? (
        <button
          type="button"
          className={styles.resetBtn}
          onClick={() => {
            reset();
            onClose();
          }}
        >
          Reset collection
        </button>
      ) : null}
    </Dialog>
  );
};
