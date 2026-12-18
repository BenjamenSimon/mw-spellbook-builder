import { defaultExpansions } from "./defaultExpansions";

const AVAILABLE = [
  "Core Set",
  "Forcemaster vs Warlord",
  "Promo",
  "Planned only (concept)",
  "Unknown set",
];

describe("defaultExpansions", () => {
  it("picks the owned sets on offer, plus the Unknown set", () => {
    expect(defaultExpansions(AVAILABLE, ["Core Set", "Promo"])).toEqual([
      "Core Set",
      "Promo",
      "Unknown set",
    ]);
  });

  it("ignores an owned product that none of the mage's cards come in", () => {
    expect(defaultExpansions(AVAILABLE, ["Core Set", "Academy Monk"])).toEqual([
      "Core Set",
      "Unknown set",
    ]);
  });

  it("leaves out the Unknown set when no card is unknown", () => {
    expect(defaultExpansions(["Core Set", "Promo"], ["Core Set"])).toEqual([
      "Core Set",
    ]);
  });

  it("picks nothing when none of the sets on offer is owned", () => {
    expect(defaultExpansions(AVAILABLE, [])).toEqual([]);
    expect(defaultExpansions(AVAILABLE, ["Academy Monk"])).toEqual([]);
  });
});
