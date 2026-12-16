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
