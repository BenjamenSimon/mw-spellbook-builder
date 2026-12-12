import { ConfirmDialog } from "@/components/confirm-dialog/ConfirmDialog";
import { isHiddenBy } from "@/core/catalog/contentFilter";
import { mages } from "@/data/catalog";
import { PRODUCTS } from "@/data/collectionData";
import { mageProvenanceFor } from "@/data/provenance";
import { LoadDialog } from "@/features/shared/load-dialog/LoadDialog";
import {
  isCollectionActive,
  useCollectionStore,
} from "@/store/useCollectionStore";
import { useDisplayStore } from "@/store/useDisplayStore";
import styles from "./MagePicker.module.css";
import { MageTile } from "./mage-tile/MageTile";
import { mageBadgeFor } from "./mageBadgeFor";
import { useLoadSaved } from "./useLoadSaved";
import { useMageSwitch } from "./useMageSwitch";

/**
 * Returns true when the player owns at least one copy of any product the mage
 * comes in, when no source places it in a product, or when no collection has
 * been configured yet (all zeros).
 */
const isMageAvailable = (
  imageCardId: string | null,
  productCopies: number[],
): boolean => {
  if (!isCollectionActive(productCopies)) {
    return true;
  }
  const sets = mageProvenanceFor(imageCardId)?.sets ?? [];
  if (sets.length === 0) {
    return true;
  }
  return sets.some((set) => {
    const idx = PRODUCTS.indexOf(set);
    return idx < 0 || productCopies[idx] > 0;
  });
};

export const MagePicker = () => {
  const { spellbook, selectMage } = useMageSwitch();
  const loadSaved = useLoadSaved();
  const productCopies = useCollectionStore((s) => s.productCopies);
  const contentFilter = useDisplayStore((s) => s.contentFilter);
  const shownMages = mages.filter(
    (mage) =>
      !isHiddenBy(
        contentFilter,
        mageProvenanceFor(mage.imageCardId)?.status ?? "printed",
      ),
  );

  return (
    <main className={styles.picker}>
      <h1 className={styles.title}>Choose a mage</h1>
      <div className={styles.grid}>
        {shownMages.map((mage) => (
          <MageTile
            key={mage.id}
            mage={mage}
            current={mage.id === spellbook.mageId}
            badge={mageBadgeFor(mage)}
            available={isMageAvailable(mage.imageCardId, productCopies)}
            status={mageProvenanceFor(mage.imageCardId)?.status}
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
