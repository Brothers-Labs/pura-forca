import { buildCsv } from './csv';

describe('buildCsv', () => {
  it('joins cells with semicolons and lines with CRLF', () => {
    expect(
      buildCsv([
        ['Produto', 'Preço'],
        ['Creatina', 'R$ 89,90'],
      ]),
    ).toBe('Produto;Preço\r\nCreatina;R$ 89,90');
  });

  it('quotes cells holding the delimiter, quotes or line breaks', () => {
    expect(buildCsv([['a;b', 'diz "olá"', 'linha 1\nlinha 2']])).toBe(
      '"a;b";"diz ""olá""";"linha 1\nlinha 2"',
    );
  });

  it('neutralizes cells that a spreadsheet would run as formulas', () => {
    expect(buildCsv([['=HYPERLINK("x")', '+1', '-2', '@SUM(A1)', 'Normal', '—']])).toBe(
      `"'=HYPERLINK(""x"")";'+1;'-2;'@SUM(A1);Normal;—`,
    );
  });

  it('keeps empty cells', () => {
    expect(buildCsv([['', 'b', '']])).toBe(';b;');
  });
});
