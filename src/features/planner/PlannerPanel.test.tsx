import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  catalogCard,
  resetSpellbookStore,
  wizard,
} from "@/features/shared/testSpellbooks";
import { PlannerPanel } from "./PlannerPanel";

const spellbook = {
  mageId: "wizard",
  counts: { [catalogCard("Harmonize").id]: 1 },
};
const START = 10;
const OFF_MAGE = 4;
const ON_MAGE = 6;

beforeEach(() => {
  localStorage.clear();
  resetSpellbookStore();
});

describe("the move planner", () => {
  it("prices a cast, raises channeling and keeps a saved opening", async () => {
    const { unmount } = render(
      <PlannerPanel spellbook={spellbook} mage={wizard} />,
    );
    const left = START + wizard.channeling;

    await userEvent.selectOptions(screen.getByLabelText("Cast 1"), "Harmonize");
    // Harmonize starts on your mage, the only place its +1 is yours.
    expect(screen.getByText(/Ends with/)).toHaveTextContent(
      `Ends with ${left - ON_MAGE} mana, ${wizard.channeling + 1} channeling`,
    );
    await userEvent.click(screen.getByLabelText("On a mage (+2)"));
    expect(screen.getByText(/Ends with/)).toHaveTextContent(
      `Ends with ${left - OFF_MAGE} mana, ${wizard.channeling} channeling`,
    );

    await userEvent.type(screen.getByLabelText("Opening name"), "Crystal");
    await userEvent.click(screen.getByRole("button", { name: "Save opening" }));
    unmount();
    render(<PlannerPanel spellbook={spellbook} mage={wizard} />);

    expect(
      screen.getByRole("button", { name: "Load Crystal" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Cast 1")).toHaveDisplayValue("Harmonize");
  });
});
