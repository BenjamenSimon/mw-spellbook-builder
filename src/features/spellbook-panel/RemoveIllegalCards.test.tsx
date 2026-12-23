import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { summarizeSpellbook } from "@/core/rules/validateSpellbook";
import { cardsById, magesById } from "@/data/catalog";
import {
  catalogCard,
  FIREBALL,
  resetSpellbookStore,
} from "@/features/shared/testSpellbooks";
import { useSpellbookStore } from "@/store/useSpellbookStore";
import { RemoveIllegalCards } from "./RemoveIllegalCards";

const spellbook = {
  mageId: "warlock",
  counts: { [catalogCard("Wizard's Tower").id]: 1, [FIREBALL]: 1 },
};

beforeEach(resetSpellbookStore);

describe("RemoveIllegalCards", () => {
  it("takes out only the cards the mage cannot use, after a confirm", async () => {
    const warlock = magesById.get("warlock");

    if (!warlock) {
      throw new Error("The catalog has no Warlock");
    }

    useSpellbookStore.setState({ spellbook, name: null });
    const { issues } = summarizeSpellbook(spellbook, warlock, cardsById);
    render(
      <RemoveIllegalCards
        spellbook={spellbook}
        mage={warlock}
        issues={issues}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: /cannot use/ }));
    await userEvent.click(screen.getByRole("button", { name: "Remove" }));

    expect(useSpellbookStore.getState().spellbook.counts).toEqual({
      [FIREBALL]: 1,
    });
  });
});
