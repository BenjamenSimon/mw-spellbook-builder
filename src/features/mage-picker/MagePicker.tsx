import { ConfirmDialog } from "@/components/confirm-dialog/ConfirmDialog";
import { mages } from "@/data/catalog";
import { mageProducts, PRODUCTS } from "@/data/collectionData";
import { LoadDialog } from "@/features/shared/load-dialog/LoadDialog";
import { isCollectionActive, useCollectionStore } from "@/store/useCollectionStore";
import styles from "./MagePicker.module.css";
import { MageTile } from "./mage-tile/MageTile";
import { mageBadgeFor } from "./mageBadgeFor";
import { useLoadSaved } from "./useLoadSaved";
import { useMageSwitch } from "./useMageSwitch";

/**
 * Returns true when the player owns at least one copy of the mage's source
 * product, or when no collection has been configured yet (all zeros).
 */
const isMageAvailable = (
  imageCardId: string | null,
  productCopies: number[],
): boolean => {
  if (!isCollectionActive(productCopies)) return true;
  if (!imageCardId) return true;
  const product = mageProducts[imageCardId.toLowerCase()];
  if (!product) return true;
  const idx = PRODUCTS.indexOf(product);
  return idx < 0 || productCopies[idx] > 0;
};

export const MagePicker = () => {
  const { spellbook, selectMage } = useMageSwitch();
  const loadSaved = useLoadSaved();
  const productCopies = useCollectionStore((s) => s.productCopies);

  return (
    <main className={styles.picker}>
      <h1 className={styles.title}>Choose a mage</h1>
      <div className={styles.grid}>
        {mages.map((mage) => (
          <MageTile
            key={mage.id}
            mage={mage}
            current={mage.id === spellbook.mageId}
            badge={mageBadgeFor(mage)}
            available={isMageAvailable(mage.imageCardId, productCopies)}
            onSelect={selectMage}
            onOpenSaved={loadSaved.open}
          />
        ))}
      </div>
      {/* The list steps aside while the confirm asks, so only one dialog is
          open at a time. */}
      <LoadDialog
        open={loadSaved.mage !== null && loadSaved.pendingLoad === null}
        title={`Saved ${loadSaved.mage?.name ?? ""} spellbooks`}
        saved={loadSaved.saved}
        onLoad={loadSaved.requestLoad}
        onClose={loadSaved.close}
      />
      <ConfirmDialog
        open={loadSaved.pendingLoad !== null}
        title={`Replace your ${loadSaved.mage?.name ?? ""} draft?`}
        body={<p>Its unsaved changes will be lost.</p>}
        confirmLabel="Replace"
        onConfirm={loadSaved.confirmLoad}
        onCancel={loadSaved.cancelLoad}
      />
    </main>
  );
};
