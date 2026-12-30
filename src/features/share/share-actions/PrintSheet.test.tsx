import { render, screen } from "@testing-library/react";
import { writePlans } from "@/core/persistence/plans";
import { savedSpellbookKey } from "@/core/persistence/savedSpellbooks";
import { emptyCast, emptyRound, type Opening } from "@/core/planner/opening";
import { summarizeSpellbook } from "@/core/rules/validateSpellbook";
import { cardsById } from "@/data/catalog";
import {
  catalogCard,
  smallSpellbook,
  wizard,
} from "@/features/shared/testSpellbooks";
import { PrintSheet } from "./PrintSheet";

const START = 10;
const LIFE = 32;
const COST = 8;
/** A head row and one round for each of the two tables. */
const TABLE_ROWS = 4;

/** Two rounds: Fireball in the first, nothing in the second. */
const fireballFirst: Opening = {
  mana: START,
  channeling: START,
  life: LIFE,
  rounds: [
    {
      ...emptyRound(1),
      casts: [
        { cardId: catalogCard("Fireball").id, cost: COST, onMage: false },
        emptyCast(),
      ],
    },
    emptyRound(2),
  ],
};

const renderSheet = () =>
  render(
    <PrintSheet
      spellbook={smallSpellbook}
      mage={wizard}
      summary={summarizeSpellbook(smallSpellbook, wizard, cardsById)}
      name="Tourney"
      onDone={vi.fn()}
    />,
  );

beforeEach(() => localStorage.clear());

describe("PrintSheet", () => {
  it("prints the list and the card images, named after the book", async () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => undefined);

    renderSheet();

    await vi.waitFor(() => expect(print).toHaveBeenCalled());
    expect(screen.queryByText("Planned moves")).not.toBeInTheDocument();
    expect(document.title).toBe("Tourney - Wizard");
    expect(screen.getByText(/× Fireball/)).toBeInTheDocument();
    expect(screen.getByAltText("Fireball")).toBeInTheDocument();
    print.mockRestore();
  });

  it("prints the openings planned for the book", () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => undefined);
    writePlans(savedSpellbookKey(wizard.id, "Tourney"), {
      working: fireballFirst,
      saved: { rush: { ...fireballFirst, mana: 0 } },
    });

    renderSheet();

    expect(screen.getByText("Planned moves")).toBeInTheDocument();
    expect(screen.getByText("rush")).toBeInTheDocument();
    expect(screen.getByText("Not saved")).toBeInTheDocument();
    expect(screen.getAllByText(`Fireball (${COST})`)).toHaveLength(2);
    // The blank second round is left off both tables.
    expect(document.querySelectorAll("tr")).toHaveLength(TABLE_ROWS);
    print.mockRestore();
  });
});
