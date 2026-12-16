import { defaultTableUrlState, parseTableParams, toTableParams } from './table-url-state';

describe('table URL state', () => {
  it('reads search, descending sort, page and filter', () => {
    expect(
      parseTableParams({ busca: 'whey', ordem: '-preco', pagina: '3', filtro: 'estoque-baixo' }),
    ).toEqual({
      search: 'whey',
      sortKey: 'preco',
      sortDirection: 'descending',
      page: 3,
      filterKey: 'estoque-baixo',
    });
  });

  it('falls back to the defaults for missing or malformed values', () => {
    expect(parseTableParams({})).toEqual(defaultTableUrlState);
    expect(
      parseTableParams({
        busca: ['a', 'b'],
        ordem: '-',
        pagina: '-2',
        filtro: '<script>',
      }),
    ).toEqual(defaultTableUrlState);
    expect(parseTableParams({ ordem: 'Preço', pagina: '0', filtro: 'a'.repeat(41) })).toEqual(
      defaultTableUrlState,
    );
  });

  it('limits the search length', () => {
    expect(parseTableParams({ busca: 'x'.repeat(150) }).search).toHaveLength(100);
  });

  it('writes only non-default values', () => {
    expect(toTableParams(defaultTableUrlState)).toEqual({
      busca: undefined,
      ordem: undefined,
      pagina: undefined,
      filtro: undefined,
    });
    expect(
      toTableParams({
        search: 'creatina',
        sortKey: 'estoque',
        sortDirection: 'ascending',
        page: 2,
        filterKey: 'ativos',
      }),
    ).toEqual({ busca: 'creatina', ordem: 'estoque', pagina: '2', filtro: 'ativos' });
  });

  it('round-trips a descending sort', () => {
    const state = {
      ...defaultTableUrlState,
      sortKey: 'validade',
      sortDirection: 'descending' as const,
    };
    expect(parseTableParams(toTableParams(state))).toEqual(state);
  });
});
