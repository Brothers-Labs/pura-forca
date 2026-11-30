import { normalizeForSearch } from '@/shared/utils/text';

/**
 * Terms shoppers use interchangeably. Each group is matched as a whole: searching any member
 * finds products described by any other. Entries are already normalized (no accents, lowercase).
 */
const synonymGroups: readonly (readonly string[])[] = [
  ['whey', 'proteina', 'protein'],
  ['creatina', 'creatine'],
  ['pre-treino', 'pretreino', 'preworkout', 'pre-workout'],
  ['termogenico', 'emagrecedor', 'queimador'],
  ['aminoacido', 'bcaa'],
  ['vitamina', 'multivitaminico', 'polivitaminico'],
  ['colageno', 'collagen'],
  ['cafeina', 'caffeine'],
  ['coqueteleira', 'shaker', 'garrafa'],
];

const groupByTerm: ReadonlyMap<string, readonly string[]> = new Map(
  synonymGroups.flatMap((group) => group.map((term) => [term, group] as const)),
);

/** Splits a search into normalized terms, each with the alternatives that satisfy it. */
export function expandSearchTerms(search: string): readonly (readonly string[])[] {
  return normalizeForSearch(search)
    .split(/\s+/)
    .filter(Boolean)
    .map((term) => groupByTerm.get(term) ?? [term]);
}
