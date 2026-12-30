import { emptyRound, type Opening } from "@/core/planner/opening";
import { openingsToPrint } from "./plans";

const blank: Opening = {
  mana: 10,
  channeling: 10,
  life: 32,
  rounds: [emptyRound(1)],
};
const planned: Opening = {
  ...blank,
  rounds: [{ ...emptyRound(1), channeling: 1 }],
};

describe("openings to print", () => {
  it("has none when nothing is planned", () => {
    expect(openingsToPrint({ working: null, saved: {} })).toEqual([]);
    expect(openingsToPrint({ working: blank, saved: {} })).toEqual([]);
  });

  it("does not repeat the working opening once it is saved", () => {
    expect(
      openingsToPrint({ working: planned, saved: { rush: planned } }),
    ).toEqual([{ name: "rush", opening: planned }]);
  });

  it("adds an unsaved opening after the saved ones", () => {
    expect(
      openingsToPrint({ working: planned, saved: { wait: blank } }),
    ).toEqual([
      { name: "wait", opening: blank },
      { name: null, opening: planned },
    ]);
  });
});
