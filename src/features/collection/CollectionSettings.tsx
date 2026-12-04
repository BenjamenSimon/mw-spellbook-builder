import { Dialog } from "@/components/dialog/Dialog";
import { PRODUCTS } from "@/data/collectionData";
import { isCollectionActive, useCollectionStore } from "@/store/useCollectionStore";
import styles from "./CollectionSettings.module.css";

interface CollectionSettingsProps {
  open: boolean;
  onClose: () => void;
}

const PRODUCT_GROUPS: { label: string; indices: number[] }[] = [
  {
    label: "Core & Standalone Arena",
    indices: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  },
  {
    label: "Promos",
    indices: [12],
  },
  {
    label: "Mage Wars Academy",
    indices: [13, 14, 15, 16, 17, 18, 19, 20, 21],
  },
];

const MAX_COPIES = 4;

/**
 * Settings panel where the player configures how many copies of each product
 * they own. Used to show owned vs. used counts per card and dim mages whose
 * source product is at 0 copies.
 */
export const CollectionSettings = ({ open, onClose }: CollectionSettingsProps) => {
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
              <label
                className={styles.productName}
                htmlFor={`product-${idx}`}
              >
                {PRODUCTS[idx]}
              </label>
              <div className={styles.stepper}>
                <button
                  type="button"
                  className={styles.stepBtn}
                  disabled={productCopies[idx] === 0}
                  aria-label={`Remove a copy of ${PRODUCTS[idx]}`}
                  onClick={() =>
                    setProductCopies(idx, productCopies[idx] - 1)
                  }
                >
                  −
                </button>
                <span
                  id={`product-${idx}`}
                  className={styles.count}
                  aria-label={`${productCopies[idx]} copies of ${PRODUCTS[idx]}`}
                >
                  {productCopies[idx]}
                </span>
                <button
                  type="button"
                  className={styles.stepBtn}
                  disabled={productCopies[idx] >= MAX_COPIES}
                  aria-label={`Add a copy of ${PRODUCTS[idx]}`}
                  onClick={() =>
                    setProductCopies(idx, productCopies[idx] + 1)
                  }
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
