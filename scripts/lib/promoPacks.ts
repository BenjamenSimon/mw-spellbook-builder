import type { PromoPack } from "@/data/provenance";

/** A promo pack and the cards it held, by name. */
export interface PromoPackList extends PromoPack {
  id: string;
  cards: string[];
}

// Promo packs, and the cards each one held. The lists were read
// from the pages under `sources` on 21 December 2026. "confirmed" means two
// independent pages give the same cards; "lead" means one page does, or only a
// community database entry, and it stays a lead until a second source agrees.
// Every name must match a card in cards.json: the script stops when one does
// not. A promo that no pack here names stays untraced; do not guess its pack.
export const PROMO_PACKS: readonly PromoPackList[] = [
  {
    id: "dice-tower-2013",
    name: "Dice Tower 2013 funding campaign promo card set",
    year: 2013,
    how: "Dice Tower Kickstarter reward",
    evidence: "lead",
    cardCount: 10,
    sources: [
      "https://rulespal.com/mage-wars-dice-tower-2013/rulebook",
      "https://boardgamematcher.com/game/mage-wars-dice-tower-2013-funding-campaign-promo-card-set",
    ],
    cards: [
      "Akiro's Favor",
      "Ballista",
      "Bloodcrag Minotaur",
      "Critical Strike",
      "Gravikor",
      "Hurl Meteorite",
      "Lion Savagery",
      "Morning Star",
      "Temple High Guard",
      "Vorpal Blade",
    ],
  },
  {
    id: "dice-tower-2014-funding",
    name: "Dice Tower 2014 funding campaign promo card set",
    year: 2014,
    how: "Dice Tower Kickstarter reward",
    evidence: "lead",
    cardCount: 8,
    sources: [
      "https://rulespal.com/mage-wars-dice-tower-2014-funding-campaign-promo-card-set/rulebook",
    ],
    cards: [
      "Dragon's Breath",
      "Chitin Armor",
      "Acid Blast",
      "Bloodthirsty Strike",
      "Lightning Beetle",
      "Heart of Gravikor",
      "Gloves of Skill",
      "Flame Strike",
    ],
  },
  {
    id: "dice-tower-2014-store",
    name: "Dice Tower 2014 Non-Kickstarter promo card set",
    year: 2014,
    how: "Sold by The Dice Tower, not given to Kickstarter backers",
    evidence: "confirmed",
    cardCount: 8,
    sources: [
      "https://boardgamegeekstore.com/collections/dicetower/products/mage-wars-dice-tower-2014-non-kickstarter-promo-card-set",
      "https://rulespal.com/mage-wars-dice-tower-2014-promo/rulebook",
    ],
    cards: [
      "Lightning Strike",
      "Circle of Light",
      "Gale Force Ring",
      "Windstorm",
      "Wall of Poison Gas",
      "Pharaoh's Cheetah",
      "Death's Head Scorpion",
      "Mountain Ram",
    ],
  },
  {
    id: "dice-tower-2015",
    name: "Dice Tower 2015 funding campaign promo card set",
    year: 2015,
    how: "Dice Tower Kickstarter reward (Promo Pack A)",
    evidence: "lead",
    cardCount: 8,
    sources: [
      "https://rulespal.com/mage-wars-dice-tower-2015-funding-campaign-promo-card-set/rulebook",
      "https://boardgamematcher.com/game/mage-wars-dice-tower-2015-funding-campaign-promo-card-set",
    ],
    cards: [
      "Bind Spirit",
      "Life Link",
      "Reinforce",
      "Hidden Tunnels",
      "Messenger of Bim-Shalla",
      "Unstable Fire Imp",
      "Dwarf Kriegshammer",
      "Magma Golem",
    ],
  },
  {
    id: "dice-tower-2016",
    name: "Dice Tower Promo 2016",
    year: 2016,
    how: "Dice Tower Kickstarter reward, for Mage Wars Academy and Arena",
    evidence: "lead",
    cardCount: 8,
    sources: [
      "https://boardgamegeekstore.com/collections/dicetower/products/mage-wars-dice-tower-promo-2016",
    ],
    cards: [
      "Bound Healing",
      "Cowardice",
      "Miss",
      "Royal Armorer",
      "Sanctuary",
      "Servant of Malacoda",
      "Silverclaw Ratel",
      "Stench of Death",
    ],
  },
  {
    id: "bgd-first-printing",
    name: "Battlegrounds: Domination first printing promos",
    year: 2015,
    how: "Included in the first printing of Battlegrounds: Domination",
    evidence: "confirmed",
    cardCount: 2,
    sources: [
      "https://icv2.com/print/article/31070",
      "https://www.nobleknight.com/P/2147598378/Mage-Wars-Arena---Battlegrounds-Domination-Expansion",
      "https://dicetower.com/board-game/174451",
    ],
    cards: ["Ankh of Asyra", "Blur"],
  },
  {
    id: "organized-play",
    name: "Organized Play rewards",
    how: "Given for taking part in Organized Play",
    evidence: "lead",
    sources: [
      "https://boardmatch.app/en/game/147097",
      "https://boardgamematcher.com/game/mage-wars-staff-of-storms-promo-card",
      "https://boardgamematcher.com/game/mage-wars-bloodwave-greatbow-promo-card",
      "https://boardgamematcher.com/game/mage-wars-wall-of-force-promo-card",
    ],
    cards: ["Bloodwave Greatbow", "Oscuda", "Staff of Storms", "Wall of Force"],
  },
  {
    id: "gen-con-2014",
    name: "Gen Con 2014 promo",
    year: 2014,
    how: "Given out at Gen Con 2014",
    evidence: "lead",
    sources: [
      "https://boardgamematcher.com/game/mage-wars-victorian-griffin-promo-card",
    ],
    cards: ["Victorian Griffin"],
  },
];
