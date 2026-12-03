import { BOARD_STATUSES } from "@/features/dashboard/metrics";

export const TASK_STATUSES = [
  "BACKLOG",
  "TODO",
  "IN_PROGRESS",
  "IN_REVIEW",
  "DONE",
  "CANCELLED",
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const PRIORITIES = ["NONE", "LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const RECURRENCES = ["NONE", "DAILY", "WEEKLY", "MONTHLY"] as const;
export type Recurrence = (typeof RECURRENCES)[number];

/** Cancelled work is not a column on the board; it stays visible in the list. */
export const BOARD_COLUMNS = BOARD_STATUSES;

export const VIEWS = ["board", "list", "calendar", "timeline"] as const;
export type View = (typeof VIEWS)[number];
