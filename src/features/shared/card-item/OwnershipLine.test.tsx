import { render, screen } from "@testing-library/react";
import { PRODUCTS } from "@/data/collectionData";
import {
  catalogCard,
  resetSpellbookStore,
  wizard,
} from "@/features/shared/testSpellbooks";
import { ownedCopies, useCollectionStore } from "@/store/useCollectionStore";
import { useSpellbookStore } from "@/store/useSpellbookStore";
import { CardDetails } from "./card-row/CardDetails";
import { CardRow } from "./card-row/CardRow";
import { CardTile } from "./card-tile/CardTile";
import type { CardEntryProps } from "./cardEntryProps";

const CORE_SETS = 2;
const HERE = 2;
const ELSEWHERE = 1;
const ONE_MORE = 1;

const copies = PRODUCTS.map((product) =>
  product === "Core Set" ? CORE_SETS : 0,
);
const noCopies = PRODUCTS.map(() => 0);

const setCollection = (
  productCopies: number[],
  deductedFlat: Record<string, number> = {},
) => useCollectionStore.setState({ productCopies, deducted: {}, deductedFlat });

const noop = () => undefined;

const entryFor = (name: string, count: number): CardEntryProps => ({
  card: catalogCard(name),
  count,
  points: 1,
  blockedReason: null,
  onAdd: noop,
  onRemove: noop,
});

const dispelId = catalogCard("Dispel").id;
const dispelOwned = ownedCopies(dispelId, copies) ?? 0;

beforeEach(() => {
  setCollection(copies);
});

afterEach(() => {
  setCollection(noCopies);
});

describe("owned line in a card row", () => {
  it("says how many copies are owned", () => {
    render(
      <ul>
        <CardRow {...entryFor("Dispel", 0)} />
      </ul>,
    );

    expect(screen.getByText(`${dispelOwned} owned`)).toBeInTheDocument();
  });

  it("adds how many are used, here and in other spellbooks", () => {
    setCollection(copies, { [dispelId]: ELSEWHERE });
    render(
      <ul>
        <CardRow {...entryFor("Dispel", HERE)} />
      </ul>,
    );

    expect(
      screen.getByText(`${dispelOwned} owned (${HERE + ELSEWHERE} used)`),
    ).toHaveAttribute("data-over", "false");
  });

  it("turns red and says how far over when this spellbook takes too many", () => {
    const used = dispelOwned + ONE_MORE;

    render(
      <ul>
        <CardRow {...entryFor("Dispel", used)} />
      </ul>,
    );

    expect(
      screen.getByText(`${dispelOwned} owned (${used} used)`),
    ).toHaveAttribute("data-over", "true");
    expect(
      screen.getByText(`Exceeds owned by ${ONE_MORE}`),
    ).toBeInTheDocument();
  });

  it("stays quiet when other spellbooks use up the copies but this one takes none", () => {
    const used = dispelOwned + ONE_MORE;

    setCollection(copies, { [dispelId]: used });
    render(
      <ul>
        <CardRow {...entryFor("Dispel", 0)} />
      </ul>,
    );

    expect(
      screen.getByText(`${dispelOwned} owned (${used} used)`),
    ).toHaveAttribute("data-over", "false");
    expect(screen.queryByText(/Exceeds owned/)).not.toBeInTheDocument();
  });

  it("says when the number owned is not known", () => {
    render(
      <ul>
        <CardRow {...entryFor("Teleportation Scrolls", HERE)} />
      </ul>,
    );

    expect(
      screen.getByText(`owned unknown (${HERE} used)`),
    ).toBeInTheDocument();
  });

  it("is not shown while no Collection is set up", () => {
    setCollection(noCopies);
    render(
      <ul>
        <CardRow {...entryFor("Dispel", HERE)} />
      </ul>,
    );

    expect(screen.queryByText(/owned/)).not.toBeInTheDocument();
  });
});

describe("owned line on a grid tile", () => {
  it("sits under the card", () => {
    render(
      <ul>
        <CardTile {...entryFor("Dispel", HERE)} />
      </ul>,
    );

    expect(
      screen.getByText(`${dispelOwned} owned (${HERE} used)`),
    ).toBeInTheDocument();
  });
});

describe("owned split in the opened card", () => {
  beforeEach(() => {
    resetSpellbookStore();
    useSpellbookStore.setState({
      spellbook: { mageId: wizard.id, counts: { [dispelId]: HERE } },
    });
  });

  it("shows what is owned, used here and elsewhere, and free", () => {
    setCollection(copies, { [dispelId]: ELSEWHERE });
    render(<CardDetails card={catalogCard("Dispel")} />);

    expect(screen.getByText("Collection").nextElementSibling).toHaveTextContent(
      `Owned ${dispelOwned} · Here ${HERE} · Elsewhere ${ELSEWHERE} · Free ${dispelOwned - HERE - ELSEWHERE}`,
    );
  });

  it("has no Collection line while no Collection is set up", () => {
    setCollection(noCopies);
    render(<CardDetails card={catalogCard("Dispel")} />);

    expect(screen.queryByText("Collection")).not.toBeInTheDocument();
  });
});

describe("owned line for the open spellbook", () => {
  const openKey = "wizard::Tourney";
  const otherKey = "wizard::Other";

  beforeEach(() => {
    resetSpellbookStore();
    useSpellbookStore
      .getState()
      .loadSpellbook(
        { mageId: wizard.id, counts: { [dispelId]: HERE } },
        "Tourney",
      );
  });

  it("counts it again when it is switched on to deduct", () => {
    useCollectionStore.setState({
      productCopies: copies,
      deducted: { [openKey]: { [dispelId]: HERE } },
      deductedFlat: { [dispelId]: HERE },
    });
    render(
      <ul>
        <CardRow {...entryFor("Dispel", HERE)} />
      </ul>,
    );

    // This spellbook (HERE) plus its own saved copy that deducts (HERE).
    expect(
      screen.getByText(`${dispelOwned} owned (${HERE + HERE} used)`),
    ).toBeInTheDocument();
  });

  it("adds the other spellbooks that are switched on", () => {
    useCollectionStore.setState({
      productCopies: copies,
      deducted: {
        [openKey]: { [dispelId]: HERE },
        [otherKey]: { [dispelId]: ELSEWHERE },
      },
      deductedFlat: { [dispelId]: HERE + ELSEWHERE },
    });
    render(
      <ul>
        <CardRow {...entryFor("Dispel", HERE)} />
      </ul>,
    );

    // This spellbook, its own saved copy, and the other spellbook.
    const used = HERE + HERE + ELSEWHERE;

    expect(
      screen.getByText(`${dispelOwned} owned (${used} used)`),
    ).toBeInTheDocument();
  });
});
