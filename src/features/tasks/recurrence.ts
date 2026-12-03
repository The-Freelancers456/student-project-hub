import { DAY_MS } from "@/lib/time";
import type { Recurrence } from "./constants";

/** Stored as an iCalendar rule so richer schedules can be added later. */
export const toRule = (value: Recurrence) => (value === "NONE" ? null : `FREQ=${value}`);

export function fromRule(rule: string | null): Recurrence {
  const frequency = rule?.replace("FREQ=", "");
  return frequency === "DAILY" || frequency === "WEEKLY" || frequency === "MONTHLY"
    ? frequency
    : "NONE";
}

function addMonths(date: Date, months: number) {
  const result = new Date(date);
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
  ).getUTCDate();
  result.setUTCDate(Math.min(date.getUTCDate(), lastDay));
  return result;
}

/** The first date in the series that is after both the previous one and `after`. */
export function nextOccurrence(due: Date, recurrence: Exclude<Recurrence, "NONE">, after: Date) {
  for (let step = 1; ; step++) {
    const next =
      recurrence === "MONTHLY"
        ? addMonths(due, step)
        : new Date(due.getTime() + step * (recurrence === "DAILY" ? 1 : 7) * DAY_MS);
    if (next > after) return next;
  }
}
