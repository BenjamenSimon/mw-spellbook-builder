import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ConfirmDialog } from "@/components/confirm-dialog/ConfirmDialog";
import { Dialog } from "@/components/dialog/Dialog";
import { isHiddenBy } from "@/core/catalog/contentFilter";
import { hasUnsavedDraft } from "@/core/persistence/drafts";
import { builderPath } from "@/core/routing/builderPath";
import type { Mage, Spellbook } from "@/core/rules/types";
import { summarizeSpellbook } from "@/core/rules/validateSpellbook";
import { plural } from "@/core/text/plural";
import { cardsById, mages } from "@/data/catalog";
import { mageProvenanceFor } from "@/data/provenance";
import { useDisplayStore } from "@/store/useDisplayStore";
import { useSpellbookStore } from "@/store/useSpellbookStore";
import styles from "./MageDialogs.module.css";

/** What the cards cost this mage, and how many of them it cannot use. */
const factsFor = (spellbook: Spellbook, mage: Mage): string => {
  const { points, budget, issues } = summarizeSpellbook(
    { mageId: mage.id, counts: spellbook.counts },
    mage,
    cardsById,
  );
  const barred = issues.filter((issue) => issue.kind === "illegalCard").length;
  const cost = `${points}/${budget} pts`;

  return barred > 0
    ? `${cost} · ${plural(barred, "card", "cards")} not allowed`
    : cost;
};

interface MageListProps {
  spellbook: Spellbook;
  onChoose: (mage: Mage) => void;
}

/** Every other mage the player has not hidden. */
const MageList = ({ spellbook, onChoose }: MageListProps) => {
  const contentFilter = useDisplayStore((state) => state.contentFilter);
  const others = mages.filter((mage) => {
    const status = mageProvenanceFor(mage.imageCardId)?.status ?? "printed";

    return mage.id !== spellbook.mageId && !isHiddenBy(contentFilter, status);
  });

  return (
    <ul className={styles.list}>
      {others.map((mage) => (
        <li key={mage.id}>
          <button
            type="button"
            className={styles.choice}
            onClick={() => onChoose(mage)}
          >
            <span>{mage.name}</span>
            <span className={styles.facts}>{factsFor(spellbook, mage)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
};

/**
 * Choosing the mage, then opening the same cards as that mage's draft, asking
 * first when that draft has unsaved work. The draft they came from stays.
 */
export const MageDialogs = ({ onClose }: { onClose: () => void }) => {
  const spellbook = useSpellbookStore((state) => state.spellbook);
  const loadSpellbook = useSpellbookStore((state) => state.loadSpellbook);
  const navigate = useNavigate();
  const [pending, setPending] = useState<Mage | null>(null);

  const move = (mage: Mage) => {
    loadSpellbook({ mageId: mage.id, counts: spellbook.counts }, null);
    onClose();
    navigate(builderPath(mage.name, "spellbook"));
  };

  const choose = (mage: Mage) => {
    if (hasUnsavedDraft(mage.id)) {
      setPending(mage);

      return;
    }

    move(mage);
  };

  return (
    <>
      <Dialog
        open={pending === null}
        title="Copy to another mage"
        className={styles.dialog}
        onClose={onClose}
        closeButton={true}
      >
        <MageList spellbook={spellbook} onChoose={choose} />
      </Dialog>
      <ConfirmDialog
        open={pending !== null}
        title={`Replace your ${pending?.name ?? ""} draft?`}
        body={<p>Its unsaved changes will be lost.</p>}
        confirmLabel="Replace"
        onConfirm={() => pending && move(pending)}
        onCancel={() => setPending(null)}
      />
    </>
  );
};
