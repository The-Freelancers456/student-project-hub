import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { label } from "@/features/projects/labels";
import { PRIORITIES, TASK_STATUSES, VIEWS, type View } from "@/features/tasks/constants";
import type { TaskFilter } from "@/features/tasks/filters";
import { cn } from "@/lib/utils";
import type { Option } from "./task-form";

export function filterHref(base: string, view: View, filter: TaskFilter, month?: string) {
  const params = new URLSearchParams({ view });
  const values = { q: filter.query, status: filter.status, priority: filter.priority };
  for (const [key, value] of Object.entries({ ...values, assignee: filter.assignee, month })) {
    if (value) params.set(key, value);
  }
  return `${base}?${params}`;
}

/** A plain GET form, so filtered views can be bookmarked and shared. */
export function Toolbar({
  base,
  view,
  filter,
  members,
}: {
  base: string;
  view: View;
  filter: TaskFilter;
  members: Option[];
}) {
  const selects = [
    { name: "status", all: "Any status", value: filter.status, options: TASK_STATUSES },
    { name: "priority", all: "Any priority", value: filter.priority, options: PRIORITIES },
  ];
  return (
    <div className="space-y-3">
      <nav aria-label="Task views" className="flex w-fit gap-1 rounded-xl border p-1">
        {VIEWS.map((item) => (
          <Link
            key={item}
            href={filterHref(base, item, filter)}
            aria-current={item === view ? "page" : undefined}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm capitalize",
              item === view ? "bg-primary text-primary-foreground" : "hover:bg-muted",
            )}
          >
            {item}
          </Link>
        ))}
      </nav>
      <form
        key={JSON.stringify(filter)}
        action={base}
        className="grid grid-cols-2 gap-2 md:flex md:flex-wrap"
      >
        <input type="hidden" name="view" value={view} />
        <Input
          name="q"
          defaultValue={filter.query}
          placeholder="Search tasks"
          aria-label="Search tasks"
          className="col-span-2 md:w-52"
        />
        {selects.map((select) => (
          <Select
            key={select.name}
            name={select.name}
            defaultValue={select.value}
            aria-label={`Filter by ${select.name}`}
            className="md:w-36"
          >
            <option value="">{select.all}</option>
            {select.options.map((option) => (
              <option key={option} value={option}>
                {label(option)}
              </option>
            ))}
          </Select>
        ))}
        <Select
          name="assignee"
          defaultValue={filter.assignee}
          aria-label="Filter by assignee"
          className="md:w-40"
        >
          <option value="">Anyone</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </Select>
        <Button type="submit" variant="outline">
          Apply
        </Button>
      </form>
    </div>
  );
}
