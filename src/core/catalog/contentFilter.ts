import type { CardStatus } from "@/core/rules/types";

/**
 * How much unprinted content the app shows:
 * - `all`: everything; what was never printed, or has no source, is badged.
 * - `printed`: hides concept and online-only content. A card whose set is
 *   unknown stays visible, badged, so the gap gets noticed and fixed.
 *
 * A third level, `verified`, also hid unknown-set cards. Nothing is unknown any
 * more, so it hid the same cards as `printed` and was merged into it; a stored
 * `verified` still reads as `printed`.
 */
export type ContentFilter = "all" | "printed";

export const CONTENT_FILTER_OPTIONS: { value: ContentFilter; label: string }[] =
  [
    { value: "all", label: "Show everything" },
    { value: "printed", label: "Hide concept and online-only content" },
  ];

/**
 * Reads a stored level. The retired `verified` reads as `printed`; anything
 * else, or nothing stored, shows everything.
 */
export const parseContentFilter = (stored: unknown): ContentFilter =>
  stored === "printed" || stored === "verified" ? "printed" : "all";

/** Whether a card or mage with this status is left out under the filter. */
export const isHiddenBy = (
  filter: ContentFilter,
  status: CardStatus,
): boolean => filter === "printed" && status === "concept";
