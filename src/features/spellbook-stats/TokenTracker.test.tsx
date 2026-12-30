import { render, screen } from "@testing-library/react";
import type { Spellbook } from "@/core/rules/types";
import { catalogCard } from "@/features/shared/testSpellbooks";
import { TokenTracker } from "./TokenTracker";

const spellbookOf = (mageId: string, ...names: string[]): Spellbook => ({
  mageId,
  counts: Object.fromEntries(names.map((name) => [catalogCard(name).id, 1])),
});

describe("TokenTracker", () => {
  it("lists the conditions the cards can cause and the mage's own markers", () => {
    render(
      <TokenTracker spellbook={spellbookOf("beastmaster", "Hunting Spear")} />,
    );

    expect(screen.getByText("Cripple")).toBeInTheDocument();
    expect(screen.getByText("Mage markers")).toBeInTheDocument();
    expect(screen.getByText("Pet")).toBeInTheDocument();
  });

  it("does not take poison damage for a condition", () => {
    render(<TokenTracker spellbook={spellbookOf("wizard", "Killer Bees")} />);

    expect(screen.queryByText("Poison")).not.toBeInTheDocument();
    expect(screen.getByText("None.")).toBeInTheDocument();
  });

  it("leaves out the mage markers for a mage without any", () => {
    render(<TokenTracker spellbook={spellbookOf("wizard", "Hunting Spear")} />);

    expect(screen.queryByText("Mage markers")).not.toBeInTheDocument();
  });
});

describe("TokenTracker pictures", () => {
  it("puts the module's marker beside a token's name", () => {
    render(
      <TokenTracker spellbook={spellbookOf("beastmaster", "Hunting Spear")} />,
    );

    expect(screen.getByText("Pet").querySelector("img")).toHaveAttribute(
      "src",
      "/tokens/pet.webp",
    );
  });
});
