import { label } from "@/features/projects/labels";
import type { TaskSummary } from "@/features/tasks/server/task-repository";
import { formatDay } from "@/lib/time";

export const isOverdue = (task: { status: string; dueDate: Date | null }, now: Date) =>
  !!task.dueDate && task.dueDate < now && task.status !== "DONE" && task.status !== "CANCELLED";

/** The one-line summary shown under a task title. */
export function describeTask(task: TaskSummary, timeZone: string, now: Date) {
  const done = task.checklist.filter((item) => item.isDone).length;
  return [
    `#${task.number}`,
    task.priority !== "NONE" && label(task.priority),
    task.dueDate &&
      `${isOverdue(task, now) ? "Overdue" : "Due"} ${formatDay(task.dueDate, timeZone)}`,
    task.recurrenceRule && "Repeats",
    task.checklist.length > 0 && `Checklist ${done}/${task.checklist.length}`,
    task._count.comments > 0 &&
      `${task._count.comments} comment${task._count.comments === 1 ? "" : "s"}`,
    task.assignees.map((item) => item.user.name).join(", "),
  ]
    .filter(Boolean)
    .join(" · ");
}
