import data from "./plannerStats.json";

export interface MageStart {
  life: number;
  startMana: number;
}

const mageStarts: Readonly<Record<string, MageStart>> = data.mages;
const reveals: Readonly<Record<string, number>> = data.reveals;

/** A mage's life and mana at the start of a game. */
export const mageStartFor = (mageId: string): MageStart | undefined =>
  mageStarts[mageId];

/** What revealing an enchantment costs on top of casting it. */
export const revealCostFor = (cardId: string): number | undefined =>
  reveals[cardId];
