import { useId } from "react";
import {
  type Cast,
  channelingGain,
  mageBind,
  printedCost,
  startsOnMage,
} from "@/core/planner/opening";
import type { Card } from "@/core/rules/types";
import { cardsById } from "@/data/catalog";
import { revealCostFor } from "@/data/plannerStats";
import { NumberField } from "./NumberField";
import styles from "./Planner.module.css";

interface CastFieldsProps {
  label: string;
  cast: Cast;
  /** The cards on offer. */
  cards: Card[];
  onChange: (cast: Cast, channelingChange: number) => void;
}

const costOf = (card: Card) => printedCost(card, revealCostFor(card.id));

/** One of the round's two casts: the card, and what is paid for it. */
export const CastFields = ({
  label,
  cast,
  cards,
  onChange,
}: CastFieldsProps) => {
  const id = useId();
  const card = cast.cardId ? cardsById.get(cast.cardId) : undefined;
  const bind = card ? mageBind(card) : 0;

  const choose = (cardId: string) => {
    const next = cardsById.get(cardId);
    const onMage = startsOnMage(next);
    const base = next ? (costOf(next) ?? 0) : 0;
    const cost = onMage && next ? base + mageBind(next) : base;
    const gain =
      channelingGain(next, onMage) - channelingGain(card, cast.onMage);

    onChange({ cardId: next?.id ?? null, cost, onMage }, gain);
  };

  return (
    <div className={styles.cast}>
      <div className={styles.card}>
        <label htmlFor={id}>{label}</label>
        <select
          id={id}
          value={cast.cardId ?? ""}
          onChange={(event) => choose(event.target.value)}
        >
          <option value="">Nothing, or something else</option>
          {card && !cards.includes(card) ? (
            <option value={card.id}>{card.name} (not in this spellbook)</option>
          ) : null}
          {cards.map((one) => (
            <option key={one.id} value={one.id}>
              {one.name}
            </option>
          ))}
        </select>
      </div>
      <NumberField
        label="Cost"
        value={cast.cost}
        onChange={(cost) => onChange({ ...cast, cost }, 0)}
      />
      {bind > 0 ? (
        <label className={styles.bind}>
          <input
            type="checkbox"
            checked={cast.onMage}
            onChange={(event) => {
              const onMage = event.target.checked;
              const cost = cast.cost + (onMage ? bind : -bind);
              const gain =
                channelingGain(card, onMage) -
                channelingGain(card, cast.onMage);
              onChange({ ...cast, onMage, cost }, gain);
            }}
          />
          On a mage (+{bind})
        </label>
      ) : null}
      {card && costOf(card) === null ? (
        <span className={styles.hint}>
          Cost {card.manaCost}: enter what you pay
        </span>
      ) : null}
    </div>
  );
};
