import { spellbookFileText, spellbookText } from "@/core/export/spellbookText";
import { builderPath } from "@/core/routing/builderPath";
import type { Mage, Spellbook } from "@/core/rules/types";
import type { SpellbookSummary } from "@/core/rules/validateSpellbook";
import { buildShareUrl } from "@/core/share-link/shareUrl";
import { encodeSpellbook } from "@/core/share-link/spellbookCodec";
import { cardsById } from "@/data/catalog";
import {
  ActionMenu,
  type ActionMenuItem,
} from "@/features/shared/action-menu/ActionMenu";
import { copyWithToast, LINK_COPIED } from "@/features/shared/copyWithToast";
import { downloadText } from "@/features/shared/downloadText";
import { LinkIcon } from "@/features/shared/LinkIcon";
import { useSpellbookStore } from "@/store/useSpellbookStore";
import { CopyIcon, DownloadIcon, ShareIcon } from "./Icons";

interface ShareActionsProps {
  spellbook: Spellbook;
  mage: Mage;
  summary: SpellbookSummary;
}

/** Saves the spellbook as a .txt file, named after it or else its mage. */
const saveAsFile = (
  { spellbook, mage, summary }: ShareActionsProps,
  name: string | null,
) =>
  downloadText(
    `${name ?? mage.name}.txt`,
    spellbookFileText(spellbook, mage, summary, cardsById),
  );

/**
 * The Share menu: the share sheet on phones that have one; the copy and save
 * items work everywhere.
 */
export const ShareActions = ({
  spellbook,
  mage,
  summary,
}: ShareActionsProps) => {
  const url = buildShareUrl({
    encoded: encodeSpellbook(spellbook),
    origin: window.location.origin,
    magePath: builderPath(mage.name, "cards"),
  });
  const canShare = typeof navigator.share === "function";
  const name = useSpellbookStore((state) => state.name);

  const share = async () => {
    try {
      await navigator.share({ title: `${mage.name} spellbook`, url });
    } catch {
      // The player closed the share sheet; nothing to report.
    }
  };

  const shareItem: ActionMenuItem = {
    label: "Share…",
    icon: <ShareIcon />,
    onSelect: share,
  };
  const copyItems: ActionMenuItem[] = [
    {
      label: "Copy link",
      icon: <LinkIcon />,
      onSelect: () => copyWithToast(url, LINK_COPIED),
    },
    {
      label: "Copy text",
      icon: <CopyIcon />,
      onSelect: () =>
        copyWithToast(
          spellbookText(spellbook, mage, summary, cardsById, url),
          "Text copied",
        ),
    },
    {
      label: "Save as .txt",
      icon: <DownloadIcon />,
      onSelect: () => saveAsFile({ spellbook, mage, summary }, name),
    },
  ];
  const items = canShare ? [shareItem, ...copyItems] : copyItems;

  return (
    <ActionMenu
      icon={<ShareIcon />}
      label="Share"
      primary={true}
      items={items}
    />
  );
};
