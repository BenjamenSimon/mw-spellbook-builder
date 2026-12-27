/**
 * Writes public/tokens/*.webp from the marker pictures in the OCTGN module, for
 * the tokens listed in src/core/stats/tokenPictures.ts (issue #15). It needs the
 * module that `npm run data` downloads into raw-input/.
 *
 * Usage: npx tsx scripts/buildTokenImages.ts
 */
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { unzipSync } from "fflate";
import sharp from "sharp";
import { PICTURED_TOKENS, tokenFile } from "../src/core/stats/tokenPictures";

const MODULE_PATH = path.join("raw-input", "mage-wars-3.1.4.1.nupkg");
const PUBLIC_DIR = "public";
// Large enough to enlarge on screen; a smaller original keeps its size.
const SIZE = 600;
const QUALITY = 80;
const MARKER_TAG = /<marker\s[^>]*>/g;
const NAME = /name="([^"]*)"/;
const SOURCE = /src="([^"]*)"/;

/** The module's marker name, where it is not the app's. */
const MARKER_NAMES = new Map([
  ["Taunt", "Taunt (Skeelax)"],
  ["Dissipate", "Dissipate Token"],
  ["Challenge", "Divine Challenge"],
  ["Fermata", "Fermata (Blue) 1"],
  ["Siren’s Call", "Siren&apos;s Call"],
]);

const files = unzipSync(await readFile(MODULE_PATH), {
  filter: (file) => file.name.startsWith("def/"),
});
const definition = new TextDecoder().decode(files["def/definition.xml"]);
const sources = new Map(
  [...definition.matchAll(MARKER_TAG)].map(([tag]) => [
    tag.match(NAME)?.[1],
    tag.match(SOURCE)?.[1],
  ]),
);

await mkdir(path.join(PUBLIC_DIR, "tokens"), { recursive: true });
await Promise.all(
  PICTURED_TOKENS.map(async (token) => {
    const source = sources.get(MARKER_NAMES.get(token) ?? token);
    const picture = files[`def/${source}`];
    if (!picture) {
      throw new Error(`The module has no marker picture for ${token}`);
    }
    await sharp(picture)
      .resize(SIZE, SIZE, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: QUALITY })
      .toFile(path.join(PUBLIC_DIR, tokenFile(token)));
  }),
);
process.stdout.write(`Token pictures: ${PICTURED_TOKENS.length}\n`);
