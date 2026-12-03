import { PRIORITIES, TASK_STATUSES } from "./constants";

export interface TaskFilter {
  query: string;
  status: string;
  priority: string;
  assignee: string;
}

const oneOf = (value: string | undefined, allowed: readonly string[]) =>
  value && allowed.includes(value) ? value : "";

export function parseFilter(params: Record<string, string | undefined>): TaskFilter {
  return {
    query: (params.q ?? "").trim().slice(0, 100),
    status: oneOf(params.status, TASK_STATUSES),
    priority: oneOf(params.priority, PRIORITIES),
    assignee: (params.assignee ?? "").slice(0, 64),
  };
}

interface Filterable {
  title: string;
  status: string;
  priority: string;
  assignees: Array<{ userId: string }>;
}

export function applyFilter<T extends Filterable>(tasks: T[], filter: TaskFilter) {
  const query = filter.query.toLowerCase();
  return tasks.filter(
    (task) =>
      (!query || task.title.toLowerCase().includes(query)) &&
      (!filter.status || task.status === filter.status) &&
      (!filter.priority || task.priority === filter.priority) &&
      (!filter.assignee || task.assignees.some((item) => item.userId === filter.assignee)),
  );
}
