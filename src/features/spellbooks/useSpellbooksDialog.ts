import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { hasUnsavedDraft } from "@/core/persistence/drafts";
import {
  deleteSavedSpellbook,
  type SavedSpellbook,
  savedSpellbooks,
} from "@/core/persistence/savedSpellbooks";
import { builderPath } from "@/core/routing/builderPath";
import type { Mage, Spellbook } from "@/core/rules/types";
import { mages } from "@/data/catalog";
import { officialSpellbook } from "@/data/officialSpellbooks";
import { savedSpellbookKey } from "@/features/shared/load-dialog/saved-spellbook-row/SavedSpellbookRow";
import { useCollectionStore } from "@/store/useCollectionStore";
import { useSpellbookStore } from "@/store/useSpellbookStore";

/** A mage's official spellbook, when it has one, and its saved spellbooks. */
export interface MageSpellbooks {
  mage: Mage;
  official: Spellbook | null;
  saved: SavedSpellbook[];
}

/**
 * A spellbook to load and the name it carries once loaded; null for an official
 * spellbook.
 */
export interface LoadChoice {
  mage: Mage;
  spellbook: Spellbook;
  name: string | null;
}

/** A saved spellbook to delete. */
export interface DeleteChoice {
  mage: Mage;
  name: string;
}

/** Every mage that has an official spellbook or a saved one. */
const readSpellbooks = (): MageSpellbooks[] =>
  mages
    .map((mage) => ({
      mage,
      official: officialSpellbook(mage.id),
      saved: savedSpellbooks(mage.id),
    }))
    .filter(({ official, saved }) => official !== null || saved.length > 0);

/**
 * Takes a deleted spellbook off the Collection's deductions, so its cards are
 * not counted for good once there is no switch left to turn it off.
 */
const stopDeducting = (mage: Mage, name: string) => {
  const key = savedSpellbookKey({
    name,
    spellbook: { mageId: mage.id, counts: {} },
  });
  const { deducted, toggleDeduct } = useCollectionStore.getState();
  const counts = deducted[key];

  if (counts) {
    toggleDeduct(key, counts);
  }
};

/**
 * Loading a spellbook from the list, with a confirm first when it would replace
 * unsaved work in that mage's draft. A loaded spellbook opens on the Spellbook
 * tab. `onLoaded` runs after the spellbook has replaced the current one.
 */
const useLoadChoice = (onLoaded: () => void) => {
  const navigate = useNavigate();
  const loadSpellbook = useSpellbookStore((state) => state.loadSpellbook);
  const [pendingLoad, setPendingLoad] = useState<LoadChoice | null>(null);

  const load = (choice: LoadChoice) => {
    loadSpellbook(choice.spellbook, choice.name);
    setPendingLoad(null);
    onLoaded();
    navigate(builderPath(choice.mage.name, "spellbook"));
  };

  const requestLoad = (choice: LoadChoice) => {
    if (hasUnsavedDraft(choice.mage.id)) {
      setPendingLoad(choice);

      return;
    }

    load(choice);
  };

  const confirmLoad = () => {
    if (pendingLoad !== null) {
      load(pendingLoad);
    }
  };

  const cancelLoad = () => {
    setPendingLoad(null);
  };

  return { pendingLoad, requestLoad, confirmLoad, cancelLoad };
};

/**
 * Deleting a saved spellbook from the list behind its confirm. `onDeleted` runs
 * after each delete.
 */
const useDeleteChoice = (onDeleted: () => void) => {
  const spellbook = useSpellbookStore((state) => state.spellbook);
  const currentName = useSpellbookStore((state) => state.name);
  const loadSpellbook = useSpellbookStore((state) => state.loadSpellbook);
  const [pendingDelete, setPendingDelete] = useState<DeleteChoice | null>(null);

  const confirmDelete = () => {
    if (pendingDelete === null) {
      return;
    }

    const { mage, name } = pendingDelete;

    deleteSavedSpellbook(mage.id, name);
    stopDeducting(mage, name);

    // The spellbook stays, as a draft that no longer comes from a saved one.
    if (spellbook.mageId === mage.id && currentName === name) {
      loadSpellbook(spellbook, null);
    }

    setPendingDelete(null);
    onDeleted();
  };

  const cancelDelete = () => {
    setPendingDelete(null);
  };

  return {
    pendingDelete,
    requestDelete: setPendingDelete,
    confirmDelete,
    cancelDelete,
  };
};

/**
 * The Spellbooks dialog: every mage's official and saved spellbooks, to load
 * one or delete a saved one.
 */
export const useSpellbooksDialog = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [books, setBooks] = useState<MageSpellbooks[]>([]);

  const loading = useLoadChoice(() => setIsOpen(false));
  const deleting = useDeleteChoice(() => setBooks(readSpellbooks()));

  const open = () => {
    setBooks(readSpellbooks());
    setIsOpen(true);
  };

  const close = () => {
    setIsOpen(false);
    loading.cancelLoad();
    deleting.cancelDelete();
  };

  return { isOpen, books, open, close, ...loading, ...deleting };
};

export type SpellbooksController = ReturnType<typeof useSpellbooksDialog>;
