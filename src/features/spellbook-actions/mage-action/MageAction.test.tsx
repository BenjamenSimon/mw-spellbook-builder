import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { readDraft } from "@/core/persistence/drafts";
import {
  catalogCard,
  resetSpellbookStore,
} from "@/features/shared/testSpellbooks";
import { useSpellbookStore } from "@/store/useSpellbookStore";
import { MageAction } from "./MageAction";

const counts = { [catalogCard("Wizard's Tower").id]: 1 };

beforeEach(() => {
  resetSpellbookStore();
  useSpellbookStore.setState({
    spellbook: { mageId: "wizard", counts },
    name: null,
  });
});

describe("MageAction", () => {
  it("opens the same cards under another mage and keeps the first", async () => {
    render(
      <MemoryRouter>
        <MageAction />
      </MemoryRouter>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Other mage" }));
    const warlock = screen.getByRole("button", { name: /^Warlock/ });

    expect(warlock).toHaveTextContent("1 card not allowed");
    await userEvent.click(warlock);

    expect(useSpellbookStore.getState().spellbook).toEqual({
      mageId: "warlock",
      counts,
    });
    expect(readDraft("wizard")?.spellbook.counts).toEqual(counts);
  });
});
