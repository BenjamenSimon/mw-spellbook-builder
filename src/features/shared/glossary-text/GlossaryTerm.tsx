import { useCallback, useEffect, useId, useRef } from "react";
import { Popover } from "@/components/popover/Popover";
import type { GlossaryEntry } from "@/core/glossary/types";
import { Definition } from "./Definition";
import styles from "./GlossaryText.module.css";
import { useOpenTermStore } from "./useOpenTermStore";

interface GlossaryTermProps {
  /** The words as the card prints them, such as "Aegis 2". */
  text: string;
  entry: GlossaryEntry;
}

/** Back arrow icon for the in-popup navigation button. */
const BackArrow = () => (
  <svg
    aria-hidden={true}
    width="12"
    height="12"
    viewBox="0 0 12 12"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M8 1L3 6l5 5" />
  </svg>
);

/**
 * A tappable glossary term. Tapping it shows its definition in a popover.
 * Tapping a term inside the definition navigates into that term (stacked
 * history with a back button).
 *
 * Accessibility: the term button's aria-describedby points to a visually-
 * hidden span containing the plain-text definition. The popover's Definition
 * is independently interactive (tappable terms), but its fragmented DOM text
 * would otherwise corrupt the accessible description string.
 */
export const GlossaryTerm = ({ text, entry }: GlossaryTermProps) => {
  const id = useId();
  const descId = `${id}-desc`;
  const openId = useOpenTermStore((state) => state.openId);
  const termStack = useOpenTermStore((state) => state.termStack);
  const open = useOpenTermStore((state) => state.open);
  const navigate = useOpenTermStore((state) => state.navigate);
  const back = useOpenTermStore((state) => state.back);
  const close = useOpenTermStore((state) => state.close);
  const termRef = useRef<HTMLButtonElement>(null);

  const isOpen = openId === id;
  const closeThis = useCallback(() => close(id), [close, id]);

  // A term that goes away (e.g. its card row closes) takes its popover with it.
  useEffect(() => closeThis, [closeThis]);

  const handleClick = () => {
    if (openId === null) {
      // No popup open — start a new one anchored to this button.
      open(id, entry);
    } else if (isOpen) {
      // This term owns the popup — toggle it off.
      closeThis();
    } else {
      // Another term owns the popup (we are inside a definition) — navigate.
      navigate(entry);
    }
  };

  // The popup always shows the top of the navigation stack.
  const currentEntry = termStack[termStack.length - 1] ?? entry;
  const hasHistory = isOpen && termStack.length > 1;

  return (
    <>
      <button
        ref={termRef}
        type="button"
        className={styles.term}
        aria-expanded={isOpen}
        aria-controls={isOpen ? id : undefined}
        // Point at the hidden plain-text span rather than the popover so the
        // accessible description is a clean string (not fragmented by the
        // <button> elements that GlossaryText renders inside the definition).
        aria-describedby={isOpen ? descId : undefined}
        onClick={handleClick}
      >
        {text}
      </button>
      {/* Visually hidden, provides a clean accessible description for the button. */}
      {isOpen ? (
        <span id={descId} className={styles.srOnly}>
          {currentEntry.definition}
        </span>
      ) : null}
      <Popover
        id={id}
        isOpen={isOpen}
        anchorRef={termRef}
        role="dialog"
        label={currentEntry.term}
        onClose={closeThis}
      >
        {hasHistory ? (
          <button
            type="button"
            className={styles.backButton}
            onClick={back}
            aria-label="Back"
          >
            <BackArrow /> Back
          </button>
        ) : null}
        <strong className={styles.popoverTerm}>{currentEntry.term}</strong>
        <Definition text={currentEntry.definition} />
      </Popover>
    </>
  );
};
