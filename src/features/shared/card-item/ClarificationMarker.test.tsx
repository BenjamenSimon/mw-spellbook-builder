import { render, screen, within } from "@testing-library/react";
import type { Card } from "@/core/rules/types";
import { cards } from "@/data/catalog";
import { CLARIFICATION_HINT, ClarificationMarker } from "./ClarificationMarker";
import { CardRow } from "./card-row/CardRow";
import { CardTile } from "./card-tile/CardTile";
import type { CardEntryProps } from "./cardEntryProps";

const findCard = (name: string) => {
  const card = cards.find((candidate) => candidate.name === name);

  if (!card) {
    throw new Error(`No card named ${name}`);
  }

  return card;
};

const noop = () => undefined;

const entryFor = (card: Card): CardEntryProps => ({
  card,
  count: 0,
  points: 1,
  blockedReason: null,
  onAdd: noop,
  onRemove: noop,
});

describe("ClarificationMarker", () => {
  it("marks a card the Supplement clarifies", () => {
    render(<ClarificationMarker card={findCard("Akiro's Favor")} />);

    expect(
      screen.getByRole("img", { name: "Has clarification" }),
    ).toHaveAttribute("title", CLARIFICATION_HINT);
  });

  it("marks nothing for a card with no entry, or whose entry was discarded", () => {
    render(
      <>
        <ClarificationMarker card={findCard("Fireball")} />
        <ClarificationMarker card={findCard("Altar of Peace")} />
      </>,
    );

    expect(
      screen.queryByRole("img", { name: "Has clarification" }),
    ).not.toBeInTheDocument();
  });

  it("can say what it is, when there is room", () => {
    render(
      <ClarificationMarker card={findCard("Akiro's Favor")} labelled={true} />,
    );

    expect(
      screen.getByRole("img", { name: "Has clarification" }),
    ).toHaveTextContent("i Clarification");
  });
});

describe("clarification marker in a card row", () => {
  it("sits beside the name of a card with a clarification", () => {
    render(
      <ul>
        <CardRow {...entryFor(findCard("Akiro's Favor"))} />
      </ul>,
    );

    const summary = screen.getByRole("button", { expanded: false });

    expect(
      within(summary).getByRole("img", { name: "Has clarification" }),
    ).toBeInTheDocument();
    expect(
      within(summary).queryByRole("img", { name: "Has errata" }),
    ).not.toBeInTheDocument();
  });

  it("shows beside the errata marker on a card with both", () => {
    render(
      <ul>
        <CardRow {...entryFor(findCard("Rouse the Beast"))} />
      </ul>,
    );

    const summary = screen.getByRole("button", { expanded: false });

    expect(
      within(summary).getByRole("img", { name: "Has errata" }),
    ).toBeInTheDocument();
    expect(
      within(summary).getByRole("img", { name: "Has clarification" }),
    ).toBeInTheDocument();
  });

  it("is not shown for a card with no entry", () => {
    render(
      <ul>
        <CardRow {...entryFor(findCard("Fireball"))} />
      </ul>,
    );

    expect(
      screen.queryByRole("img", { name: "Has clarification" }),
    ).not.toBeInTheDocument();
  });
});

describe("clarification marker on a grid tile", () => {
  it("is labelled under a card with a clarification", () => {
    render(
      <ul>
        <CardTile {...entryFor(findCard("Akiro's Favor"))} />
      </ul>,
    );

    expect(
      screen.getByRole("img", { name: "Has clarification" }),
    ).toHaveTextContent("i Clarification");
  });

  it("is not shown for a card with no entry", () => {
    render(
      <ul>
        <CardTile {...entryFor(findCard("Fireball"))} />
      </ul>,
    );

    expect(
      screen.queryByRole("img", { name: "Has clarification" }),
    ).not.toBeInTheDocument();
  });
});
