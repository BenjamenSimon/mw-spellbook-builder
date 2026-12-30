import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import {
  savedSpellbooks,
  saveSpellbook,
} from "@/core/persistence/savedSpellbooks";
import type { Spellbook } from "@/core/rules/types";
import { PRODUCTS } from "@/data/collectionData";
import { officialSpellbook } from "@/data/officialSpellbooks";
import { AppHeader } from "@/features/app-header/AppHeader";
import {
  FIREBALL,
  resetSpellbookStore,
  smallSpellbook,
} from "@/features/shared/testSpellbooks";
import { useCollectionStore } from "@/store/useCollectionStore";
import { useSpellbookStore } from "@/store/useSpellbookStore";

const TOURNEY = "Tourney";
const TOURNEY_KEY = `wizard::${TOURNEY}`;
const HEX = "Hex";
const CORE_SETS = 2;
const ONE_COPY = 1;

const warlockBook: Spellbook = { mageId: "warlock", counts: {} };
const copies = PRODUCTS.map((product) =>
  product === "Core Set" ? CORE_SETS : 0,
);
const noCopies = PRODUCTS.map(() => 0);

const setCollection = (productCopies: number[]) => {
  useCollectionStore.setState({
    productCopies,
    deducted: {},
    deductedFlat: {},
  });
};

const LocationProbe = () => {
  const location = useLocation();

  return <output aria-label="Location">{location.pathname}</output>;
};

const renderHeader = () => {
  render(
    <MemoryRouter initialEntries={["/"]}>
      <AppHeader />
      <LocationProbe />
    </MemoryRouter>,
  );
};

const openSpellbooks = async () => {
  await userEvent.click(screen.getByRole("button", { name: "Spellbooks" }));

  return screen.getByRole("dialog", { name: "Spellbooks" });
};

beforeEach(() => {
  resetSpellbookStore();
  setCollection(noCopies);
});

afterEach(() => {
  setCollection(noCopies);
});

describe("Spellbooks dialog listing", () => {
  it("lists each mage's official and saved spellbooks", async () => {
    saveSpellbook(TOURNEY, smallSpellbook);
    saveSpellbook(HEX, warlockBook);
    renderHeader();

    const dialog = await openSpellbooks();
    const wizard = within(dialog).getByRole("region", { name: "Wizard" });
    const warlock = within(dialog).getByRole("region", { name: "Warlock" });

    expect(officialSpellbook("wizard")).not.toBeNull();
    expect(
      within(wizard).getByRole("button", { name: /Official spellbook/ }),
    ).toBeInTheDocument();
    expect(
      within(wizard).getByRole("button", { name: /^Tourney/ }),
    ).toBeInTheDocument();
    expect(
      within(warlock).getByRole("button", { name: /^Hex/ }),
    ).toBeInTheDocument();
  });

  it("gives an official spellbook no delete button", async () => {
    saveSpellbook(TOURNEY, smallSpellbook);
    renderHeader();

    const dialog = await openSpellbooks();

    expect(
      within(dialog).getByRole("button", { name: "Delete Tourney" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByRole("button", {
        name: "Delete Official spellbook",
      }),
    ).not.toBeInTheDocument();
  });
});

describe("Spellbooks dialog loading", () => {
  it("loads a spellbook of any mage and opens its Spellbook tab", async () => {
    saveSpellbook(HEX, warlockBook);
    renderHeader();

    const dialog = await openSpellbooks();

    await userEvent.click(within(dialog).getByRole("button", { name: /^Hex/ }));

    expect(useSpellbookStore.getState().spellbook).toEqual(warlockBook);
    expect(screen.getByRole("status", { name: "Location" })).toHaveTextContent(
      "/warlock",
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("asks before replacing unsaved work in that mage's draft, and keeps the list on cancel", async () => {
    const draft = { mageId: "wizard", counts: { [FIREBALL]: ONE_COPY } };

    saveSpellbook(TOURNEY, smallSpellbook);
    useSpellbookStore.getState().loadSpellbook(draft);
    renderHeader();

    const dialog = await openSpellbooks();

    await userEvent.click(
      within(dialog).getByRole("button", { name: /^Tourney/ }),
    );

    const confirm = screen.getByRole("dialog", {
      name: "Replace your Wizard draft?",
    });

    await userEvent.click(
      within(confirm).getByRole("button", { name: "Cancel" }),
    );

    expect(useSpellbookStore.getState().spellbook).toEqual(draft);

    await userEvent.click(screen.getByRole("button", { name: /^Tourney/ }));
    await userEvent.click(screen.getByRole("button", { name: "Replace" }));

    expect(useSpellbookStore.getState().spellbook).toEqual(smallSpellbook);
  });
});

describe("Spellbooks dialog deductions", () => {
  it("turns a spellbook's deduction on and off with a switch", async () => {
    saveSpellbook(TOURNEY, smallSpellbook);
    setCollection(copies);
    renderHeader();

    const dialog = await openSpellbooks();
    const toggle = within(dialog).getByRole("switch", {
      name: "Deduct Tourney from your collection",
    });

    await userEvent.click(toggle);

    expect(toggle).toBeChecked();
    expect(useCollectionStore.getState().deducted[TOURNEY_KEY]).toBeDefined();

    await userEvent.click(toggle);

    expect(toggle).not.toBeChecked();
    expect(useCollectionStore.getState().deducted[TOURNEY_KEY]).toBeUndefined();
  });

  it("has no switches while no Collection is set up", async () => {
    saveSpellbook(TOURNEY, smallSpellbook);
    renderHeader();

    const dialog = await openSpellbooks();

    expect(within(dialog).queryByRole("switch")).not.toBeInTheDocument();
  });

  it("deletes a saved spellbook behind a confirm, and stops deducting it", async () => {
    saveSpellbook(TOURNEY, smallSpellbook);
    setCollection(copies);
    useCollectionStore
      .getState()
      .toggleDeduct(TOURNEY_KEY, smallSpellbook.counts);
    renderHeader();

    const dialog = await openSpellbooks();

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Delete Tourney" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(savedSpellbooks("wizard")).toEqual([]);
    expect(useCollectionStore.getState().deducted[TOURNEY_KEY]).toBeUndefined();
    expect(useCollectionStore.getState().deductedFlat).toEqual({});
    expect(
      screen.queryByRole("button", { name: /^Tourney/ }),
    ).not.toBeInTheDocument();
  });
});
