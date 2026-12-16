import { normalizeForSearch } from '@/shared/utils/text';

export type SortDirection = 'ascending' | 'descending';
export type SortValue = string | number | null;

export interface TableSort {
  readonly columnIndex: number;
  readonly direction: SortDirection;
}

/** Named subset of the rows, offered as a one-tap filter above an admin list. */
export interface QuickFilter<TRow> {
  /** Value kept in the URL (`?filtro=`): lowercase words joined by hyphens, unique per list. */
  readonly key: string;
  readonly label: string;
  readonly matches: (row: TRow) => boolean;
}

export interface TablePage<TRow> {
  readonly rows: readonly TRow[];
  readonly pageIndex: number;
  readonly pageCount: number;
  /** 1-based position of the first and last rows shown, for "1–20 de 57". */
  readonly firstRowNumber: number;
  readonly lastRowNumber: number;
  readonly totalRows: number;
}

const collator = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });

/** Empty values always go last, whatever the direction, so they never hide the real data. */
export function compareSortValues(a: SortValue, b: SortValue, direction: SortDirection): number {
  if (a === null || a === '') return b === null || b === '' ? 0 : 1;
  if (b === null || b === '') return -1;
  const order =
    typeof a === 'number' && typeof b === 'number' ? a - b : collator.compare(String(a), String(b));
  return direction === 'ascending' ? order : -order;
}

export function filterRows<TRow>(
  rows: readonly TRow[],
  search: string,
  textOf: (row: TRow) => string,
): readonly TRow[] {
  const normalizedSearch = normalizeForSearch(search.trim());
  if (normalizedSearch === '') return rows;
  return rows.filter((row) => normalizeForSearch(textOf(row)).includes(normalizedSearch));
}

export function sortRows<TRow>(
  rows: readonly TRow[],
  sortValueOf: ((row: TRow) => SortValue) | null,
  direction: SortDirection,
): readonly TRow[] {
  if (!sortValueOf) return rows;
  // Array.prototype.sort is stable, so equal values keep the original (server) order.
  return [...rows].sort((a, b) => compareSortValues(sortValueOf(a), sortValueOf(b), direction));
}

export function paginateRows<TRow>(
  rows: readonly TRow[],
  requestedPageIndex: number,
  pageSize: number,
): TablePage<TRow> {
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const pageIndex = Math.min(Math.max(0, requestedPageIndex), pageCount - 1);
  const start = pageIndex * pageSize;
  const pageRows = rows.slice(start, start + pageSize);
  return {
    rows: pageRows,
    pageIndex,
    pageCount,
    firstRowNumber: pageRows.length > 0 ? start + 1 : 0,
    lastRowNumber: start + pageRows.length,
    totalRows: rows.length,
  };
}
