/** The Anvil Throne Warlord's five runes, shown together beside "Rune". */
const RUNES: readonly string[] = [
  "Rune of Fortification",
  "Rune of Power",
  "Rune of Precision",
  "Rune of Reforging",
  "Rune of Shielding",
];

/**
 * The markers with a picture in public/tokens, written from the OCTGN module by
 * scripts/buildTokenImages.ts. Compass, Vine and Divine Aura have no single
 * marker there, so they show as text alone.
 */
export const PICTURED_TOKENS: readonly string[] = [
  "Mana",
  "Damage",
  "Bleed",
  "Burn",
  "Corrode",
  "Cripple",
  "Daze",
  "Disable",
  "Grapple",
  "Growth",
  "Ichthellid Larva",
  "Rot",
  "Slam",
  "Sleep",
  "Stagger",
  "Stuck",
  "Stun",
  "Suffocate",
  "Tainted",
  "Taunt",
  "Weak",
  "Zombie",
  "Dissipate",
  "Rage",
  "Hate",
  "Blood Reaper",
  "Pet",
  "Wounded Prey",
  "Holy Avenger",
  "Eternal Servant",
  "Treebond",
  "Challenge",
  "Fermata",
  "Siren’s Call",
  "Veteran",
  ...RUNES,
];

const NOT_LETTERS = /[^a-z]+/g;
const PICTURED = new Set(PICTURED_TOKENS);

export const tokenFile = (name: string): string =>
  `/tokens/${name.toLowerCase().replace(NOT_LETTERS, "-")}.webp`;

export interface TokenPicture {
  /** The marker pictured: the token's name, or one of the five runes. */
  name: string;
  src: string;
}

/** The pictures to show beside a token's name: none, one, or the five runes. */
export const tokenPictures = (name: string): TokenPicture[] =>
  (name === "Rune" ? RUNES : [name])
    .filter((marker) => PICTURED.has(marker))
    .map((marker) => ({ name: marker, src: tokenFile(marker) }));
