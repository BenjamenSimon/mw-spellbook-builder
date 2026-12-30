import { totalLevel } from "@/core/rules/cardCost";
import {
  type Card,
  type CardType,
  SCHOOLS,
  type School,
} from "@/core/rules/types";
import { PRODUCTS } from "@/data/collectionData";
import { cardSets, isStandIn } from "./cardSets";
import { TYPE_ORDER } from "./groupByType";

/**
 * The values a filter group can offer: only those some card in the list has.
 */
export interface FilterOptions {
  types: CardType[];
  schools: School[];
  subtypes: string[];
  expansions: string[];
  levels: number[];
}

const sortedUnique = (values: string[]): string[] =>
  [...new Set(values)].sort((left, right) => left.localeCompare(right));

const NOT_LISTED = -1;

/**
 * Where a set sits in the Collection's order. A name the Collection does not
 * list goes after those it does.
 */
const collectionIndex = (set: string): number => {
  const index = PRODUCTS.indexOf(set);

  return index === NOT_LISTED ? PRODUCTS.length : index;
};

/**
 * Products in the Collection dialog's order, then the stand-ins for cards
 * without a product.
 */
const sortedSets = (values: string[]): string[] =>
  [...new Set(values)].sort(
    (left, right) =>
      Number(isStandIn(left)) - Number(isStandIn(right)) ||
      collectionIndex(left) - collectionIndex(right) ||
      left.localeCompare(right),
  );

export const filterOptions = (cards: Card[]): FilterOptions => {
  const types = new Set(cards.map((card) => card.type));
  const schools = new Set(
    cards.flatMap((card) => card.schools.map((part) => part.school)),
  );
  const levels = [...new Set(cards.map(totalLevel))].sort(
    (left, right) => left - right,
  );

  return {
    types: TYPE_ORDER.filter((type) => types.has(type)),
    schools: SCHOOLS.filter((school) => schools.has(school)),
    subtypes: sortedUnique(cards.flatMap((card) => card.subtypes)),
    expansions: sortedSets(cards.flatMap(cardSets)),
    levels,
  };
};
