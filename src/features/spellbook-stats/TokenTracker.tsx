import type { Card, Spellbook } from "@/core/rules/types";
import { tokenPictures } from "@/core/stats/tokenPictures";
import { tokensNeeded } from "@/core/stats/tokens";
import { cardsById } from "@/data/catalog";
import styles from "./TokenTracker.module.css";

/** The counters every game needs, whatever the spellbook holds. */
const ALWAYS_NEEDED = ["Mana", "Damage"] as const;

interface TokenListProps {
  label: string;
  tokens: readonly string[];
  /** Shown with less weight, as there is nothing to check. */
  always?: boolean;
  /** What to say when there are none. Without it, an empty list is left out. */
  none?: string;
}

const TokenList = ({ label, tokens, always = false, none }: TokenListProps) => {
  if (tokens.length === 0 && none === undefined) {
    return null;
  }

  return (
    <div className={styles.section}>
      <span className={styles.label}>{label}</span>
      {tokens.length > 0 ? (
        <ul className={styles.list}>
          {tokens.map((token) => (
            <li key={token} className={styles.token} data-always={always}>
              {tokenPictures(token).map((src) => (
                <img key={src} className={styles.picture} src={src} alt="" />
              ))}
              {token}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.none}>{none}</p>
      )}
    </div>
  );
};

interface TokenTrackerProps {
  spellbook: Spellbook;
}

/**
 * The markers and counters the current spellbook calls for at the table: the
 * mana and damage counters every game needs, the conditions and other counters
 * its cards can cause, and the markers of the mage's own ability.
 */
export const TokenTracker = ({ spellbook }: TokenTrackerProps) => {
  const cards = Object.entries(spellbook.counts)
    .filter(([, copies]) => copies > 0)
    .map(([id]) => cardsById.get(id))
    .filter((card): card is Card => card !== undefined);
  const needed = tokensNeeded(cards, spellbook.mageId);

  return (
    <div className={styles.tracker}>
      <TokenList label="Always needed" tokens={ALWAYS_NEEDED} always={true} />
      <TokenList
        label="Conditions used"
        tokens={needed.conditions}
        none="None."
      />
      <TokenList label="Other tokens used" tokens={needed.spellTokens} />
      <TokenList label="Mage markers" tokens={needed.mageMarkers} />
    </div>
  );
};
