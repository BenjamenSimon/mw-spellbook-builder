import { useEffect, useEffectEvent, useRef } from "react";
import { createPortal } from "react-dom";
import {
  type SpellbookGroup,
  spellbookGroups,
} from "@/core/catalog/spellbookGroups";
import { openingsToPrint, readPlans } from "@/core/persistence/plans";
import { savedSpellbookKey } from "@/core/persistence/savedSpellbooks";
import type { Mage, Spellbook } from "@/core/rules/types";
import type { SpellbookSummary } from "@/core/rules/validateSpellbook";
import { spellbookProblems } from "@/core/share-link/spellbookNotes";
import { plural } from "@/core/text/plural";
import { cardsById } from "@/data/catalog";
import { PrintOpenings } from "./PrintOpenings";
import styles from "./PrintSheet.module.css";

interface PrintSheetProps {
  spellbook: Spellbook;
  mage: Mage;
  summary: SpellbookSummary;
  name: string | null;
  /** Called when printing is over. */
  onDone: () => void;
}

/** Resolves once every image in the sheet can be painted, or has failed. */
const imagesReady = (sheet: HTMLElement) =>
  Promise.all(
    [...sheet.querySelectorAll("img")].map((image) =>
      image.decode ? image.decode().catch(() => undefined) : undefined,
    ),
  );

/**
 * Opens the browser's print window once the sheet's pictures are in, with the
 * page titled after the spellbook so that a saved PDF takes that name.
 */
const usePrintWindow = (title: string, onDone: () => void) => {
  const sheet = useRef<HTMLDivElement>(null);
  const done = useEffectEvent(onDone);

  useEffect(() => {
    const pageTitle = document.title;
    let cancelled = false;
    const finish = () => done();

    window.addEventListener("afterprint", finish);
    document.title = title;

    if (sheet.current) {
      imagesReady(sheet.current).then(() => {
        if (!cancelled) {
          window.print();
        }
      });
    }

    return () => {
      cancelled = true;
      document.title = pageTitle;
      window.removeEventListener("afterprint", finish);
    };
  }, [title]);

  return sheet;
};

/** The list to build the physical spellbook from. */
const CardList = ({ groups }: { groups: SpellbookGroup[] }) => (
  <div className={styles.list}>
    {groups.map((group) => (
      <section key={group.type} className={styles.group}>
        <h2>
          {group.type} ({group.copies}, {plural(group.points, "pt", "pts")})
        </h2>
        <ul>
          {group.entries.map(({ card, count, points }) => (
            <li key={card.id} className={styles.row}>
              <span>
                {count} × {card.name}
              </span>
              <span>{plural(points, "pt", "pts")}</span>
            </li>
          ))}
        </ul>
      </section>
    ))}
  </div>
);

/** One picture per card, with its copies. */
const CardPictures = ({ groups }: { groups: SpellbookGroup[] }) => (
  <ul className={styles.pictures}>
    {groups
      .flatMap((group) => group.entries)
      .map(({ card, count }) => (
        <li key={card.id} className={styles.picture}>
          {card.image ? (
            <img src={card.image} alt={card.name} />
          ) : (
            <span>{card.name}</span>
          )}
          <span>× {count}</span>
        </li>
      ))}
  </ul>
);

/**
 * The spellbook laid out for paper or a PDF: the list first, then the planned
 * openings, then the card images. It is not seen on screen.
 */
export const PrintSheet = ({
  spellbook,
  mage,
  summary,
  name,
  onDone,
}: PrintSheetProps) => {
  const title = name ? `${name} - ${mage.name}` : `${mage.name} spellbook`;
  const sheet = usePrintWindow(title, onDone);
  const groups = spellbookGroups(spellbook, mage, cardsById);
  const plans = readPlans(savedSpellbookKey(mage.id, name ?? ""));
  const problems = spellbookProblems(
    summary.issues,
    mage,
    spellbook.counts,
    cardsById,
  );

  return createPortal(
    <div className={styles.sheet} ref={sheet}>
      <h1>{title}</h1>
      <p>
        {summary.points}/{summary.budget} spellbook points
      </p>
      {problems.map((problem) => (
        <p key={problem}>{problem}</p>
      ))}
      <CardList groups={groups} />
      <PrintOpenings openings={openingsToPrint(plans)} />
      <CardPictures groups={groups} />
    </div>,
    document.body,
  );
};
