import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mageStartFor } from "@/data/plannerStats";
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
const START = mageStartFor("wizard")?.startMana ?? 0;
const ON_CRYSTAL = 4;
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
    expect(screen.getByText(/Ends with/)).toHaveTextContent(
      `Ends with ${left - ON_CRYSTAL} mana, ${wizard.channeling + 1} channeling`,
    );
    await userEvent.click(screen.getByLabelText("On a mage (+2)"));
    expect(screen.getByText(/Ends with/)).toHaveTextContent(
      `Ends with ${left - ON_MAGE} mana`,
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
