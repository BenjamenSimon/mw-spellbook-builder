import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { REFERENCE_PATH, referenceState } from "@/core/routing/referencePath";
import { CollectionSettings } from "@/features/collection/CollectionSettings";
import { SpellbooksDialogs } from "@/features/spellbooks/SpellbooksDialogs";
import { useSpellbooksDialog } from "@/features/spellbooks/useSpellbooksDialog";
import styles from "./AppHeader.module.css";
import { BookIcon } from "./BookIcon";
import { SpellbooksIcon } from "./SpellbooksIcon";

const BRAND = "Mage Wars";
const PRODUCT = "Spellbook Builder";
const REFERENCE_LABEL = "Quick reference";

export const APP_NAME = `${BRAND} ${PRODUCT}`;

interface AppHeaderProps {
  showReference?: boolean;
}

/** Backpack / collection icon. */
const CollectionIcon = () => (
  <svg
    aria-hidden={true}
    width="1em"
    height="1em"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M4 7h16v13H4z" />
    <path d="M8 7V5a4 4 0 0 1 8 0v2" />
    <line x1="12" y1="12" x2="12" y2="16" />
    <line x1="10" y1="14" x2="14" y2="14" />
  </svg>
);

/**
 * The app name, which goes home to the mage picker; the Quick reference button;
 * the Collection settings button for configuring owned products; and the
 * Spellbooks button, to load or delete any mage's spellbooks.
 */
export const AppHeader = ({ showReference = true }: AppHeaderProps) => {
  const location = useLocation();
  const [collectionOpen, setCollectionOpen] = useState(false);
  const spellbooks = useSpellbooksDialog();

  return (
    <>
      <header className={styles.header}>
        <Link className={styles.name} to="/">
          <img className={styles.logo} src="/favicon.svg" alt="" />
          <span>
            <span className={styles.brand}>{BRAND}</span>{" "}
            <span className={styles.product}>{PRODUCT}</span>
          </span>
        </Link>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.reference}
            aria-label="My Collection"
            title="My Collection"
            onClick={() => setCollectionOpen(true)}
          >
            <CollectionIcon />
            <span className={styles.referenceLabel}>Collection</span>
          </button>
          <button
            type="button"
            className={styles.reference}
            aria-label="Spellbooks"
            title="Spellbooks"
            onClick={spellbooks.open}
          >
            <SpellbooksIcon />
            <span className={styles.referenceLabel}>Spellbooks</span>
          </button>
          {showReference ? (
            <Link
              className={styles.reference}
              to={REFERENCE_PATH}
              state={referenceState(location)}
            >
              <BookIcon />
              <span className={styles.referenceLabel}>{REFERENCE_LABEL}</span>
            </Link>
          ) : null}
        </div>
      </header>
      <CollectionSettings
        open={collectionOpen}
        onClose={() => setCollectionOpen(false)}
      />
      <SpellbooksDialogs spellbooks={spellbooks} />
    </>
  );
};
