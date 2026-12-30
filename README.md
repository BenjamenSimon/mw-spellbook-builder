# Mage Wars Spellbook Builder

A phone-first spellbook builder for Mage Wars Arena, made for the cckarchev club. Pick a mage, build a 120-point spellbook from the full catalog, and share it as a link or as plain text for WhatsApp.

It is a static site with no backend, live at [mw-spellbook-builder.cckarchev.ar](https://mw-spellbook-builder.cckarchev.ar). Everything is kept in the browser's `localStorage`: each mage has its own draft, saved on every change, and its own named spellbooks, saved from the actions under the spellbook header. The products you own and your planned openings are kept there too.

## What is different in this fork

This is a personal fork of [cckarchev/mw-spellbook-builder](https://github.com/cckarchev/mw-spellbook-builder), kept by [BenjamenSimon](https://github.com/BenjamenSimon). The live site above is the original, so to try the fork you run it yourself (see below). The aim is to make the app's card, set and mage data match a real collection of Mage Wars Arena cards, and to make it easy to build spellbooks from the cards you own. Progress is tracked in the [issues](https://github.com/BenjamenSimon/mw-spellbook-builder/issues), starting with the roadmap in #1.

What it adds:

- **Collection.** Enter the products you own. Each card then shows a line such as "5 owned (3 used)", in red when a spellbook takes more copies than you own. Mages from products you do not own are dimmed on the mage picker, and the sets you own start selected in the Expansion filter.
- **Spellbooks dialog.** The Spellbooks button beside Collection lists every mage's official and saved spellbooks. Each one has a switch that counts it against your owned copies. A spellbook someone sends you can be imported there from a share link, code or .txt file, and the Share menu saves one as a .txt file.
- **Another mage.** The Other mage button takes a spellbook's cards to another mage, with points worked out again. Cards that mage cannot use are marked and can be removed in one go.
- **Card images.** Flick through a spellbook as images, grouped by type: the grid view on the Spellbook tab on a phone, or the Card images button in the desktop column.
- **Print or PDF.** "Print or PDF" in the Share menu lays out the card list and then the card images. Choose "Save as PDF" in the browser's print window.
- **Move planner.** The Plan tab walks through your opening rounds: mana channels in, you pick two casts, and changes such as a Mana Crystal's channeling carry forward. Openings are kept with the spellbook in your browser.
- **Card data.** A card shows the sets it appears in and whether it was printed, is a promo, or is only a concept for the unreleased Lost Grimoire Vol. 2. Each mage's Channeling comes from its rulebook or stats card, with a note under the stats card image when the image prints a different number.
- **Errata and clarifications.** Cards that the official Rules Supplement marks as errata get a marker, and the Supplement's wording shows in their details. Its other clarifications show in a section of their own. Both are built from the Supplement by `scripts/buildErrata.ts`.
- **Card details.** A cost breakdown, keyword popups that stack with a back button, a wider card popup in the grid view, and a list of the tokens a spellbook needs.

All of this is on the `main` branch.

To run it locally you need Node 26.15.1 or later. Then:

```sh
npm install
npm run dev
```

Open `localhost:5173`. The other commands are in the table below. Your collection and spellbooks stay in your browser's `localStorage`, so a new browser or device starts empty.

## Stack

- **React 19** + **TypeScript**
- **Vite** (dev server + build)
- **CSS Modules**, styled with the club's shared tokens (see Design system)
- **Zustand** for state (`src/store/`) and **React Router** for routing
- **Vitest** + **React Testing Library** for tests, and **Biome** for lint and format, from the shared preset in [`@cckarchev/shared`](https://github.com/cckarchev/cck-shared)
- **[Cloudflare Workers](https://workers.cloudflare.com)** with static assets, via Wrangler, deploy

## Commands

Requires Node 26.15 or later (`.node-version`).

| Command              | What it does                                        |
| :------------------- | :-------------------------------------------------- |
| `npm install`        | Install dependencies                                |
| `npm run dev`        | Dev server at `localhost:5173`                      |
| `npm run build`      | Production build to `dist/`                         |
| `npm run preview`    | Preview the local build                             |
| `npm run verify`     | Check, type check, test and build, as CI does       |
| `npm run deploy`     | `verify`, then deploy with Wrangler (manual deploy) |
| `npm run check`      | Biome lint and format check                         |
| `npm run check:fix`  | Biome lint and format with autofix                  |
| `npm run typecheck`  | Type check the app and the scripts                  |
| `npm test`           | Run the unit tests (Vitest)                         |
| `npm run test:watch` | Run the unit tests in watch mode                    |
| `npm run data`       | Regenerate the card data and images (see below)     |

## Project layout

- `src/core/`: pure logic with its tests (rules and ownership, catalog search, share link, text export, the move planner, drafts and saved spellbooks).
- `src/features/`: screens and their components.
- `src/components/`: shared UI primitives.
- `src/layout/`: the app shell.
- `src/theme/`: global styles and the app tokens. Breakpoints are the shared
  `@custom-media` queries from `@cckarchev/shared/breakpoints.css`.
- `src/store/`: the spellbook store, which keeps the open spellbook in its mage's draft, and the collection and display stores.
- `scripts/`: the data pipeline.

Imports inside one area are relative; imports that leave it use the `@/` alias for `src/`.

## Card data

`src/data/cards.json` and `public/cards/*.webp` are generated by `npm run data` (`scripts/buildData.ts`) from the OCTGN Mage Wars module. They are committed, so the app builds without the raw files.

To regenerate them, put the community image pack at `raw-input/MW_Card_Image_Pack.o8c` (`raw-input/` is git-ignored). The script downloads the rest into the same folder when it is missing:

- `mage-wars-3.1.4.1.nupkg`: the OCTGN module, from the OCTGN game feed.
- `legacy-sets/`: the older set files, from [sIKE23/Mage-Wars](https://github.com/sIKE23/Mage-Wars). Their expansion labels end up in `cards.json`, but the app does not show them (see the next paragraphs).

The script cuts the white or transparent frame some pack images have and rewrites every image, so a full run takes about a minute.

Where the module's text disagrees with the card image (a missing attack bar, a misprinted trait), `scripts/lib/cardCorrections.ts` holds the fix, copied by hand from the image. The script stops if a correction no longer matches its card.

Which sets a card appears in, and how many copies each product holds, come from sjsujt's community [Card List spreadsheet](https://boardgamegeek.com/files/thing/101721), not from the module. Put it at `raw-input/Mage_Wars_Arena__Card_List_v4.xlsx`, run `npm install`, then `npx tsx scripts/buildCollectionData.ts raw-input/Mage_Wars_Arena__Card_List_v4.xlsx`. That writes `src/data/collectionData.json` (copies per product, errata flags) and `src/data/provenance.json` (the products each card and mage appears in, whether it was ever printed, and for promo cards their category and the promo packs they came in). A card no source places in a product shows as Unknown set; a card only planned for the unreleased Lost Grimoire Vol. 2 is a concept.

Errata and clarifications (`src/data/errata.json` and `src/data/clarifications.json`) come from Arcane Wonders' Rules and Codex Supplement: put it at `raw-input/Mage_Wars_Rules_Supplement.pdf`, then `npx tsx scripts/buildErrata.ts`, which needs `pdftotext`, from poppler-utils. The Supplement marks errata with a yellow highlight that the PDF's text does not carry, so the script holds the list of highlighted cards, and its report says where the spreadsheet disagrees.

The glossary (`src/data/glossary.json`) comes from the Mage Wars Codex: put it at `raw-input/Mage_Wars_Codex.pdf`. The script reads it with `pdftohtml`, from poppler-utils, which tells the terms apart from their definitions by their font.

The mages (`src/data/mages.ts`) are written by hand from each mage's stats card in the module. Each one names two cards, the mage picture for the table and the stats card, and the script extracts both images.

The move planner's enchantment reveal costs (`src/data/plannerStats.json`) come from the module: `npx tsx scripts/buildPlannerData.ts`. Each mage's Life, printing and stat source are in `src/data/mageStats.json`.

Token pictures (`public/tokens/`) are the module's marker images. `npx tsx scripts/buildTokenImages.ts` writes the ones listed in `src/core/stats/tokenPictures.ts`.

The official spellbooks (`src/data/officialSpellbooks.json`) come from the module's `def/Decks/Official Spellbooks/` folder, one per mage, as card id to copies. Some decks list a card under the id of another printing, so the script matches each card by id first and then by its exact name among the Arena cards. It stops, naming the deck and the card, when a card or a mage does not match.

## Rules

Point costs follow the module's spellbook validator (`SpellbookValidator.py`), with two corrections the players confirmed where the module and the cards disagree:

- "X Only" cards follow the card text: only the mage named on the card can use it, so a Warlock cannot take Death Ring (Necromancer Only). "Holy Mage Only" and similar cards go to any mage trained in that school, including partial training, so the Paladin can take Holy and War Mage Only cards (above level 2 they cost double).
- Each part of an "and" card is charged its own multiplier. An opposed part stays triple even when another part is within partial training, so Gerard Matranga costs the Druid 7 points, not the module's 5.

## Deploy

The site runs on Cloudflare Workers as static assets only, with no Worker script. `wrangler.jsonc` serves `dist/`, falls back to `index.html` for the app's routes, and attaches the custom domain `mw-spellbook-builder.cckarchev.ar`.

`npm run deploy` verifies, builds and uploads it with the project's own Wrangler. Log in once with `npx wrangler login` on an account that holds the `cckarchev.ar` zone.

## Design system

The UI follows the club's design system: dark-only theme, sharp corners, orange accent over a near-black base. The palette, scales and fonts come from [`@cckarchev/shared`](https://github.com/cckarchev/cck-shared) (`fonts.css` and `tokens.css`, imported in `src/main.tsx`). `src/theme/tokens.css` only adds the tokens specific to this app.

## Disclaimer

This is an unofficial fan project, not affiliated with or endorsed by Arcane Wonders. Mage Wars and its card content belong to their owners. See [NOTICE](NOTICE) for the full notice and the sources of the card data; the app shows the same notice from the About link in its footer.
