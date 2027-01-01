// ponytail: the same as in dockcalendar; it moves to @dockpost/components with the next SDK release.

/** Midnight, local time, on the day of `date`. */
export function startOfDay(date: Date): Date {
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  return day;
}

/** Calendar days, so a day across a daylight-saving change still starts at midnight. */
export function addDays(date: Date, days: number): Date {
  const moved = new Date(date);
  moved.setDate(moved.getDate() + days);
  return moved;
}

/** The Monday the week of `date` starts on. */
export function startOfWeek(date: Date): Date {
  const day = startOfDay(date);
  return addDays(day, -((day.getDay() + 6) % 7));
}

/** The first day of the month `months` after that of `date`. */
export const addMonths = (date: Date, months: number) => new Date(date.getFullYear(), date.getMonth() + months, 1);

/** The six weeks a month is drawn in, however many days it has. */
export function monthDays(date: Date): Date[] {
  const first = startOfWeek(addMonths(date, 0));
  return Array.from({ length: 42 }, (_, i) => addDays(first, i));
}

const pad = (n: number) => String(n).padStart(2, "0");

/** A local date as `2026-12-24`. */
export function isoDate(date: Date): string {
  return `${String(date.getFullYear()).padStart(4, "0")}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local midnight on a date such as `2026-12-24`. */
export function parseDate(text: string): Date {
  const [year = 0, month = 1, day = 1] = text.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/** A date such as `2026-12-24` as the language writes it in numbers, with its weekday. */
export const formatDay = (date: string, language: string) =>
  parseDate(date).toLocaleDateString(language, { weekday: "short", day: "numeric", month: "numeric", year: "numeric" });

/**
 * What someone typed for a day, as `2026-12-24`, in the order the language writes numbers; null
 * if it is none. Without a month it is one of `near`'s; without a year the closest to `near`.
 */
export function readDay(text: string, language: string, near: Date): string | null {
  const numbers = text.match(/\d+/g) ?? [];
  const order = new Intl.DateTimeFormat(language, { day: "numeric", month: "numeric", year: "numeric" })
    .formatToParts(near)
    .flatMap((p) => (p.type === "day" || p.type === "month" || p.type === "year" ? [p.type] : []));
  const parts =
    numbers.length === 1 ? ["day"] : numbers.length === 2 ? order.filter((p) => p !== "year") : numbers[0]?.length === 4 ? ["year", "month", "day"] : order;
  if (numbers.length < 1 || numbers.length > 3) return null;
  const get = (part: string) => (parts.includes(part) ? Number(numbers[parts.indexOf(part)]) : null);
  const day = get("day")!;
  const month = get("month") ?? near.getMonth() + 1;
  let year = get("year");
  if (year !== null && year < 100) year += 2000;
  if (year === null) {
    const distance = (y: number) => Math.abs(new Date(y, month - 1, day).getTime() - near.getTime());
    const now = near.getFullYear();
    year = [now, now + 1, now - 1].reduce((a, b) => (distance(b) < distance(a) ? b : a));
  }
  const date = new Date(year, month - 1, day);
  return year >= 1000 && year < 10_000 && date.getMonth() === month - 1 && date.getDate() === day ? isoDate(date) : null;
}

/**
 * The first day from `near` on that a message names: written in
 * numbers in the language's order, or with the month's name in this language or English.
 */
export function mentionedDay(text: string, language: string, near: Date): string | null {
  const months = new Map<string, number>();
  for (const tag of [language, "en"]) {
    for (let month = 0; month < 12; month++) {
      for (const style of ["long", "short"] as const) {
        // With a day, as some languages decline the month then.
        const parts = new Intl.DateTimeFormat(tag, { day: "numeric", month: style }).formatToParts(new Date(2000, month, 1));
        const name = parts.find((p) => p.type === "month")!.value.toLowerCase().replace(/\.$/, "");
        if (/^\p{L}{3,}$/u.test(name)) months.set(name, month);
      }
    }
  }
  const name = `(?<name>${[...months.keys()].sort((a, b) => b.length - a.length).join("|")})\\.?`;
  const year = "(?:,?\\s+(?:de\\s+)?(?<year>\\d{4}))?";
  const patterns = [
    "\\d{4}-\\d{2}-\\d{2}",
    // Without a year only as "24.12.": 1.5 and 3/4 are mostly something else.
    "\\d{1,2}([./])\\d{1,2}\\1(?:\\d{4}|\\d{2})|\\d{1,2}\\.\\d{1,2}\\.",
    `(?<day>\\d{1,2})(?:\\.|st|nd|rd|th|er)?\\s+(?:de\\s+|of\\s+)?${name}${year}`,
    `${name}\\s+(?<day>\\d{1,2})(?:st|nd|rd|th)?${year}`,
    "(?:\\d{4}\\s?[年년]\\s?)?\\d{1,2}\\s?[月월]\\s?\\d{1,2}\\s?[日일]",
  ];
  const today = isoDate(near);
  const found = patterns.flatMap((pattern) =>
    [...text.matchAll(new RegExp(`(?<![\\p{L}\\d.,/-])(?:${pattern})(?![\\p{L}\\d])`, "giu"))].flatMap((match) => {
      const { day, name, year } = match.groups ?? {};
      const month = name && months.get(name.toLowerCase())! + 1;
      const written = month ? [...(year ? [year] : []), month, day] : (match[0].match(/\d+/g) ?? []);
      // With a name or in East Asia the month comes first, which "en-US" and a leading year both say.
      const order = month || /[月월]/.test(match[0]) ? "en-US" : language;
      const date = readDay(written.join("/"), order, near);
      return date && date >= today ? [{ at: match.index, date }] : [];
    }),
  );
  const first = found.sort((a, b) => a.at - b.at)[0];
  return first?.date ?? null;
}
