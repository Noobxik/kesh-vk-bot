const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function dateForWeekday(weekStart: string, weekday: number): string {
  const monday = parseIsoDate(weekStart);
  if (monday.getUTCDay() !== 1) {
    throw new Error(`weekStart must be a Monday: ${weekStart}`);
  }
  if (!Number.isInteger(weekday) || weekday < 1 || weekday > 7) {
    throw new Error('weekday must be an integer from 1 through 7.');
  }

  monday.setUTCDate(monday.getUTCDate() + weekday - 1);
  return formatUtcDate(monday);
}

export function weekStartForDate(date: string): string {
  const parsed = parseIsoDate(date);
  const day = parsed.getUTCDay();
  const daysSinceMonday = day === 0 ? 6 : day - 1;
  parsed.setUTCDate(parsed.getUTCDate() - daysSinceMonday);
  return formatUtcDate(parsed);
}

export function toUtcDate(date: string): Date {
  return parseIsoDate(date);
}

export function formatUtcDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function parseIsoDate(value: string): Date {
  const match = ISO_DATE.exec(value);
  if (!match) {
    throw new Error(`Date must use YYYY-MM-DD format: ${value}`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1000 || year > 9999) {
    throw new Error(`Date year is out of range: ${value}`);
  }

  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year
    || parsed.getUTCMonth() !== month - 1
    || parsed.getUTCDate() !== day
  ) {
    throw new Error(`Invalid calendar date: ${value}`);
  }
  return parsed;
}
