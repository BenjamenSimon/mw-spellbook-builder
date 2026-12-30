import { useState } from "react";
import { hasCards } from "@/core/rules/spellbookChanges";
import { ActionButton } from "@/features/shared/action-button/ActionButton";
import { useSpellbookStore } from "@/store/useSpellbookStore";
import { SwapIcon } from "../Icons";
import { MageDialogs } from "./MageDialogs";

/** The Other mage button: takes the spellbook's cards to another mage. */
export const MageAction = () => {
  const spellbook = useSpellbookStore((state) => state.spellbook);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <ActionButton
        icon={<SwapIcon />}
        label="Other mage"
        disabled={!hasCards(spellbook)}
        onClick={() => setIsOpen(true)}
      />
      {isOpen ? <MageDialogs onClose={() => setIsOpen(false)} /> : null}
    </>
  );
};
