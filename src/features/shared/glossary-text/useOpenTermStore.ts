import { create } from "zustand";
import type { GlossaryEntry } from "@/core/glossary/types";

interface OpenTermStore {
  /** The id of the GlossaryTerm whose button is the popover anchor. */
  openId: string | null;
  /**
   * Navigation stack of entries — the last item is the currently visible
   * definition. Length > 1 means the user has navigated into a term found
   * inside a definition.
   */
  termStack: GlossaryEntry[];

  /** Opens a fresh popup anchored to the GlossaryTerm with this id. */
  open: (id: string, entry: GlossaryEntry) => void;
  /** Navigates to a nested term within the current open popup. */
  navigate: (entry: GlossaryEntry) => void;
  /** Goes back one step in the navigation stack, closing if at root. */
  back: () => void;
  /** Closes the popup if this id is the owner. */
  close: (id: string) => void;
}

/**
 * Shared by every glossary term on the page. At most one popup is visible at a
 * time; clicking a term inside a definition pushes onto the navigation stack
 * rather than replacing the popup.
 */
export const useOpenTermStore = create<OpenTermStore>()((set, get) => ({
  openId: null,
  termStack: [],

  open: (id, entry) => set({ openId: id, termStack: [entry] }),

  navigate: (entry) => {
    const { termStack } = get();
    // Avoid duplicate navigation to the same term.
    const top = termStack[termStack.length - 1];
    if (top?.term === entry.term) {
      return;
    }
    set({ termStack: [...termStack, entry] });
  },

  back: () => {
    const { termStack } = get();
    if (termStack.length <= 1) {
      set({ openId: null, termStack: [] });
    } else {
      set({ termStack: termStack.slice(0, -1) });
    }
  },

  close: (id) => {
    if (get().openId === id) {
      set({ openId: null, termStack: [] });
    }
  },
}));
