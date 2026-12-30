import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { summarizeSpellbook } from "@/core/rules/validateSpellbook";
import { cardsById } from "@/data/catalog";
import {
  resetSpellbookStore,
  smallSpellbook,
  wizard,
} from "@/features/shared/testSpellbooks";
import { SpellbookPanel } from "./SpellbookPanel";

beforeEach(resetSpellbookStore);

describe("card images in the desktop column", () => {
  it("opens the spellbook's cards as images", async () => {
    render(
      <SpellbookPanel
        spellbook={smallSpellbook}
        mage={wizard}
        summary={summarizeSpellbook(smallSpellbook, wizard, cardsById)}
        onAdd={vi.fn()}
        onRemove={vi.fn()}
        variant="column"
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Card images" }));

    const dialog = screen.getByRole("dialog", { name: "Card images" });
    expect(
      within(dialog).getByRole("button", { name: "View Fireball details" }),
    ).toBeInTheDocument();
  });
});
