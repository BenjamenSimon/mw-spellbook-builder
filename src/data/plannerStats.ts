import data from "./plannerStats.json";

const reveals: Readonly<Record<string, number>> = data.reveals;

/** What revealing an enchantment costs on top of casting it. */
export const revealCostFor = (cardId: string): number | undefined =>
  reveals[cardId];
