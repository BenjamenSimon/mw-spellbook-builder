import { type Tab, Tabs, tabPanelProps } from "@/components/tabs/Tabs";
import type { BuilderTab } from "@/core/routing/builderPath";
import type { SpellbookSummary } from "@/core/rules/validateSpellbook";
import { PlannerPanel } from "@/features/planner/PlannerPanel";
import type { BuilderPanelProps } from "@/features/shared/builderPanelProps";
import { SpellbookPanel } from "@/features/spellbook-panel/SpellbookPanel";
import { SpellbookStats } from "@/features/spellbook-stats/SpellbookStats";
import styles from "./SpellbookColumn.module.css";

type ColumnTab = Exclude<BuilderTab, "cards">;

const TAB_ID_PREFIX = "spellbook-column-tab";

const TABS: Tab<ColumnTab>[] = [
  { id: "spellbook", label: "Spellbook" },
  { id: "stats", label: "Stats" },
  { id: "plan", label: "Plan" },
];

interface SpellbookColumnProps extends BuilderPanelProps {
  tab: BuilderTab;
  summary: SpellbookSummary;
  onShowTab: (tab: ColumnTab) => void;
}

/**
 * The desktop column beside the catalog: the spellbook, or its stats, under
 * their own tabs.
 */
export const SpellbookColumn = ({
  tab,
  summary,
  onShowTab,
  ...panelProps
}: SpellbookColumnProps) => {
  const activeTab: ColumnTab = tab === "cards" ? "spellbook" : tab;

  return (
    <aside className={styles.column} aria-label="Spellbook">
      <div className={styles.tabs}>
        <Tabs
          tabs={TABS}
          active={activeTab}
          onChange={onShowTab}
          idPrefix={TAB_ID_PREFIX}
        />
      </div>
      <div
        className={styles.panel}
        {...tabPanelProps(TAB_ID_PREFIX, activeTab)}
      >
        {activeTab === "spellbook" ? (
          <SpellbookPanel {...panelProps} summary={summary} variant="column" />
        ) : null}
        {activeTab === "stats" ? (
          <SpellbookStats
            spellbook={panelProps.spellbook}
            mage={panelProps.mage}
          />
        ) : null}
        {activeTab === "plan" ? (
          <PlannerPanel
            spellbook={panelProps.spellbook}
            mage={panelProps.mage}
          />
        ) : null}
      </div>
    </aside>
  );
};
