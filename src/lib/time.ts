export const TIME_ZONE_COOKIE = "sph_tz";
export const DAY_MS = 24 * 60 * 60 * 1000;

/** Accepts only zones the runtime knows, since the value comes from a cookie. */
export function resolveTimeZone(value: string | undefined) {
  if (!value) return "UTC";
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone: value }).resolvedOptions().timeZone;
  } catch {
    return "UTC";
  }
}

/** The calendar day of an instant in a time zone, as YYYY-MM-DD. */
export function dateKey(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** The instant of a wall-clock time on a calendar day in a time zone. */
export function zonedTime(day: string, time: string, timeZone: string) {
  const wall = Date.parse(`${day}T${time}Z`);
  const offset = (instant: number) => {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(instant));
    const get = (type: string) => parts.find((part) => part.type === type)!.value;
    const shown = `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}:${get("second")}Z`;
    return Date.parse(shown) - instant;
  };
  // Applied twice so a daylight-saving change between the guesses is respected.
  return new Date(wall - offset(wall - offset(wall)));
}

/** Whole days from one YYYY-MM-DD key to another. */
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);

export const formatDay = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone, day: "numeric", month: "short" }).format(date);

/** For date-only columns and other places where the year matters. */
export const formatDate = (date: Date, timeZone = "UTC") =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);

/** A date-only column as the value of `<input type="date">`. */
export const toDateInput = (date: Date | null) => date?.toISOString().slice(0, 10) ?? "";

export const formatDayTime = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
