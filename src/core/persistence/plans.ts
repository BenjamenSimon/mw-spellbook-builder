import type { Opening } from "@/core/planner/opening";
import { readStoredJson, writeStored } from "./storage";

export const PLANS_KEY = "mw-spellbook-builder:plans";

export interface Plans {
  /** The opening being worked on; null before any change. */
  working: Opening | null;
  /** Saved openings by name. */
  saved: Record<string, Opening>;
}

/** Plans by spellbook key, "mageId::name"; a draft's name is empty. */
type PlanMap = Record<string, Plans>;

const readMap = (): PlanMap => {
  const stored = readStoredJson(PLANS_KEY);

  return stored && typeof stored === "object" ? (stored as PlanMap) : {};
};

const writeMap = (map: PlanMap): void => {
  writeStored(PLANS_KEY, JSON.stringify(map));
};

export const readPlans = (key: string): Plans =>
  readMap()[key] ?? { working: null, saved: {} };

export const writePlans = (key: string, plans: Plans): void => {
  writeMap({ ...readMap(), [key]: plans });
};

/**
 * A spellbook saved under another name takes its openings with it. A draft's
 * openings move; a saved spellbook keeps its own too.
 */
export const carryPlans = (from: string, to: string): void => {
  const map = readMap();
  const plans = map[from];

  if (!plans || from === to) {
    return;
  }

  map[to] = plans;

  if (from.endsWith("::")) {
    delete map[from];
  }

  writeMap(map);
};

export const removePlans = (key: string): void => {
  const map = readMap();

  if (map[key]) {
    delete map[key];
    writeMap(map);
  }
};
