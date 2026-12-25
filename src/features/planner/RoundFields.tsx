import type { Cast, Round, RoundResult } from "@/core/planner/opening";
import type { Card } from "@/core/rules/types";
import { CastFields } from "./CastFields";
import { NumberField } from "./NumberField";
import styles from "./Planner.module.css";

interface RoundFieldsProps {
  result: RoundResult;
  cards: Card[];
  onChange: (round: Round) => void;
}

/** A round of the opening: its two casts, its effects and where it ends. */
export const RoundFields = ({ result, cards, onChange }: RoundFieldsProps) => {
  const { round } = result;
  const [first, second] = round.casts;

  const setCasts = (casts: [Cast, Cast], gain: number) =>
    onChange({ ...round, casts, channeling: round.channeling + gain });

  return (
    <fieldset className={styles.group}>
      <legend>Round {round.id}</legend>
      <p className={styles.line}>Mana after channeling: {result.available}</p>
      <CastFields
        label="Cast 1"
        cast={first}
        cards={cards}
        onChange={(cast, gain) => setCasts([cast, second], gain)}
      />
      <CastFields
        label="Cast 2"
        cast={second}
        cards={cards}
        onChange={(cast, gain) => setCasts([first, cast], gain)}
      />
      <NumberField
        label="Channeling change"
        signed={true}
        value={round.channeling}
        onChange={(channeling) => onChange({ ...round, channeling })}
      />
      <NumberField
        label="Life change"
        signed={true}
        value={round.life}
        onChange={(life) => onChange({ ...round, life })}
      />
      <NumberField
        label="Mana change"
        signed={true}
        value={round.mana}
        onChange={(mana) => onChange({ ...round, mana })}
      />
      <p className={styles.line} data-short={result.mana < 0}>
        Ends with {result.mana} mana, {result.channeling} channeling,{" "}
        {result.life} life
      </p>
    </fieldset>
  );
};
