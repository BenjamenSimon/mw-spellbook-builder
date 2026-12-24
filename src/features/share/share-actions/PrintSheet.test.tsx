import { render, screen } from "@testing-library/react";
import { summarizeSpellbook } from "@/core/rules/validateSpellbook";
import { cardsById } from "@/data/catalog";
import { smallSpellbook, wizard } from "@/features/shared/testSpellbooks";
import { PrintSheet } from "./PrintSheet";

describe("PrintSheet", () => {
  it("prints the list and the card images, named after the book", async () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => undefined);

    render(
      <PrintSheet
        spellbook={smallSpellbook}
        mage={wizard}
        summary={summarizeSpellbook(smallSpellbook, wizard, cardsById)}
        name="Tourney"
        onDone={vi.fn()}
      />,
    );

    await vi.waitFor(() => expect(print).toHaveBeenCalled());
    expect(document.title).toBe("Tourney - Wizard");
    expect(screen.getByText(/× Fireball/)).toBeInTheDocument();
    expect(screen.getByAltText("Fireball")).toBeInTheDocument();
    print.mockRestore();
  });
});
