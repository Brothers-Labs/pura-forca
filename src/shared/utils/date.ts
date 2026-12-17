/** Dates are shown and grouped by the store's local day. */
const STORE_TIME_ZONE = 'America/Sao_Paulo';

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: STORE_TIME_ZONE,
});

const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: STORE_TIME_ZONE,
});

// en-CA formats dates as YYYY-MM-DD.
const dateStampFormatter = new Intl.DateTimeFormat('en-CA', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: STORE_TIME_ZONE,
});

const clockFormatter = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
  hourCycle: 'h23',
  timeZone: STORE_TIME_ZONE,
});

export function formatDate(isoDate: string): string {
  return dateFormatter.format(new Date(isoDate));
}

export function formatDateTime(isoDate: string): string {
  return dateTimeFormatter.format(new Date(isoDate));
}

/** Midnight of the store's current day: the moment `reference` minus the time already elapsed there. */
export function startOfStoreDay(reference: Date): Date {
  const parts = clockFormatter.formatToParts(reference);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);
  const elapsedInMs =
    ((read('hour') * 60 + read('minute')) * 60 + read('second')) * 1000 +
    reference.getMilliseconds();
  return new Date(reference.getTime() - elapsedInMs);
}

/** The store's calendar date as YYYY-MM-DD, e.g. for file names that sort by date. */
export function formatStoreDateStamp(reference: Date): string {
  return dateStampFormatter.format(reference);
}

/** A day on the store's calendar; `month` runs from 1 to 12. */
export interface CalendarDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

/** Which instant of a day a date field stores: its first moment or its last. */
export type DayBoundary = 'start' | 'end';

const MS_PER_DAY = 86_400_000;
/** 15:00 UTC is midday in São Paulo, safely inside the same store day whatever the offset. */
const STORE_MIDDAY_UTC_HOUR = 15;

function storeMidday({ year, month, day }: CalendarDate): Date {
  return new Date(Date.UTC(year, month - 1, day, STORE_MIDDAY_UTC_HOUR));
}

/** The store's calendar day of an instant. */
export function toStoreCalendarDate(reference: Date): CalendarDate {
  const [year = 0, month = 0, day = 0] = formatStoreDateStamp(reference).split('-').map(Number);
  return { year, month, day };
}

/** The first (00:00:00.000) or last (23:59:59.999) instant of a store day, as ISO 8601. */
export function storeDayBoundaryIso(date: CalendarDate, boundary: DayBoundary): string {
  const startOfDay = startOfStoreDay(storeMidday(date));
  if (boundary === 'start') return startOfDay.toISOString();
  const startOfNextDay = startOfStoreDay(new Date(storeMidday(date).getTime() + MS_PER_DAY));
  return new Date(startOfNextDay.getTime() - 1).toISOString();
}

export function formatCalendarDate({ year, month, day }: CalendarDate): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(day)}/${pad(month)}/${String(year).padStart(4, '0')}`;
}

/** Date mask for inputs: keeps up to eight digits and places the slashes (DD/MM/AAAA). */
export function maskDateInput(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/');
}

/** Reads a complete DD/MM/AAAA date; null when incomplete or when the day does not exist. */
export function parseCalendarDate(text: string): CalendarDate | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!match) return null;
  const [day, month, year] = match.slice(1).map(Number) as [number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day));
  const isRealDay =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return isRealDay && year >= 1900 ? { year, month, day } : null;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function addDays(isoDate: string, days: number): string {
  const date = new Date(isoDate);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}

export function isWithinPeriod(
  reference: Date,
  startsAt: string | null,
  endsAt: string | null,
): boolean {
  if (startsAt && reference < new Date(startsAt)) return false;
  if (endsAt && reference > new Date(endsAt)) return false;
  return true;
}
