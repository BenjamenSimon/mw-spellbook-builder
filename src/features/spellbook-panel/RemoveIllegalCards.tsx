import { useState } from "react";
import { Button } from "@/components/button/Button";
import { ConfirmDialog } from "@/components/confirm-dialog/ConfirmDialog";
import type { Mage, Spellbook } from "@/core/rules/types";
import type { SpellbookIssue } from "@/core/rules/validateSpellbook";
import { plural } from "@/core/text/plural";
import { useSpellbookStore } from "@/store/useSpellbookStore";
import styles from "./SpellbookPanel.module.css";

interface RemoveIllegalCardsProps {
  spellbook: Spellbook;
  mage: Mage;
  issues: SpellbookIssue[];
}

/**
 * Takes every card the mage cannot use out of the spellbook, after a confirm.
 * Shown only when there is such a card.
 */
export const RemoveIllegalCards = ({
  spellbook,
  mage,
  issues,
}: RemoveIllegalCardsProps) => {
  const name = useSpellbookStore((state) => state.name);
  const loadSpellbook = useSpellbookStore((state) => state.loadSpellbook);
  const [isConfirming, setIsConfirming] = useState(false);
  const barred = new Set(
    issues.flatMap((issue) =>
      issue.kind === "illegalCard" ? [issue.cardId] : [],
    ),
  );

  if (barred.size === 0) {
    return null;
  }

  const cards = plural(barred.size, "card", "cards");

  const remove = () => {
    const kept = Object.entries(spellbook.counts).filter(
      ([id]) => !barred.has(id),
    );

    loadSpellbook({ ...spellbook, counts: Object.fromEntries(kept) }, name);
    setIsConfirming(false);
  };

  return (
    <>
      <Button
        size="small"
        className={styles.removeBarred}
        onClick={() => setIsConfirming(true)}
      >
        {`Remove ${cards} the ${mage.name} cannot use`}
      </Button>
      <ConfirmDialog
        open={isConfirming}
        title={`Remove ${cards}?`}
        body={<p>{`${cards} the ${mage.name} cannot use will go.`}</p>}
        confirmLabel="Remove"
        onConfirm={remove}
        onCancel={() => setIsConfirming(false)}
      />
    </>
  );
};
