import type { ReactNode } from "react";
import { ExternalLink } from "@/components/external-link/ExternalLink";
import { schoolCharges } from "@/core/rules/cardCost";
import type { Card } from "@/core/rules/types";
import { plural } from "@/core/text/plural";
import { spellbookMage } from "@/data/catalog";
import { hasErrata } from "@/data/collectionData";
import { errataNotesFor, errataSource } from "@/data/errata";
import { GlossaryText } from "@/features/shared/glossary-text/GlossaryText";
import { useSpellbookStore } from "@/store/useSpellbookStore";
import { errataHint } from "../ErrataMarker";
import { StatusBadge } from "../StatusBadge";
import { ZoomableImage } from "../zoomable-image/ZoomableImage";
import styles from "./CardRow.module.css";

const TRAIT_SEPARATOR = ", ";

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className={styles.fact}>
    <dt>{label}</dt>
    <dd>{children}</dd>
  </div>
);

const TraitList = ({ traits }: { traits: string[] }) =>
  traits.map((trait, position) => (
    <span key={trait}>
      {position > 0 ? TRAIT_SEPARATOR : null}
      <GlossaryText text={trait} />
    </span>
  ));

/**
 * Every product the card was printed in. A card no source places in a product
 * says so, and so does one that was only ever planned.
 */
const CardSets = ({ card }: { card: Card }) => {
  const planned = card.plannedIn.join(", ");

  if (card.sets.length > 0) {
    return (
      <>
        {card.sets.join(", ")}
        {planned === "" ? null : <span> (also planned for {planned})</span>}
      </>
    );
  }

  return (
    <>
      <StatusBadge status={card.status} />{" "}
      {card.status === "concept"
        ? "Only found in the planned " +
          planned +
          "; no printed product is known"
        : "No source places this card in a product"}
    </>
  );
};

const MULTIPLIER_LABEL: Record<number, string> = {
  1: "trained",
  2: "untrained",
  3: "opposed",
};

/** Paragraphs shown straight away; the rest of a long entry sits behind a toggle. */
const PARAGRAPHS_SHOWN = 2;

/**
 * What the official Rules and Codex Supplement says about a card with errata,
 * with the page it is on. A long entry shows its first paragraphs and keeps the
 * rest behind a toggle.
 */
const ErrataNotes = ({ card }: { card: Card }) => {
  const notes = errataNotesFor(card.id);

  if (notes.length === 0) {
    return null;
  }

  return (
    <section className={styles.errataNotes} aria-label="Errata wording">
      <p className={styles.errataHeading} aria-hidden={true}>
        Errata and notes
      </p>
      {notes.map((note) => {
        const shown = note.paragraphs.slice(0, PARAGRAPHS_SHOWN);
        const rest = note.paragraphs.slice(PARAGRAPHS_SHOWN);

        return (
          <div
            key={`${note.page}-${note.paragraphs[0]}`}
            className={styles.errataNote}
          >
            {shown.map((paragraph) => (
              <p key={paragraph} className={styles.errataText}>
                <GlossaryText text={paragraph} />
              </p>
            ))}
            {rest.length > 0 ? (
              <details className={styles.errataMore}>
                <summary>
                  Show{" "}
                  {plural(rest.length, "more paragraph", "more paragraphs")}
                </summary>
                {rest.map((paragraph) => (
                  <p key={paragraph} className={styles.errataText}>
                    <GlossaryText text={paragraph} />
                  </p>
                ))}
              </details>
            ) : null}
            <p className={styles.errataSource}>
              <ExternalLink href={`${errataSource.url}#page=${note.page}`}>
                {errataSource.title}, {errataSource.date}, page {note.page}
              </ExternalLink>
            </p>
          </div>
        );
      })}
    </section>
  );
};

/**
 * The opened part of a card row or grid modal: the full card image and its game
 * text, with tappable terms. When a mage is selected, also shows the spellbook
 * cost breakdown. Cards with errata show a badge and, where the Supplement has
 * an entry for them, its wording.
 */
export const CardDetails = ({ card }: { card: Card }) => {
  const spellbook = useSpellbookStore((state) => state.spellbook);
  const mage = spellbookMage(spellbook);
  const charges = mage ? schoolCharges(card, mage) : [];
  const totalPoints = charges.reduce((sum, c) => sum + c.points, 0);

  const facts = [
    ["Type", card.type],
    ["Action", card.action],
    ["Range", card.range],
    ["Target", card.target],
    ["Mana", card.manaCost],
  ].filter(([, value]) => value !== "");
  const printedText = [card.attackBar, card.abilityBar, card.effect].filter(
    (text) => text !== "",
  );
  const hasTraits = card.traits.length > 0;

  return (
    <div className={styles.expanded}>
      {card.image ? (
        <ZoomableImage
          name={card.name}
          image={card.image}
          landscape={card.landscape}
          className={styles.imageButton}
        />
      ) : null}
      <div className={styles.text}>
        {hasErrata(card.id) ? (
          <p className={styles.errataBadge} title={errataHint(card.id)}>
            ⚠ Errata
          </p>
        ) : null}
        <dl className={styles.facts}>
          {facts.map(([label = "", value = ""]) => (
            <Fact key={label} label={label}>
              <GlossaryText text={value} />
            </Fact>
          ))}
          {hasTraits ? (
            <Fact label="Traits">
              <TraitList traits={card.traits} />
            </Fact>
          ) : null}
          {/* Set names, such as "Forcemaster vs Warlord", are not game terms. */}
          <Fact label="Appears in">
            <CardSets card={card} />
          </Fact>
          {charges.length > 0 ? (
            <Fact label="SB Cost">
              <span className={styles.costBreakdown}>
                {charges.map((c) => (
                  <span
                    key={`${c.school}-${c.level}`}
                    className={styles.costCharge}
                  >
                    {c.school} {c.level} × {c.multiplier}
                    <span className={styles.costLabel}>
                      {" "}
                      ({MULTIPLIER_LABEL[c.multiplier] ?? `${c.multiplier}×`})
                    </span>
                    {" = "}
                    {plural(c.points, "pt", "pts")}
                  </span>
                ))}
                {charges.length > 1 ? (
                  <span className={styles.costTotal}>
                    Total: {plural(totalPoints, "pt", "pts")}
                  </span>
                ) : null}
              </span>
            </Fact>
          ) : null}
        </dl>
        {printedText.map((text) => (
          <p key={text} className={styles.effect}>
            <GlossaryText text={text} />
          </p>
        ))}
        <ErrataNotes card={card} />
      </div>
    </div>
  );
};
