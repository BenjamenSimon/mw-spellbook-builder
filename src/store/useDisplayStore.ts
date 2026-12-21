import { create } from "zustand";
import {
  type ContentFilter,
  parseContentFilter,
} from "@/core/catalog/contentFilter";
import { readStoredJson, writeStored } from "@/core/persistence/storage";

const STORAGE_KEY = "mw-spellbook-builder:content-filter";

const readContentFilter = (): ContentFilter =>
  parseContentFilter(readStoredJson(STORAGE_KEY));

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
