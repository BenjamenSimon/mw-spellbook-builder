import { render, screen, within } from "@testing-library/react";
import type { Card } from "@/core/rules/types";
import { cards } from "@/data/catalog";
import { CardRow } from "./card-row/CardRow";
import { CardTile } from "./card-tile/CardTile";
import type { CardEntryProps } from "./cardEntryProps";
import { ErrataMarker, errataHint } from "./ErrataMarker";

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

describe("ErrataMarker", () => {
  it("marks a card with an errata in print", () => {
    const tanglevine = findCard("Tanglevine");

    render(<ErrataMarker card={tanglevine} />);

    expect(screen.getByRole("img", { name: "Has errata" })).toHaveAttribute(
      "title",
      errataHint(tanglevine.id),
    );
  });

  it("marks nothing for a card with no errata, or whose errata is only planned", () => {
    render(
      <>
        <ErrataMarker card={findCard("Fireball")} />
        <ErrataMarker card={findCard("Killer Bees")} />
      </>,
    );

    expect(
      screen.queryByRole("img", { name: "Has errata" }),
    ).not.toBeInTheDocument();
  });

  it("can say what it is, when there is room", () => {
    render(<ErrataMarker card={findCard("Moonglow Faerie")} labelled={true} />);

    expect(screen.getByRole("img", { name: "Has errata" })).toHaveTextContent(
      "! Errata",
    );
  });
});

describe("errata marker in a card row", () => {
  it("sits beside the name of a card with errata", () => {
    render(
      <ul>
        <CardRow {...entryFor(findCard("Tanglevine"))} />
      </ul>,
    );

    const summary = screen.getByRole("button", { expanded: false });

    expect(
      within(summary).getByRole("img", { name: "Has errata" }),
    ).toBeInTheDocument();
  });

  it("is not shown for a card with no errata", () => {
    render(
      <ul>
        <CardRow {...entryFor(findCard("Fireball"))} />
      </ul>,
    );

    expect(
      screen.queryByRole("img", { name: "Has errata" }),
    ).not.toBeInTheDocument();
  });
});

describe("errata marker on a grid tile", () => {
  it("is labelled under a card with errata", () => {
    render(
      <ul>
        <CardTile {...entryFor(findCard("Tanglevine"))} />
      </ul>,
    );

    expect(screen.getByRole("img", { name: "Has errata" })).toHaveTextContent(
      "! Errata",
    );
  });

  it("is not shown for a card with no errata", () => {
    render(
      <ul>
        <CardTile {...entryFor(findCard("Fireball"))} />
      </ul>,
    );

    expect(
      screen.queryByRole("img", { name: "Has errata" }),
    ).not.toBeInTheDocument();
  });
});

describe("errataHint", () => {
  it("points to the card's details when the wording is there, and to the Supplement when it is not", () => {
    expect(errataHint(findCard("Tanglevine").id)).toContain("details");
    expect(errataHint(findCard("Moonglow Faerie").id)).toContain("Supplement");
  });
});
