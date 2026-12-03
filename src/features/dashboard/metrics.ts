import { dateKey, daysBetween, DAY_MS, formatDay } from "@/lib/time";

export const BOARD_STATUSES = [
  { status: "BACKLOG", label: "Backlog" },
  { status: "TODO", label: "To do" },
  { status: "IN_PROGRESS", label: "In progress" },
  { status: "IN_REVIEW", label: "In review" },
  { status: "DONE", label: "Done" },
] as const;

export interface StatusCount {
  status: string;
  count: number;
}

/** Every board status in a fixed order, including empty ones. Cancelled work is left out. */
export function statusBreakdown(groups: StatusCount[]) {
  return BOARD_STATUSES.map(({ status, label }) => ({
    label,
    count: groups.find((group) => group.status === status)?.count ?? 0,
  }));
}

export function progress(groups: StatusCount[]) {
  const breakdown = statusBreakdown(groups);
  const total = breakdown.reduce((sum, item) => sum + item.count, 0);
  const done = breakdown.at(-1)!.count;
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

export const TREND_WEEKS = 8;

/** Completions in consecutive seven-day windows, the last one ending today. */
export function weeklyCompletions(completed: Date[], now: Date, timeZone: string) {
  const today = dateKey(now, timeZone);
  const counts = Array<number>(TREND_WEEKS).fill(0);

  for (const date of completed) {
    const age = daysBetween(dateKey(date, timeZone), today);
    const week = TREND_WEEKS - 1 - Math.floor(age / 7);
    if (age >= 0 && week >= 0) counts[week]! += 1;
  }

  return counts.map((count, index) => {
    const start = new Date(Date.parse(today) - ((TREND_WEEKS - index) * 7 - 1) * DAY_MS);
    return { label: formatDay(start, "UTC"), count };
  });
}

/** The weeks of the month containing `today`, Monday first. Days outside it are null. */
export function monthGrid(today: string) {
  const [year, month] = today.split("-").map(Number) as [number, number];
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const lead = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const cells: Array<string | null> = [
    ...Array<null>(lead).fill(null),
    ...Array.from(
      { length: days },
      (_, i) => `${today.slice(0, 8)}${String(i + 1).padStart(2, "0")}`,
    ),
  ];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

export function dueLabel(due: string, today: string) {
  const days = daysBetween(today, due);
  if (days === 0) return "Due today";
  const amount = `${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"}`;
  return days > 0 ? `${amount} left` : `${amount} overdue`;
}

/** "IN_PROGRESS" to "In progress". */
export const humanise = (value: string) =>
  BOARD_STATUSES.find((item) => item.status === value)?.label ??
  value.charAt(0) + value.slice(1).toLowerCase().replaceAll("_", " ");
