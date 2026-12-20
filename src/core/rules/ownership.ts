/** What the Collection says about one card, set against the spellbook being built. */
export interface Ownership {
  /** Copies the Collection holds, or null when that is not known for the card. */
  owned: number | null;
  /** Copies in the spellbook being built. */
  here: number;
  /** Copies in the other saved spellbooks that are set to deduct from the Collection. */
  elsewhere: number;
}

/**
 * Copies no spellbook has claimed yet; negative when they claim too many. Null
 * when the number owned is not known.
 */
export const copiesFree = ({
  owned,
  here,
  elsewhere,
}: Ownership): number | null =>
  owned === null ? null : owned - here - elsewhere;

/** How many copies the spellbooks claim beyond what the Collection holds, or 0. */
export const copiesOver = (ownership: Ownership): number =>
  Math.max(0, -(copiesFree(ownership) ?? 0));

/**
 * Whether the spellbook being built takes copies the Collection no longer has.
 * A card this spellbook does not use is never flagged, even when the other
 * spellbooks claim too many of it.
 */
export const exceedsOwned = (ownership: Ownership): boolean =>
  ownership.here > 0 && copiesOver(ownership) > 0;

/** The short form for a card's details line, such as "5 owned (3 used)". */
export const ownedLine = (ownership: Ownership): string => {
  const used = ownership.here + ownership.elsewhere;
  const owned =
    ownership.owned === null ? "owned unknown" : `${ownership.owned} owned`;

  return used === 0 ? owned : `${owned} (${used} used)`;
};

/** The split for the opened card, such as "Owned 5 · Here 2 · Elsewhere 1 · Free 2". */
export const ownedBreakdown = (ownership: Ownership): string => {
  const free = copiesFree(ownership);
  const parts = [
    ownership.owned === null ? "Owned unknown" : `Owned ${ownership.owned}`,
    `Here ${ownership.here}`,
    `Elsewhere ${ownership.elsewhere}`,
  ];

  if (free !== null) {
    parts.push(free < 0 ? `Over by ${-free}` : `Free ${free}`);
  }

  return parts.join(" · ");
};
