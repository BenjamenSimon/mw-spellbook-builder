import type { Mage } from "@/core/rules/types";
import { mageStatsFor } from "@/data/mageStats";
import { cardCode, cardImagePath } from "./cardImage";

const imageFor = (cardId: string | null): string | null => {
  if (cardId === null) {
    return null;
  }

  return cardImagePath(cardCode(cardId));
};

/** Public path of the mage card image, or null when the mage has no card. */
export const mageImage = (mage: Mage): string | null =>
  imageFor(mage.imageCardId);

/**
 * Public path of the mage stats card image, or null when the mage has no stats
 * card.
 */
export const mageStatsImage = (mage: Mage): string | null =>
  imageFor(mage.statsCardId);

/** The Channeling every stats card image in the module prints. */
const STATS_IMAGE_CHANNELING = 10;

/**
 * A note for a stats card image that prints a Channeling or Life other than the
 * one the app uses, or null when they agree.
 */
export const mageStatsNote = (mage: Mage): string | null => {
  const { life, cardLife } = mageStatsFor(mage.id) ?? {};
  const printed: string[] = [];
  const used: number[] = [];

  if (mage.channeling !== STATS_IMAGE_CHANNELING) {
    printed.push(`Channeling ${STATS_IMAGE_CHANNELING}`);
    used.push(mage.channeling);
  }

  if (cardLife !== undefined && life !== undefined) {
    printed.push(`Life ${cardLife}`);
    used.push(life);
  }

  return printed.length === 0
    ? null
    : `The card image prints ${printed.join(" and ")}; the rulebooks and card list give ${used.join(" and ")}, which the app uses.`;
};
