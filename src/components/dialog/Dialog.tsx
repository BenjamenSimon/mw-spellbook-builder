import { type ReactNode, useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { useEscapeKey } from "../useEscapeKey";
import { CloseIcon } from "./CloseIcon";
import styles from "./Dialog.module.css";
import { trapTab } from "./trapTab";

interface DialogProps {
  open: boolean;
  title: string;
  /** Called on Escape and on a tap outside the panel. */
  onClose: () => void;
  /**
   * An X in the top right corner that closes the dialog, and takes the focus
   * first unless there is a text field.
   */
  closeButton?: boolean;
  /** Extra class on the panel, such as one that sets --dialog-width. */
  className?: string;
  children: ReactNode;
}

/**
 * Focuses the first text field, its text selected so typing replaces it, or
 * else the first button. A field goes first so the player can type at once, and
 * the phone keyboard opens.
 */
const focusFirst = (panel: HTMLElement) => {
  const field = panel.querySelector<HTMLInputElement>("input");

  if (field) {
    field.focus();
    field.select();

    return;
  }

  panel.querySelector<HTMLElement>("button")?.focus();
};

/** A dialog opened later is later in the page, and sits above the others. */
const isTopDialog = (panel: HTMLElement): boolean =>
  [...document.querySelectorAll('[role="dialog"]')].at(-1) === panel;

/**
 * A modal panel over a dimmed page that keeps the focus inside, and gives it
 * back to whatever had it when the dialog closes. Renders nothing while closed.
 */
export const Dialog = ({
  open,
  title,
  onClose,
  closeButton = false,
  className,
  children,
}: DialogProps) => {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEscapeKey(open, onClose);

  useEffect(() => {
    if (!open) {
      return;
    }

    // Read before the panel takes the focus, to hand the focus back on close.
    const opener = document.activeElement;

    if (panelRef.current) {
      focusFirst(panelRef.current);
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const panel = panelRef.current;

      if (event.key === "Tab" && panel && isTopDialog(panel)) {
        trapTab(event, panel);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);

      if (opener instanceof HTMLElement) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [open]);

  if (!open) {
    return null;
  }

  const panelClasses = [styles.panel, className].filter(Boolean).join(" ");

  // On the body, so a sticky or positioned parent cannot trap the scrim under
  // the sticky header.
  return createPortal(
    <div className={styles.scrim}>
      <button
        type="button"
        className={styles.backdrop}
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
      />
      <div
        ref={panelRef}
        className={panelClasses}
        role="dialog"
        aria-modal={true}
        aria-labelledby={titleId}
      >
        <div className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {closeButton ? (
            <button
              type="button"
              className={styles.close}
              aria-label="Close"
              onClick={onClose}
            >
              <CloseIcon />
            </button>
          ) : null}
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
};
