import { act, renderHook } from "@testing-library/react";
import {
  OFFICIAL_SPELLBOOK_NAME,
  savedSpellbookKey,
  saveSpellbook,
} from "@/core/persistence/savedSpellbooks";
import {
  FIREBALL,
  resetSpellbookStore,
  smallSpellbook,
} from "@/features/shared/testSpellbooks";
import { useDeleteSavedSpellbook } from "@/features/spellbook-actions/load-action/useDeleteSavedSpellbook";
import { currentDeductions, useCollectionStore } from "./useCollectionStore";
import { useSpellbookStore } from "./useSpellbookStore";

const NAME = "Tourney";
const KEY = savedSpellbookKey("wizard", NAME);
const FEWER = { [FIREBALL]: 1 };

const switchOn = () => {
  useCollectionStore.getState().toggleDeduct(KEY, smallSpellbook.counts);
};

beforeEach(() => {
  resetSpellbookStore();
  useCollectionStore.setState({ deducted: {}, deductedFlat: {} });
});

describe("a switched-on spellbook", () => {
  it("deducts what it holds after being saved over", () => {
    switchOn();
    useSpellbookStore.setState({
      spellbook: { mageId: "wizard", counts: FEWER },
      name: NAME,
    });

    useSpellbookStore.getState().save(NAME);

    expect(useCollectionStore.getState().deductedFlat).toEqual(FEWER);
  });

  it("stops deducting when deleted from the Load list", () => {
    saveSpellbook(NAME, smallSpellbook);
    switchOn();
    useSpellbookStore.setState({ spellbook: smallSpellbook, name: NAME });
    const { result } = renderHook(() => useDeleteSavedSpellbook(vi.fn()));

    act(() => result.current.requestDelete(NAME));
    act(() => result.current.confirmDelete());

    expect(useCollectionStore.getState().deducted).toEqual({});
  });

  it("is brought up to date with the saved spellbooks on start", () => {
    saveSpellbook(NAME, smallSpellbook);
    const official = savedSpellbookKey("wizard", OFFICIAL_SPELLBOOK_NAME);
    const gone = savedSpellbookKey("wizard", "Gone");

    expect(
      currentDeductions({ [KEY]: FEWER, [official]: FEWER, [gone]: FEWER }),
    ).toEqual({ [KEY]: smallSpellbook.counts, [official]: FEWER });
  });
});
