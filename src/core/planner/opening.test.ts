import { cardsById } from "@/data/catalog";
import { revealCostFor } from "@/data/plannerStats";
import {
  channelingGain,
  emptyRound,
  mageBind,
  type Opening,
  printedCost,
  runOpening,
} from "./opening";

const MANA = 10;
const CHANNELING = 9;
const LIFE = 32;
const FIRST_COST = 5;
const SECOND_COST = 4;
const HARMONIZE_COST = 4;
const HARMONIZE_BIND = 2;

const opening: Opening = {
  mana: MANA,
  channeling: CHANNELING,
  life: LIFE,
  rounds: [
    {
      ...emptyRound(1),
      casts: [
        { cardId: null, cost: FIRST_COST, onMage: false },
        { cardId: null, cost: SECOND_COST, onMage: false },
      ],
      channeling: 1,
    },
    emptyRound(2),
  ],
};

describe("an opening", () => {
  it("channels, pays for the casts and carries effects forward", () => {
    const [first, second] = runOpening(opening);
    const left = MANA + CHANNELING - FIRST_COST - SECOND_COST;

    expect(first?.available).toBe(MANA + CHANNELING);
    expect(first?.mana).toBe(left);
    expect(second?.available).toBe(left + CHANNELING + 1);
  });

  it("prices an enchantment with its reveal cost", () => {
    const harmonize = [...cardsById.values()].find(
      (card) => card.name === "Harmonize",
    );

    if (!harmonize) {
      throw new Error("The catalog has no Harmonize");
    }

    const cost = printedCost(harmonize, revealCostFor(harmonize.id));
    expect(cost).toBe(HARMONIZE_COST);
    expect(mageBind(harmonize)).toBe(HARMONIZE_BIND);
    expect(channelingGain(harmonize, true)).toBe(1);
    expect(channelingGain(harmonize, false)).toBe(0);
  });
});
