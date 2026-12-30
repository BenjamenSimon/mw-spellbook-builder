import type { PrintedOpening } from "@/core/persistence/plans";
import {
  type Cast,
  isIdleRound,
  type RoundResult,
  runOpening,
} from "@/core/planner/opening";
import { cardsById } from "@/data/catalog";
import styles from "./PrintSheet.module.css";

/** A cast as the card and what is paid for it, or a dash for nothing. */
const castText = ({ cardId, cost, onMage }: Cast): string => {
  const card = cardId ? cardsById.get(cardId) : undefined;

  if (!card && cost === 0) {
    return "–";
  }

  const where = card && onMage ? ", on a mage" : "";

  return `${card?.name ?? "Something else"} (${cost}${where})`;
};

/** The round's effects, such as "channeling +1, life -3". */
const changesText = ({ round }: RoundResult): string =>
  (["channeling", "life", "mana"] as const)
    .filter((what) => round[what] !== 0)
    .map((what) => `${what} ${round[what] > 0 ? "+" : ""}${round[what]}`)
    .join(", ");

/** One opening, round by round, up to the last round that does something. */
const OpeningTable = ({ name, opening }: PrintedOpening) => {
  const results = runOpening(opening);
  const last = results.findLastIndex(({ round }) => !isIdleRound(round));

  return (
    <section className={styles.opening}>
      <h3>{name ?? "Not saved"}</h3>
      <p>
        Start: {opening.mana} mana, {opening.channeling} channeling,{" "}
        {opening.life} life
      </p>
      <table>
        <thead>
          <tr>
            <th>Round</th>
            <th>Mana to spend</th>
            <th>Cast 1</th>
            <th>Cast 2</th>
            <th>Changes</th>
            <th>Ends with</th>
          </tr>
        </thead>
        <tbody>
          {results.slice(0, last + 1).map((result) => (
            <tr key={result.round.id}>
              <td>{result.round.id}</td>
              <td>{result.available}</td>
              <td>{castText(result.round.casts[0])}</td>
              <td>{castText(result.round.casts[1])}</td>
              <td>{changesText(result)}</td>
              <td>
                {result.mana} mana, {result.channeling} channeling,{" "}
                {result.life} life
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};

/** The openings planned in the Plan tab; nothing when there are none. */
export const PrintOpenings = ({ openings }: { openings: PrintedOpening[] }) =>
  openings.length === 0 ? null : (
    <div className={styles.openings}>
      <h2>Planned moves</h2>
      {openings.map((one) => (
        <OpeningTable key={one.name ?? ""} {...one} />
      ))}
    </div>
  );
