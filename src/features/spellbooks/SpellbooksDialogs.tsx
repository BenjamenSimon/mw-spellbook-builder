import { ConfirmDialog } from "@/components/confirm-dialog/ConfirmDialog";
import { Dialog } from "@/components/dialog/Dialog";
import { OFFICIAL_SPELLBOOK_NAME as OFFICIAL_ROW_NAME } from "@/core/persistence/savedSpellbooks";
import { SavedSpellbookRow } from "@/features/shared/load-dialog/saved-spellbook-row/SavedSpellbookRow";
import {
  isCollectionActive,
  useCollectionStore,
} from "@/store/useCollectionStore";
import { ImportSpellbook } from "./ImportSpellbook";
import styles from "./SpellbooksDialogs.module.css";
import type {
  DeleteChoice,
  LoadChoice,
  MageSpellbooks,
  SpellbooksController,
} from "./useSpellbooksDialog";

const TITLE = "Spellbooks";

interface MageSectionProps {
  group: MageSpellbooks;
  onLoad: (choice: LoadChoice) => void;
  onDelete: (choice: DeleteChoice) => void;
}

/** One mage's spellbooks: its official one first, then the saved ones. */
const MageSection = ({ group, onLoad, onDelete }: MageSectionProps) => {
  const { mage, official, saved } = group;

  return (
    <section className={styles.section} aria-label={mage.name}>
      <h3 className={styles.heading}>{mage.name}</h3>
      <ul className={styles.list}>
        {official ? (
          <SavedSpellbookRow
            savedSpellbook={{ name: OFFICIAL_ROW_NAME, spellbook: official }}
            onLoad={() => onLoad({ mage, spellbook: official, name: null })}
          />
        ) : null}
        {saved.map((savedSpellbook) => (
          <SavedSpellbookRow
            key={savedSpellbook.name}
            savedSpellbook={savedSpellbook}
            onLoad={() =>
              onLoad({
                mage,
                spellbook: savedSpellbook.spellbook,
                name: savedSpellbook.name,
              })
            }
            onDelete={(name) => onDelete({ mage, name })}
          />
        ))}
      </ul>
    </section>
  );
};

/**
 * The dialogs behind the header's Spellbooks button: the list of every mage's
 * spellbooks, and the questions before replacing a draft or deleting a saved
 * spellbook.
 */
export const SpellbooksDialogs = ({
  spellbooks,
}: {
  spellbooks: SpellbooksController;
}) => {
  const productCopies = useCollectionStore((state) => state.productCopies);
  const isConfirming =
    spellbooks.pendingLoad !== null || spellbooks.pendingDelete !== null;

  return (
    <>
      {/* The list steps aside while a confirm asks, so only one dialog is open
          at a time. */}
      <Dialog
        open={spellbooks.isOpen && !isConfirming}
        title={TITLE}
        onClose={spellbooks.close}
        closeButton={true}
      >
        {isCollectionActive(productCopies) ? (
          <p className={styles.hint}>
            Switch a spellbook on to take its cards off the copies you own.
          </p>
        ) : null}
        <ImportSpellbook onImported={spellbooks.refresh} />
        {spellbooks.books.length === 0 ? (
          <p className={styles.empty}>No spellbooks yet.</p>
        ) : null}
        {spellbooks.books.map((group) => (
          <MageSection
            key={group.mage.id}
            group={group}
            onLoad={spellbooks.requestLoad}
            onDelete={spellbooks.requestDelete}
          />
        ))}
      </Dialog>
      <ConfirmDialog
        open={spellbooks.pendingLoad !== null}
        title={`Replace your ${spellbooks.pendingLoad?.mage.name ?? ""} draft?`}
        body={<p>Its unsaved changes will be lost.</p>}
        confirmLabel="Replace"
        onConfirm={spellbooks.confirmLoad}
        onCancel={spellbooks.cancelLoad}
      />
      <ConfirmDialog
        open={spellbooks.pendingDelete !== null}
        title={`Delete "${spellbooks.pendingDelete?.name ?? ""}"?`}
        body={<p>This saved spellbook will be removed permanently.</p>}
        confirmLabel="Delete"
        onConfirm={spellbooks.confirmDelete}
        onCancel={spellbooks.cancelDelete}
      />
    </>
  );
};
