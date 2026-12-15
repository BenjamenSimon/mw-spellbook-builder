import type { Card } from "@/core/rules/types";

/** A marker or counter a card can call for, and the card text that says so. */
interface TokenRule {
  /** What it is called at the table. */
  name: string;
  pattern: RegExp;
}

/**
 * The condition markers a card can put on a creature or object: the Codex's
 * "Condition Marker" entries, less Pet and Blood Reaper, which a mage's own
 * ability places (see MAGE_MARKERS). Poison is not here because in the Codex it
 * is a damage type, and Slow because it is a trait; neither has a marker.
 *
 * The patterns follow how the cards write each word. Conditions are
 * capitalised, so "Burnproof" is not a Burn, and a "zombie creature" is not a
 * Zombie marker.
 */
const CONDITION_MARKERS: readonly TokenRule[] = [
  { name: "Bleed", pattern: /\bBleed\b/ },
  { name: "Burn", pattern: /\bBurns?\b/ },
  { name: "Corrode", pattern: /\bCorrod(?:e|ed)\b/ },
  { name: "Cripple", pattern: /\bCrippl(?:e|ed)\b/ },
  { name: "Daze", pattern: /\bDazed?\b/ },
  { name: "Disable", pattern: /\bDisabled?\b/ },
  { name: "Grapple", pattern: /\bGrapple[ds]?\b/ },
  { name: "Growth", pattern: /\bGrowth markers?\b/ },
  { name: "Ichthellid Larva", pattern: /\bIchthellid Larva\b/ },
  { name: "Rot", pattern: /\bRot\b/ },
  { name: "Slam", pattern: /\bSlam\b/ },
  { name: "Sleep", pattern: /\bSleep\b/ },
  { name: "Stagger", pattern: /\bStagger(?:ed)?\b/ },
  { name: "Stuck", pattern: /\bStuck\b/ },
  { name: "Stun", pattern: /\bStun(?:ned)?\b/ },
  { name: "Suffocate", pattern: /\bSuffocate\b/ },
  { name: "Tainted", pattern: /\bTainted\b/ },
  { name: "Taunt", pattern: /\bTaunt\b/ },
  { name: "Weak", pattern: /\bWeak\b/ },
  { name: "Zombie", pattern: /\bZombie (?:condition )?markers?\b/ },
];

/** The counters that spells and traits ask for, besides conditions. */
const SPELL_TOKENS: readonly TokenRule[] = [
  { name: "Dissipate", pattern: /\bDissipate\b/ },
  { name: "Rage", pattern: /\bRage (?:tokens?|\+)/ },
  { name: "Hate", pattern: /\bHate tokens?\b/ },
  { name: "Compass", pattern: /random direction/ },
];

/**
 * The markers each mage's own ability uses, by mage id. They come from the
 * glossary entries for those abilities (the Codex, v3.1). A mage that is not
 * listed has none.
 */
export const MAGE_MARKERS: Readonly<Record<string, readonly string[]>> = {
  warlock: ["Blood Reaper"],
  beastmaster: ["Pet"],
  "johktari-beastmaster": ["Wounded Prey"],
  priest: ["Holy Avenger"],
  necromancer: ["Eternal Servant"],
  druid: ["Treebond", "Vine"],
  paladin: ["Challenge", "Divine Aura"],
  siren: ["Fermata", "Siren’s Call"],
  "anvil-throne-warlord": ["Rune"],
  warlord: ["Veteran"],
};

/** Everything a card says that could call for a marker. */
const textOf = (card: Card): string =>
  [card.effect, card.abilityBar, card.attackBar, card.traits.join(" ")].join(
    " ",
  );

const namesIn = (rules: readonly TokenRule[], text: string): string[] =>
  rules.filter((rule) => rule.pattern.test(text)).map((rule) => rule.name);

export interface TokensNeeded {
  /** Condition markers that some card in the spellbook can cause. */
  conditions: string[];
  /** Other counters that cards in the spellbook ask for. */
  spellTokens: string[];
  /** Markers the mage's own ability uses. */
  mageMarkers: string[];
}

/** The markers and counters, besides mana and damage, a spellbook calls for. */
export const tokensNeeded = (
  cards: readonly Card[],
  mageId: string | null,
): TokensNeeded => {
  const text = cards.map(textOf).join(" ");
  const markers = mageId === null ? undefined : MAGE_MARKERS[mageId];

  return {
    conditions: namesIn(CONDITION_MARKERS, text),
    spellTokens: namesIn(SPELL_TOKENS, text),
    mageMarkers: [...(markers ?? [])],
  };
};
