import { isIdleRound, type Opening } from "@/core/planner/opening";
import { readStoredJson, writeStored } from "./storage";

export const PLANS_KEY = "mw-spellbook-builder:plans";

export interface Plans {
  /** The opening being worked on; null before any change. */
  working: Opening | null;
  /** Saved openings by name. */
  saved: Record<string, Opening>;
}

/** An opening to put on paper; the one not saved yet has no name. */
export interface PrintedOpening {
  name: string | null;
  opening: Opening;
}

/**
 * The openings a printout shows: every saved one, then the one being worked on
 * when it plans something and is not one of the saved ones.
 */
export const openingsToPrint = ({
  working,
  saved,
}: Plans): PrintedOpening[] => {
  const named: PrintedOpening[] = Object.entries(saved).map(
    ([name, opening]) => ({ name, opening }),
  );

  if (!working || working.rounds.every(isIdleRound)) {
    return named;
  }

  const text = JSON.stringify(working);
  const isSaved = named.some((one) => JSON.stringify(one.opening) === text);

  return isSaved ? named : [...named, { name: null, opening: working }];
};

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
