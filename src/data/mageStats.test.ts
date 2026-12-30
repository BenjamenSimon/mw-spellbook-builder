import { mages } from "@/data/catalog";
import { mageStatsFor } from "./mageStats";

const SIREN_LIFE = 30;
const SIREN_CARD_LIFE = 32;

describe("mage stats", () => {
  it("records a Life, printing and source for every mage", () => {
    for (const mage of mages) {
      const stats = mageStatsFor(mage.id);

      expect(stats?.life, mage.name).toBeGreaterThan(0);
      expect(stats?.printing, mage.name).toBeTruthy();
      expect(stats?.source, mage.name).toBeTruthy();
    }
  });

  it("takes the Siren's Life from her rulebook, not the card image", () => {
    expect(mageStatsFor("siren")).toMatchObject({
      life: SIREN_LIFE,
      cardLife: SIREN_CARD_LIFE,
    });
  });
});
