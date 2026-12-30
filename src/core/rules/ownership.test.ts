import type { Ownership } from "./ownership";
import {
  copiesElsewhere,
  copiesFree,
  copiesOver,
  exceedsOwned,
  ownedBreakdown,
  ownedLine,
} from "./ownership";

const spare: Ownership = { owned: 5, here: 2, elsewhere: 1 };
const unused: Ownership = { owned: 5, here: 0, elsewhere: 0 };
const over: Ownership = { owned: 2, here: 3, elsewhere: 0 };
const crowdedOut: Ownership = { owned: 2, here: 0, elsewhere: 3 };
const unknown: Ownership = { owned: null, here: 2, elsewhere: 0 };

const SPARE_FREE = 2;
const OVER_BY = 1;

describe("ownedLine", () => {
  it("says how many copies are owned and used", () => {
    expect(ownedLine(spare)).toBe("5 owned (3 used)");
  });

  it("leaves out the used count when none is used", () => {
    expect(ownedLine(unused)).toBe("5 owned");
  });

  it("says when the number owned is not known", () => {
    expect(ownedLine(unknown)).toBe("owned unknown (2 used)");
  });
});

describe("exceedsOwned", () => {
  it("is false while copies are left", () => {
    expect(exceedsOwned(spare)).toBe(false);
  });

  it("is true when this spellbook takes more than is left", () => {
    expect(exceedsOwned(over)).toBe(true);
    expect(copiesOver(over)).toBe(OVER_BY);
  });

  it("is false for a card this spellbook does not use, even when other spellbooks claim too many", () => {
    expect(exceedsOwned(crowdedOut)).toBe(false);
    expect(copiesOver(crowdedOut)).toBe(OVER_BY);
  });

  it("is false when the number owned is not known", () => {
    expect(exceedsOwned(unknown)).toBe(false);
  });
});

describe("copiesFree", () => {
  it("is what is left after this spellbook and the others", () => {
    expect(copiesFree(spare)).toBe(SPARE_FREE);
  });

  it("is null when the number owned is not known", () => {
    expect(copiesFree(unknown)).toBeNull();
  });
});

describe("ownedBreakdown", () => {
  it("splits the copies between this spellbook, the others and what is free", () => {
    expect(ownedBreakdown(spare)).toBe(
      "Owned 5 · Here 2 · Elsewhere 1 · Free 2",
    );
  });

  it("says how far over when the spellbooks claim too many", () => {
    expect(ownedBreakdown(over)).toBe(
      "Owned 2 · Here 3 · Elsewhere 0 · Over by 1",
    );
  });

  it("leaves out what is free when the number owned is not known", () => {
    expect(ownedBreakdown(unknown)).toBe(
      "Owned unknown · Here 2 · Elsewhere 0",
    );
  });
});

const DEDUCTED = 3;
const OPEN_COPIES = 2;

describe("copiesElsewhere", () => {
  it("counts the open spellbook again when it counts twice", () => {
    expect(copiesElsewhere(DEDUCTED, OPEN_COPIES, false)).toBe(DEDUCTED);
  });

  it("leaves the open spellbook's own deduction out when it counts once", () => {
    expect(copiesElsewhere(DEDUCTED, OPEN_COPIES, true)).toBe(
      DEDUCTED - OPEN_COPIES,
    );
  });

  it("never goes below zero", () => {
    expect(copiesElsewhere(OPEN_COPIES, DEDUCTED, true)).toBe(0);
  });
});
