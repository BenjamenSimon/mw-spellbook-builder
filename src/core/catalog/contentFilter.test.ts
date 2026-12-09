import type { CardStatus } from "@/core/rules/types";
import { type ContentFilter, isHiddenBy } from "./contentFilter";

const STATUSES: CardStatus[] = ["printed", "promo", "concept", "unknown"];

const hiddenStatuses = (filter: ContentFilter): CardStatus[] =>
  STATUSES.filter((status) => isHiddenBy(filter, status));

describe("isHiddenBy", () => {
  it("hides nothing when everything is shown", () => {
    expect(hiddenStatuses("all")).toEqual([]);
  });

  it("hides concept content, and only that, when hiding the unprinted", () => {
    expect(hiddenStatuses("printed")).toEqual(["concept"]);
  });

  it("also hides unknown-set content when showing only printed products", () => {
    expect(hiddenStatuses("verified")).toEqual(["concept", "unknown"]);
  });

  it("never hides a printed card or a promo", () => {
    for (const filter of ["all", "printed", "verified"] as const) {
      expect(isHiddenBy(filter, "printed")).toBe(false);
      expect(isHiddenBy(filter, "promo")).toBe(false);
    }
  });
});
