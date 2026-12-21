import type { CardStatus } from "@/core/rules/types";
import {
  type ContentFilter,
  isHiddenBy,
  parseContentFilter,
} from "./contentFilter";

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

  it("leaves unknown-set content visible so the gap gets noticed", () => {
    expect(isHiddenBy("printed", "unknown")).toBe(false);
  });

  it("never hides a printed card or a promo", () => {
    for (const filter of ["all", "printed"] as const) {
      expect(isHiddenBy(filter, "printed")).toBe(false);
      expect(isHiddenBy(filter, "promo")).toBe(false);
    }
  });
});

describe("parseContentFilter", () => {
  it("reads the two levels as stored", () => {
    expect(parseContentFilter("all")).toBe("all");
    expect(parseContentFilter("printed")).toBe("printed");
  });

  it("reads the retired verified level as printed, which hides the same cards", () => {
    expect(parseContentFilter("verified")).toBe("printed");
  });

  it("falls back to showing everything for anything else", () => {
    expect(parseContentFilter(null)).toBe("all");
    expect(parseContentFilter("nonsense")).toBe("all");
  });
});
