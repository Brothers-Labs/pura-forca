import { compareSortValues, filterRows, paginateRows, sortRows } from './table-query';

interface Row {
  readonly name: string;
  readonly priceInCents: number | null;
}

const rows: readonly Row[] = [
  { name: 'Creatina 300g', priceInCents: 9000 },
  { name: 'Whey Protein Açaí', priceInCents: 15000 },
  { name: 'Ômega 3', priceInCents: null },
  { name: 'Whey Protein Chocolate', priceInCents: 15000 },
];

describe('table query', () => {
  it('searches ignoring case and accents', () => {
    expect(filterRows(rows, 'acai', (row) => row.name).map((row) => row.name)).toEqual([
      'Whey Protein Açaí',
    ]);
    expect(filterRows(rows, '  OMEGA ', (row) => row.name)).toHaveLength(1);
    expect(filterRows(rows, '', (row) => row.name)).toBe(rows);
  });

  it('sorts numbers numerically and keeps empty values last in both directions', () => {
    const ascending = sortRows(rows, (row) => row.priceInCents, 'ascending');
    expect(ascending.map((row) => row.priceInCents)).toEqual([9000, 15000, 15000, null]);
    const descending = sortRows(rows, (row) => row.priceInCents, 'descending');
    expect(descending.map((row) => row.priceInCents)).toEqual([15000, 15000, 9000, null]);
  });

  it('keeps the original order of equal values', () => {
    const sorted = sortRows(rows, (row) => row.priceInCents, 'descending');
    expect(sorted.slice(0, 2).map((row) => row.name)).toEqual([
      'Whey Protein Açaí',
      'Whey Protein Chocolate',
    ]);
  });

  it('compares text in Portuguese order with embedded numbers', () => {
    expect(compareSortValues('Ômega', 'Whey', 'ascending')).toBeLessThan(0);
    expect(compareSortValues('Item 9', 'Item 10', 'ascending')).toBeLessThan(0);
  });

  it('does not sort without a sort key', () => {
    expect(sortRows(rows, null, 'ascending')).toBe(rows);
  });

  it('paginates and clamps the page to the available range', () => {
    const numbers = Array.from({ length: 45 }, (_, index) => index + 1);

    expect(paginateRows(numbers, 1, 20)).toMatchObject({
      pageIndex: 1,
      pageCount: 3,
      firstRowNumber: 21,
      lastRowNumber: 40,
      totalRows: 45,
    });
    const last = paginateRows(numbers, 9, 20);
    expect(last).toMatchObject({ pageIndex: 2, firstRowNumber: 41, lastRowNumber: 45 });
    expect(last.rows).toHaveLength(5);
    expect(paginateRows([], 0, 20)).toMatchObject({
      pageCount: 1,
      firstRowNumber: 0,
      lastRowNumber: 0,
    });
  });
});
