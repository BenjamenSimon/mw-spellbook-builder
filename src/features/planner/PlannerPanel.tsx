import { Button } from "@/components/button/Button";
import { savedSpellbookKey } from "@/core/persistence/savedSpellbooks";
import {
  emptyRound,
  type Opening,
  type Round,
  runOpening,
} from "@/core/planner/opening";
import type { Card, Mage, Spellbook } from "@/core/rules/types";
import { cardsById } from "@/data/catalog";
import { useSpellbookStore } from "@/store/useSpellbookStore";
import { NumberField } from "./NumberField";
import styles from "./Planner.module.css";
import { RoundFields } from "./RoundFields";
import { SavedOpenings } from "./SavedOpenings";
import { usePlans } from "./usePlans";

interface PlannerPanelProps {
  spellbook: Spellbook;
  mage: Mage;
}

const cardsToCast = (spellbook: Spellbook): Card[] =>
  Object.entries(spellbook.counts)
    .filter(([, count]) => count > 0)
    .flatMap(([id]) => cardsById.get(id) ?? [])
    .sort((one, other) => one.name.localeCompare(other.name));

const StartFields = ({
  opening,
  onChange,
}: {
  opening: Opening;
  onChange: (opening: Opening) => void;
}) => (
  <fieldset className={styles.group}>
    <legend>Start</legend>
    <NumberField
      label="Starting mana"
      value={opening.mana}
      onChange={(mana) => onChange({ ...opening, mana })}
    />
    <NumberField
      label="Channeling"
      value={opening.channeling}
      onChange={(channeling) => onChange({ ...opening, channeling })}
    />
    <NumberField
      label="Life"
      value={opening.life}
      onChange={(life) => onChange({ ...opening, life })}
    />
  </fieldset>
);

const Ledger = ({
  storageKey,
  spellbook,
  mage,
}: PlannerPanelProps & { storageKey: string }) => {
  const planner = usePlans(storageKey, mage);
  const { opening, setOpening } = planner;
  const cards = cardsToCast(spellbook);
  const count = opening.rounds.length;

  const setRound = (next: Round) => {
    const rounds = opening.rounds.map((round) =>
      round.id === next.id ? next : round,
    );
    setOpening({ ...opening, rounds });
  };

  return (
    <div className={styles.planner}>
      <SavedOpenings planner={planner} />
      <StartFields opening={opening} onChange={setOpening} />
      {runOpening(opening).map((result) => (
        <RoundFields
          key={result.round.id}
          result={result}
          cards={cards}
          onChange={setRound}
        />
      ))}
      <div className={styles.saved}>
        <Button
          onClick={() => {
            const rounds = [...opening.rounds, emptyRound(count + 1)];
            setOpening({ ...opening, rounds });
          }}
        >
          Add round
        </Button>
        <Button
          disabled={count === 1}
          onClick={() =>
            setOpening({ ...opening, rounds: opening.rounds.slice(0, -1) })
          }
        >
          Remove last round
        </Button>
      </div>
    </div>
  );
};

/**
 * The move planner: a ledger of opening rounds for the open spellbook. The
 * player judges what is legal.
 */
export const PlannerPanel = ({ spellbook, mage }: PlannerPanelProps) => {
  const name = useSpellbookStore((state) => state.name);
  const storageKey = savedSpellbookKey(mage.id, name ?? "");

  return (
    <Ledger
      key={storageKey}
      storageKey={storageKey}
      spellbook={spellbook}
      mage={mage}
    />
  );
};
