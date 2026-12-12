import { render, screen } from "@testing-library/react";
import { catalogCard } from "@/features/shared/testSpellbooks";
import { CardRow } from "./card-row/CardRow";
import { CardTile } from "./card-tile/CardTile";
import type { CardEntryProps } from "./cardEntryProps";

const FEW = 4;

const LABELS: [number, string][] = [
  [0, "0 pts"],
  [1, "1 pt"],
  [FEW, "4 pts"],
];

const noop = () => undefined;

const entryWith = (points: number): CardEntryProps => ({
  card: catalogCard("Fireball"),
  count: 0,
  points,
  blockedReason: null,
  onAdd: noop,
  onRemove: noop,
});

describe("points on a card", () => {
  it.each(LABELS)("show %i on a row as %s", (points, label) => {
    render(
      <ul>
        <CardRow {...entryWith(points)} />
      </ul>,
    );

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it.each(LABELS)("show %i on a grid tile as %s", (points, label) => {
    render(
      <ul>
        <CardTile {...entryWith(points)} />
      </ul>,
    );

    expect(screen.getByText(label)).toBeInTheDocument();
  });
});
