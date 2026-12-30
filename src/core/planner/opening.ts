import type { Card } from "@/core/rules/types";

export interface Cast {
  /** The card cast, or null for nothing or something outside the spellbook. */
  cardId: string | null;
  /** All the mana the player pays for it this round. */
  cost: number;
  /** Cast on a mage, where a Magebind card costs more. */
  onMage: boolean;
}

export interface Round {
  /** The round's number, from 1. */
  id: number;
  casts: [Cast, Cast];
  /** What the round's effects add or take away. */
  channeling: number;
  life: number;
  mana: number;
}

export interface Opening {
  mana: number;
  channeling: number;
  life: number;
  rounds: Round[];
}

export interface RoundResult {
  round: Round;
  /** Mana in hand after channeling, before the casts. */
  available: number;
  /** Mana, channeling and life at the end of the round. */
  mana: number;
  channeling: number;
  life: number;
}

const PLAIN_COST = /^\d+$/;
const SPLIT_COST = /^(\d+)\+(\d+)$/;
const MAGEBIND = /^Magebind \+(\d+)$/;

/** Cards whose text can give the player's mage +1 channeling. */
const CHANNELING_CARDS = new Set([
  "Harmonize",
  "Mana Crystal",
  "Mana Flower",
  "Moonglow Amulet",
]);

/**
 * Harmonize raises whatever it is on, so its +1 is the mage's only when cast on
 * the mage. It cannot go on a Mana Crystal or Mana Flower (Supplement, p. 35).
 */
const ON_MAGE_CARD = "Harmonize";

/** Whether a cast of the card starts on the mage. */
export const startsOnMage = (card: Card | undefined): boolean =>
  card?.name === ON_MAGE_CARD;

export const emptyCast = (): Cast => ({
  cardId: null,
  cost: 0,
  onMage: false,
});

export const emptyRound = (id: number): Round => ({
  id,
  casts: [emptyCast(), emptyCast()],
  channeling: 0,
  life: 0,
  mana: 0,
});

/** Whether the round casts nothing and changes nothing. */
export const isIdleRound = ({
  casts,
  channeling,
  life,
  mana,
}: Round): boolean =>
  casts.every((cast) => cast.cardId === null && cast.cost === 0) &&
  [channeling, life, mana].every((change) => change === 0);

/**
 * Plays the rounds through: each channels mana, pays for its casts, then
 * applies its effects, which the next round starts from.
 */
export const runOpening = (opening: Opening): RoundResult[] => {
  let last = opening as Pick<Opening, "mana" | "channeling" | "life">;

  return opening.rounds.map((round) => {
    const available = last.mana + last.channeling;
    const spent = round.casts.reduce((total, cast) => total + cast.cost, 0);
    const result = {
      round,
      available,
      mana: available - spent + round.mana,
      channeling: last.channeling + round.channeling,
      life: last.life + round.life,
    };
    last = result;

    return result;
  });
};

/**
 * What a card costs from its printed cost, plus the reveal cost of an
 * enchantment. Null when the player has to work it out, as for X.
 */
export const printedCost = (
  card: Card,
  reveal: number | undefined,
): number | null => {
  const split = SPLIT_COST.exec(card.manaCost);

  if (split) {
    return Number(split[1]) + Number(split[2]);
  }

  return PLAIN_COST.test(card.manaCost)
    ? Number(card.manaCost) + (reveal ?? 0)
    : null;
};

/** What Magebind adds when the card is on a mage; 0 without the trait. */
export const mageBind = (card: Card): number => {
  const bind = card.traits.find((trait) => MAGEBIND.test(trait));

  return Number(bind?.match(MAGEBIND)?.[1] ?? 0);
};

export const channelingGain = (
  card: Card | undefined,
  onMage: boolean,
): number => {
  if (!(card && CHANNELING_CARDS.has(card.name))) {
    return 0;
  }

  return card.name === ON_MAGE_CARD && !onMage ? 0 : 1;
};
