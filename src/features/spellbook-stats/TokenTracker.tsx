import type { Spellbook } from "@/core/rules/types";
import { cardsById } from "@/data/catalog";
import styles from "./TokenTracker.module.css";

/**
 * Condition tokens that need physical markers at the table. Names must match
 * the glossary and card text exactly (case-insensitive).
 * Source: glossary.json — all 10 condition types are enumerated there.
 */
const CONDITION_TOKENS = [
  "Burn",
  "Corrode",
  "Daze",
  "Poison",
  "Rot",
  "Sleep",
  "Slow",
  "Stuck",
  "Stun",
  "Tainted",
] as const;

/**
 * Tests whether a card's oracle text mentions a condition as a whole word.
 * Uses a word-boundary regex so "Burnproof" does not match "Burn".
 */
const textMentions = (text: string, token: string): boolean =>
  new RegExp(`\\b${token}\\b`, "i").test(text);

interface TokenTrackerProps {
  spellbook: Spellbook;
}

/**
 * Which condition tokens the current spellbook requires at the table. Scans
 * the oracle text of every card in the spellbook and shows only conditions
 * that actually appear. Mana and Damage markers are always required.
 */
export const TokenTracker = ({ spellbook }: TokenTrackerProps) => {
  const combinedText = Object.entries(spellbook.counts)
    .filter(([, n]) => n > 0)
    .map(([id]) => cardsById.get(id))
    .filter(Boolean)
    .map((card) => [card!.effect, card!.abilityBar, card!.attackBar].join(" "))
    .join(" ");

  const neededConditions = CONDITION_TOKENS.filter((token) =>
    textMentions(combinedText, token),
  );

  return (
    <div className={styles.tracker}>
      <div className={styles.section}>
        <span className={styles.label}>Always needed</span>
        <ul className={styles.list}>
          {(["Mana", "Damage"] as const).map((t) => (
            <li key={t} className={styles.token} data-always={true}>
              {t}
            </li>
          ))}
        </ul>
      </div>
      <div className={styles.section}>
        <span className={styles.label}>Conditions used</span>
        {neededConditions.length > 0 ? (
          <ul className={styles.list}>
            {neededConditions.map((t) => (
              <li key={t} className={styles.token}>
                {t}
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.none}>None.</p>
        )}
      </div>
    </div>
  );
};
