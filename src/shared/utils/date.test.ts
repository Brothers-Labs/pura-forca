import {
  formatCalendarDate,
  maskDateInput,
  parseCalendarDate,
  storeDayBoundaryIso,
  toStoreCalendarDate,
} from './date';

describe('maskDateInput', () => {
  it.each([
    ['1', '1'],
    ['1612', '16/12'],
    ['16122026', '16/12/2026'],
    ['16/12/20265', '16/12/2026'],
    ['16a12b2026', '16/12/2026'],
    ['', ''],
  ])('masks %s as %s', (input, expected) => {
    expect(maskDateInput(input)).toBe(expected);
  });
});

describe('parseCalendarDate', () => {
  it('reads a complete date', () => {
    expect(parseCalendarDate('16/12/2026')).toEqual({ year: 2026, month: 12, day: 16 });
    expect(parseCalendarDate('29/02/2028')).toEqual({ year: 2028, month: 2, day: 29 });
  });

  it('rejects incomplete dates and days that do not exist', () => {
    expect(parseCalendarDate('16/12')).toBeNull();
    expect(parseCalendarDate('31/04/2026')).toBeNull();
    expect(parseCalendarDate('29/02/2027')).toBeNull();
    expect(parseCalendarDate('00/01/2026')).toBeNull();
    expect(parseCalendarDate('10/13/2026')).toBeNull();
  });
});

describe('formatCalendarDate', () => {
  it('pads day and month', () => {
    expect(formatCalendarDate({ year: 2027, month: 1, day: 5 })).toBe('05/01/2027');
  });
});

describe('storeDayBoundaryIso', () => {
  it('returns the first and last instants of the São Paulo day', () => {
    const date = { year: 2026, month: 12, day: 16 };
    expect(storeDayBoundaryIso(date, 'start')).toBe('2026-12-16T03:00:00.000Z');
    expect(storeDayBoundaryIso(date, 'end')).toBe('2026-12-17T02:59:59.999Z');
  });

  it('follows the offset the store used on that day (daylight saving time until 2019)', () => {
    expect(storeDayBoundaryIso({ year: 2018, month: 12, day: 1 }, 'start')).toBe(
      '2018-12-01T02:00:00.000Z',
    );
  });

  it('crosses month and year ends', () => {
    expect(storeDayBoundaryIso({ year: 2026, month: 12, day: 31 }, 'end')).toBe(
      '2027-01-01T02:59:59.999Z',
    );
  });
});

describe('toStoreCalendarDate', () => {
  it('reads the store day of an instant', () => {
    expect(toStoreCalendarDate(new Date('2026-12-17T02:59:59.999Z'))).toEqual({
      year: 2026,
      month: 12,
      day: 16,
    });
    expect(toStoreCalendarDate(new Date('2026-12-17T03:00:00.000Z'))).toEqual({
      year: 2026,
      month: 12,
      day: 17,
    });
  });
});
