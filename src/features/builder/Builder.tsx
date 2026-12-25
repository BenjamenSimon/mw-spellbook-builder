import type { CSSProperties } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { type Tab, Tabs, tabPanelProps } from "@/components/tabs/Tabs";
import {
  type BuilderTab,
  builderPath,
  PICKER_PATH,
} from "@/core/routing/builderPath";
import { summarizeSpellbook } from "@/core/rules/validateSpellbook";
import { cardsById, magesBySlug, spellbookMage } from "@/data/catalog";
import { Catalog } from "@/features/catalog/Catalog";
import { PlannerPanel } from "@/features/planner/PlannerPanel";
import type { BuilderPanelProps } from "@/features/shared/builderPanelProps";
import { useIsDesktop } from "@/features/shared/useMediaQuery";
import { useStickyHeight } from "@/features/shared/useStickyHeight";
import { SpellbookPanel } from "@/features/spellbook-panel/SpellbookPanel";
import { SpellbookStats } from "@/features/spellbook-stats/SpellbookStats";
import { useSpellbookStore } from "@/store/useSpellbookStore";
import styles from "./Builder.module.css";
import { SpellbookColumn } from "./spellbook-column/SpellbookColumn";
import { TopBar } from "./top-bar/TopBar";
import { useRouteMage } from "./useRouteMage";

const TAB_ID_PREFIX = "builder-tab";

const TABS: Tab<BuilderTab>[] = [
  { id: "cards", label: "Cards" },
  { id: "spellbook", label: "Spellbook" },
  { id: "stats", label: "Stats" },
  { id: "plan", label: "Plan" },
];

/**
 * The build screen of the mage in the URL: a sticky header and spellbook
 * actions, then tabs over the catalog, the spellbook or its stats. On desktop
 * the catalog sits beside a column that switches between the spellbook and its
 * stats.
 */
export const Builder = ({ tab }: { tab: BuilderTab }) => {
  const { mageSlug = "" } = useParams();
  const navigate = useNavigate();
  const spellbook = useSpellbookStore((state) => state.spellbook);
  const addCopy = useSpellbookStore((state) => state.addCopy);
  const removeCopy = useSpellbookStore((state) => state.removeCopy);
  const isDesktop = useIsDesktop();
  const { ref: stickyRef, height: stickyHeight } = useStickyHeight();

  const routeMage = magesBySlug.get(mageSlug);

  useRouteMage(routeMage);

  const mage = spellbookMage(spellbook);

  if (!routeMage) {
    return <Navigate to={PICKER_PATH} replace={true} />;
  }

  // The spellbook follows the URL's mage in an effect, so for one render it is
  // still the old mage's.
  if (mage?.id !== routeMage.id) {
    return null;
  }

  const summary = summarizeSpellbook(spellbook, mage, cardsById);

  const showTab = (next: BuilderTab) => {
    navigate(builderPath(mage.name, next), { replace: true });
  };

  const panelProps: BuilderPanelProps = {
    onAdd: addCopy,
    onRemove: removeCopy,
    spellbook,
    mage,
  };

  // The spellbook column sticks right under the header, however tall its
  // actions wrap.
  const stickyStyle = {
    "--builder-sticky-height": `${stickyHeight}px`,
  } as CSSProperties;

  return (
    <div className={styles.builder} style={stickyStyle}>
      <div className={styles.sticky} ref={stickyRef}>
        <TopBar spellbook={spellbook} mage={mage} summary={summary} />
        {isDesktop ? null : (
          <Tabs
            tabs={TABS}
            active={tab}
            onChange={showTab}
            idPrefix={TAB_ID_PREFIX}
          />
        )}
      </div>
      {isDesktop ? (
        <main className={styles.columns}>
          <section className={styles.panel} aria-label="Catalog">
            <Catalog {...panelProps} />
          </section>
          <SpellbookColumn
            {...panelProps}
            tab={tab}
            summary={summary}
            onShowTab={showTab}
          />
        </main>
      ) : (
        <main className={styles.panel} {...tabPanelProps(TAB_ID_PREFIX, tab)}>
          {tab === "cards" ? <Catalog {...panelProps} /> : null}
          {tab === "spellbook" ? (
            <SpellbookPanel {...panelProps} summary={summary} />
          ) : null}
          {tab === "stats" ? (
            <SpellbookStats spellbook={spellbook} mage={mage} />
          ) : null}
          {tab === "plan" ? (
            <PlannerPanel spellbook={spellbook} mage={mage} />
          ) : null}
        </main>
      )}
    </div>
  );
};
