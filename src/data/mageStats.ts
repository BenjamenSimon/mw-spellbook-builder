import data from "./mageStats.json";

/**
 * What the rulebooks and card list say about a mage (#5). Rulebooks come first,
 * then the Card Stats sheet of the card list, which agrees with every rulebook
 * figure it has. The module's stats card images are not a source: they all
 * print Channeling 10. Training comes from the module's "<Name> Stats" cards,
 * and every Arena mage has 120 spellbook points.
 */
export interface MageStats {
  life: number;
  printing: string;
  /** What states the mage's Life and Channeling. */
  source: string;
  /** The Life the stats card image prints, where that differs. */
  cardLife?: number;
}

const stats: Readonly<Record<string, MageStats>> = data;

export const mageStatsFor = (mageId: string): MageStats | undefined =>
  stats[mageId];
