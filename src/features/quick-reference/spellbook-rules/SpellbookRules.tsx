import { ExternalLink } from "@/components/external-link/ExternalLink";
import styles from "./SpellbookRules.module.css";

// PDF page 37 is the page the rulebook itself numbers 35.
const RULEBOOK_URL =
  "https://www.arcanewonders.com/wp-content/uploads/2021/05/Mage_Wars_Arena_Rulebook.pdf#page=37";

// The official rules in our own words. The app's own checks are in core/rules.
const RULES = [
  {
    name: "Points",
    text: "An Arena mage has 120 spell points. The cards in a spellbook cannot cost more than that in total.",
  },
  {
    name: "Training",
    text: "A spell costs its level if your mage is trained in its school, twice its level if not, and three times its level if your mage is opposed to that school.",
  },
  {
    name: "Several schools",
    text: "If a spell lets you choose between schools, you pay for whichever is cheapest for you. If it needs more than one, you pay for each and add them up.",
  },
  {
    name: "Novice spells",
    text: "1 point for any mage, whatever the school.",
  },
  {
    name: "Copies",
    text: "Up to 6 of each level 1 spell, 4 of each higher level spell and 1 of each Epic spell. A spell that needs more than one school counts their levels added together.",
  },
  {
    name: "Restricted spells",
    text: "A spell kept for one class, such as Beastmaster Only, needs that class. A spell kept for a school, such as Holy Mage Only, needs a mage trained in that school.",
  },
  {
    name: "Your mage",
    text: "Some mages have extra training, such as a school up to a certain level or certain kinds of spell, and some pay triple for a type of spell. The mage card says which.",
  },
];

/** How to build an Arena spellbook, closed until asked for. */
export const SpellbookRules = () => (
  <details className={styles.rules}>
    <summary className={styles.summary}>Building a spellbook</summary>
    <dl className={styles.list}>
      {RULES.map((rule) => (
        <div key={rule.name}>
          <dt className={styles.name}>{rule.name}</dt>
          <dd>{rule.text}</dd>
        </div>
      ))}
    </dl>
    <p className={styles.source}>
      <ExternalLink href={RULEBOOK_URL}>
        Official Mage Wars Arena rulebook, page 35
      </ExternalLink>
    </p>
  </details>
);
