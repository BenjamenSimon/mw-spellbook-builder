/**
 * Writes src/data/plannerStats.json for the move planner (issue #19) from the
 * OCTGN module: each enchantment's reveal cost. It needs the module that
 * `npm run data` downloads into raw-input/.
 *
 * Usage: npx tsx scripts/buildPlannerData.ts
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { unzipSync } from "fflate";
import { cardsById } from "../src/data/catalog";

const MODULE_PATH = path.join("raw-input", "mage-wars-3.1.4.1.nupkg");
const OUT_PATH = path.join("src", "data", "plannerStats.json");
const CARD = /<card ([^>]*)>([\s\S]*?)<\/card>/g;
const ID = /\bid="([^"]*)"/;
const WHOLE_NUMBER = /^\d+$/;

const property = (body: string, name: string): string | undefined =>
  new RegExp(`name="${name}" value="([^"]*)"`).exec(body)?.[1];

const sets = unzipSync(await readFile(MODULE_PATH), {
  filter: (file) => file.name.endsWith("set.xml"),
});
const moduleCards = Object.values(sets).flatMap((bytes) =>
  [...new TextDecoder().decode(bytes).matchAll(CARD)].map(
    ([, attributes = "", body = ""]) => ({
      id: ID.exec(attributes)?.[1] ?? "",
      body,
    }),
  ),
);

const reveals = new Map(
  moduleCards.flatMap((card) => {
    const reveal =
      property(card.body, "Reveal Cost") ??
      property(card.body, "Reveal_Cost") ??
      "";
    const isEnchantment = cardsById.get(card.id)?.type === "Enchantment";

    return isEnchantment && WHOLE_NUMBER.test(reveal)
      ? [[card.id, Number(reveal)] as const]
      : [];
  }),
);

const lines = [...reveals]
  .map(([id, reveal]) => `    "${id}": ${reveal}`)
  .join(",\n");

await writeFile(OUT_PATH, `{\n  "reveals": {\n${lines}\n  }\n}\n`);
process.stdout.write(`Planner data: ${reveals.size} reveal costs\n`);
