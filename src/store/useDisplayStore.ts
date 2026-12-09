import { create } from "zustand";
import {
  CONTENT_FILTER_OPTIONS,
  type ContentFilter,
} from "@/core/catalog/contentFilter";
import { readStoredJson, writeStored } from "@/core/persistence/storage";

const STORAGE_KEY = "mw-spellbook-builder:content-filter";

const readContentFilter = (): ContentFilter => {
  const stored = readStoredJson(STORAGE_KEY);
  const option = CONTENT_FILTER_OPTIONS.find(({ value }) => value === stored);

  return option?.value ?? "all";
};

interface DisplayState {
  /** How much concept, online-only and unknown-set content the app shows. */
  contentFilter: ContentFilter;
  setContentFilter: (filter: ContentFilter) => void;
}

export const useDisplayStore = create<DisplayState>((set) => ({
  contentFilter: readContentFilter(),
  setContentFilter: (contentFilter) => {
    writeStored(STORAGE_KEY, JSON.stringify(contentFilter));
    set({ contentFilter });
  },
}));
