/**
 * Writes src/data/plannerStats.json for the move planner (issue #19) from the
 * OCTGN module: each mage's life and starting mana, and each enchantment's
 * reveal cost. It needs the module that `npm run data` downloads into
 * raw-input/.
 *
 * Usage: npx tsx scripts/buildPlannerData.ts
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { unzipSync } from "fflate";
import { cardsById, mages } from "../src/data/catalog";

const MODULE_PATH = path.join("raw-input", "mage-wars-3.1.4.1.nupkg");
const OUT_PATH = path.join("src", "data", "plannerStats.json");
/** Every Arena mage starts with this much mana (rulebook, setup). */
const ARENA_START_MANA = 10;
const CARD = /<card ([^>]*)>([\s\S]*?)<\/card>/g;
const ID = /\bid="([^"]*)"/;
const NAME = /\bname="([^"]*)"/;
const WHOLE_NUMBER = /^\d+$/;

const property = (body: string, name: string): string | undefined =>
  new RegExp(`name="${name}" value="([^"]*)"`).exec(body)?.[1];

const block = (entries: Iterable<readonly [string, unknown]>): string =>
  [...entries]
    .map(([key, value]) => `    "${key}": ${JSON.stringify(value)}`)
    .join(",\n");

const sets = unzipSync(await readFile(MODULE_PATH), {
  filter: (file) => file.name.endsWith("set.xml"),
});
const moduleCards = Object.values(sets).flatMap((bytes) =>
  [...new TextDecoder().decode(bytes).matchAll(CARD)].map(
    ([, attributes = "", body = ""]) => ({
      id: ID.exec(attributes)?.[1] ?? "",
      name: NAME.exec(attributes)?.[1] ?? "",
      body,
    }),
  ),
);

const mageStarts = mages.map((mage) => {
  const stats = moduleCards.find(
    (card) => card.name === mage.name && property(card.body, "Stat_Life"),
  );
  const startMana =
    mage.format === "academy"
      ? property(stats?.body ?? "", "StatStartingMana")
      : String(ARENA_START_MANA);

  if (!(stats && startMana)) {
    throw new Error(`The module has no life or starting mana for ${mage.name}`);
  }

  const life = Number(property(stats.body, "Stat_Life"));

  return [mage.id, { life, startMana: Number(startMana) }] as const;
});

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

await writeFile(
  OUT_PATH,
  `{\n  "mages": {\n${block(mageStarts)}\n  },\n  "reveals": {\n${block(reveals)}\n  }\n}\n`,
);
process.stdout.write(
  `Planner data: ${mageStarts.length} mages, ${reveals.size} reveal costs\n`,
);
