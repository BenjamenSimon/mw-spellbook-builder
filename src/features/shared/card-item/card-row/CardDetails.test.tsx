import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { cards } from "@/data/catalog";
import { clarificationSource } from "@/data/clarifications";
import { hasErrata } from "@/data/collectionData";
import { errataSource } from "@/data/errata";
import { resetSpellbookStore, wizard } from "@/features/shared/testSpellbooks";
import { useSpellbookStore } from "@/store/useSpellbookStore";
import { CardDetails } from "./CardDetails";

const findCard = (name: string) => {
  const card = cards.find((candidate) => candidate.name === name);

  if (!card) {
    throw new Error(`No card named ${name}`);
  }

  return card;
};

describe("CardDetails", () => {
  it("shows the card image full size in a dialog when the image is tapped", async () => {
    render(<CardDetails card={findCard("Arc Lightning")} />);

    await userEvent.click(
      screen.getByRole("button", { name: "Enlarge Arc Lightning" }),
    );

    const dialog = screen.getByRole("dialog", { name: "Arc Lightning" });

    expect(
      within(dialog).getByRole("img", { name: "Arc Lightning" }),
    ).toBeInTheDocument();

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Close" }),
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows the target and the traits, with their terms tappable", () => {
    render(<CardDetails card={findCard("Force Golem")} />);

    expect(screen.getByText("Target").nextElementSibling).toHaveTextContent(
      "Zone",
    );
    expect(screen.getByText("Traits").nextElementSibling).toHaveTextContent(
      "Aegis 2, Nonliving, Dissipate 5, Forcemaster Only",
    );
    expect(screen.getByRole("button", { name: "Aegis 2" })).toBeInTheDocument();
  });
});

describe("CardDetails cost line", () => {
  beforeEach(() => {
    resetSpellbookStore();
    useSpellbookStore.setState({
      spellbook: { mageId: wizard.id, counts: {} },
    });
  });

  it("names the rate without a stray multiplication sign", () => {
    render(<CardDetails card={findCard("Acid Ball")} />);

    expect(screen.getByText("SB Cost").nextElementSibling).toHaveTextContent(
      "Water 1 × 2 (untrained) = 2 pts",
    );
  });

  it("writes a single point as 1 pt", () => {
    render(<CardDetails card={findCard("Mana Crystal")} />);

    expect(screen.getByText("SB Cost").nextElementSibling).toHaveTextContent(
      /= 1 pt$/,
    );
  });
});

const TANGLEVINE_PAGE = 44;

const flaggedCard = (name: string) => {
  const card = cards.find(
    (candidate) => candidate.name === name && hasErrata(candidate.id),
  );

  if (!card) {
    throw new Error(`No flagged card named ${name}`);
  }

  return card;
};

describe("CardDetails errata wording", () => {
  it("shows what the Supplement says about a card with errata, and its page", () => {
    render(<CardDetails card={flaggedCard("Tanglevine")} />);

    const region = screen.getByRole("region", { name: "Errata wording" });

    expect(region).toHaveTextContent("Unmovable");
    expect(
      within(region).getByRole("link", { name: /page 44/ }),
    ).toHaveAttribute("href", `${errataSource.url}#page=${TANGLEVINE_PAGE}`);
  });

  it("keeps the later paragraphs of a long entry behind a toggle", () => {
    render(<CardDetails card={flaggedCard("Mind Control")} />);

    expect(screen.getByText(/more paragraphs/)).toBeInTheDocument();
  });

  it("has no toggle for a short entry", () => {
    render(<CardDetails card={flaggedCard("Ghoul Rot")} />);

    expect(screen.queryByText(/more paragraph/)).not.toBeInTheDocument();
  });

  it("shows no errata wording for a card without errata", () => {
    render(<CardDetails card={findCard("Fireball")} />);

    expect(
      screen.queryByRole("region", { name: "Errata wording" }),
    ).not.toBeInTheDocument();
  });
});

const AKIROS_FAVOR_PAGE = 25;

describe("CardDetails clarifications", () => {
  it("shows what the Supplement clarifies about a card, and its page", () => {
    render(<CardDetails card={findCard("Akiro's Favor")} />);

    const region = screen.getByRole("region", { name: "Clarifications" });

    expect(region).toHaveTextContent("target line");
    expect(
      within(region).getByRole("link", { name: /page 25/ }),
    ).toHaveAttribute(
      "href",
      `${clarificationSource.url}#page=${AKIROS_FAVOR_PAGE}`,
    );
  });

  it("keeps the later paragraphs of a long entry behind a toggle", () => {
    render(<CardDetails card={findCard("Forcefield")} />);

    expect(screen.getByText(/more paragraphs/)).toBeInTheDocument();
  });

  it("has no toggle for a short entry", () => {
    render(<CardDetails card={findCard("Agony")} />);

    expect(
      screen.getByRole("region", { name: "Clarifications" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/more paragraph/)).not.toBeInTheDocument();
  });

  it("shows errata and clarifications side by side for a card with both", () => {
    render(<CardDetails card={findCard("Rouse the Beast")} />);

    expect(
      screen.getByRole("region", { name: "Errata wording" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Clarifications" }),
    ).toBeInTheDocument();
  });

  it("shows no clarifications for a card the Supplement has no entry for, or for the Altar of Peace", () => {
    render(
      <>
        <CardDetails card={findCard("Fireball")} />
        <CardDetails card={findCard("Altar of Peace")} />
      </>,
    );

    expect(
      screen.queryByRole("region", { name: "Clarifications" }),
    ).not.toBeInTheDocument();
  });
});
