import type { SortDirection } from './table-query';

/** Admin list state reflected in the URL, so a list can be reloaded, shared or returned to. */
export interface TableUrlState {
  readonly search: string;
  /** Slug of the sorted column's label, e.g. "preco" for "Preço". */
  readonly sortKey: string | null;
  readonly sortDirection: SortDirection;
  /** 1-based, as shown to people. */
  readonly page: number;
  readonly filterKey: string | null;
}

/** Query string values as the router hands them over: repeated keys may arrive as arrays. */
export type TableUrlParams = Readonly<Record<string, unknown>>;

export const defaultTableUrlState: TableUrlState = {
  search: '',
  sortKey: null,
  sortDirection: 'ascending',
  page: 1,
  filterKey: null,
};

const MAX_SEARCH_LENGTH = 100;
const MAX_KEY_LENGTH = 40;
const KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PAGE_PATTERN = /^\d{1,6}$/;
const DESCENDING_PREFIX = '-';

function readString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function readKey(value: string | undefined): string | null {
  return value !== undefined && value.length <= MAX_KEY_LENGTH && KEY_PATTERN.test(value)
    ? value
    : null;
}

/** Tolerant parser: unknown or malformed parameters fall back to the defaults instead of failing. */
export function parseTableParams(params: TableUrlParams): TableUrlState {
  const order = readString(params.ordem) ?? '';
  const isDescending = order.startsWith(DESCENDING_PREFIX);
  const sortKey = readKey(isDescending ? order.slice(DESCENDING_PREFIX.length) : order);
  const page = readString(params.pagina);
  return {
    search: (readString(params.busca) ?? '').slice(0, MAX_SEARCH_LENGTH),
    sortKey,
    sortDirection: sortKey !== null && isDescending ? 'descending' : 'ascending',
    page: page !== undefined && PAGE_PATTERN.test(page) ? Math.max(1, Number(page)) : 1,
    filterKey: readKey(readString(params.filtro)),
  };
}

/** Serializes only non-default values (undefined removes the parameter) to keep URLs short. */
export function toTableParams(state: TableUrlState): Record<string, string | undefined> {
  return {
    busca: state.search === '' ? undefined : state.search,
    ordem:
      state.sortKey === null
        ? undefined
        : `${state.sortDirection === 'descending' ? DESCENDING_PREFIX : ''}${state.sortKey}`,
    pagina: state.page > 1 ? String(state.page) : undefined,
    filtro: state.filterKey ?? undefined,
  };
}
