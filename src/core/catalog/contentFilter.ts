import type { CardStatus } from "@/core/rules/types";

/**
 * How much unprinted content the app shows:
 * - `all`: everything; what was never printed, or has no source, is badged.
 * - `printed`: hides concept and online-only content.
 * - `verified`: shows only what a source places in a printed product, so it
 *   also hides anything whose set is unknown.
 */
export type ContentFilter = "all" | "printed" | "verified";

export const CONTENT_FILTER_OPTIONS: { value: ContentFilter; label: string }[] =
  [
    { value: "all", label: "Show everything" },
    { value: "printed", label: "Hide concept and online-only content" },
    { value: "verified", label: "Show only what a printed product contains" },
  ];

/** Whether a card or mage with this status is left out under the filter. */
export const isHiddenBy = (
  filter: ContentFilter,
  status: CardStatus,
): boolean => {
  if (filter === "all") {
    return false;
  }

  if (status === "concept") {
    return true;
  }

  return filter === "verified" && status === "unknown";
};
