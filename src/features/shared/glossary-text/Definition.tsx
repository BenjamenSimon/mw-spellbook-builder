import { bulletBlocks } from "@/core/glossary/bulletBlocks";
import { GlossaryText } from "./GlossaryText";
import { BulletList } from "./bullet-list/BulletList";

/**
 * A definition with tappable Codex keywords, allowing navigation into nested
 * terms. Renders the Codex's inline "•" bullets as a list under the intro.
 */
export const Definition = ({ text }: { text: string }) => {
  const { intro, items } = bulletBlocks(text);
  const introText = text.slice(intro.start, intro.end);

  if (items.length === 0) {
    return (
      <p>
        <GlossaryText text={introText} />
      </p>
    );
  }

  return (
    <>
      <p>
        <GlossaryText text={introText} />
      </p>
      <BulletList>
        {items.map((item) => (
          <li key={item.start}>
            <GlossaryText text={text.slice(item.start, item.end)} />
          </li>
        ))}
      </BulletList>
    </>
  );
};
