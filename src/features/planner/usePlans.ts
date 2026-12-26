import { useState } from "react";
import { type Plans, readPlans, writePlans } from "@/core/persistence/plans";
import { emptyRound, type Opening } from "@/core/planner/opening";
import type { Mage } from "@/core/rules/types";
import { mageStatsFor } from "@/data/mageStats";

/** Every Arena mage starts with this much mana (rulebook, setup). */
const ARENA_START_MANA = 10;

const startOpening = (mage: Mage): Opening => ({
  mana: ARENA_START_MANA,
  channeling: mage.channeling,
  life: mageStatsFor(mage.id)?.life ?? 0,
  rounds: [emptyRound(1)],
});

/** The opening being worked on and the saved ones, kept in the browser. */
export const usePlans = (storageKey: string, mage: Mage) => {
  const [plans, setPlans] = useState(() => readPlans(storageKey));
  const opening = plans.working ?? startOpening(mage);
  const saved = Object.values(plans.saved).map((one) => JSON.stringify(one));

  const store = (next: Plans) => {
    setPlans(next);
    writePlans(storageKey, next);
  };

  return {
    opening,
    names: Object.keys(plans.saved),
    isUnsaved:
      plans.working !== null && !saved.includes(JSON.stringify(plans.working)),
    setOpening: (working: Opening) => store({ ...plans, working }),
    saveAs: (name: string) =>
      store({ working: opening, saved: { ...plans.saved, [name]: opening } }),
    load: (name: string) =>
      store({ ...plans, working: plans.saved[name] ?? opening }),
    remove: (name: string) => {
      const kept = Object.entries(plans.saved).filter(([one]) => one !== name);
      store({ ...plans, saved: Object.fromEntries(kept) });
    },
    restart: () => store({ ...plans, working: null }),
  };
};

export type Planner = ReturnType<typeof usePlans>;
