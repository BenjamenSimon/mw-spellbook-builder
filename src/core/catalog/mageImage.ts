import type { Mage } from "@/core/rules/types";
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
 * A note for the stats card image of a mage whose Channeling is not the 10 the
 * image prints, or null when they agree.
 */
export const mageStatsNote = (mage: Mage): string | null =>
  mage.channeling === STATS_IMAGE_CHANNELING
    ? null
    : `The card image prints Channeling ${STATS_IMAGE_CHANNELING}; the rulebooks and card list give ${mage.channeling}, which the app uses.`;
