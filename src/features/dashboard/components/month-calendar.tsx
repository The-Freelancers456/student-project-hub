import { monthGrid } from "@/features/dashboard/metrics";
import { dateKey } from "@/lib/time";
import { cn } from "@/lib/utils";
import { Panel } from "./panel";

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

interface MonthCalendarProps {
  today: string;
  timeZone: string;
  eventDates: Date[];
  taskDueDates: Date[];
}

export function MonthCalendar({ today, timeZone, eventDates, taskDueDates }: MonthCalendarProps) {
  const events = new Set(eventDates.map((date) => dateKey(date, timeZone)));
  const due = new Set(taskDueDates.map((date) => dateKey(date, timeZone)));
  const month = new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(new Date(today));

  return (
    <Panel title="Calendar" description={month}>
      <table className="w-full table-fixed text-center text-xs">
        <caption className="sr-only">{month}</caption>
        <thead>
          <tr>
            {WEEKDAYS.map((day) => (
              <th
                key={day}
                scope="col"
                abbr={day}
                className="pb-2 font-medium text-muted-foreground"
              >
                {day.slice(0, 2)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthGrid(today).map((week, index) => (
            <tr key={index}>
              {week.map((day, column) => (
                <td key={day ?? `empty-${column}`} className="py-0.5">
                  {day && (
                    <span
                      aria-current={day === today ? "date" : undefined}
                      className={cn(
                        "mx-auto flex size-8 flex-col items-center justify-center rounded-lg",
                        day === today && "bg-primary font-semibold text-primary-foreground",
                      )}
                    >
                      {Number(day.slice(8))}
                      <span aria-hidden className="flex h-1 gap-0.5">
                        {events.has(day) && <span className="size-1 rounded-full bg-current" />}
                        {due.has(day) && (
                          <span className="size-1 rounded-xs border border-current" />
                        )}
                      </span>
                      <span className="sr-only">
                        {events.has(day) && ", has an event"}
                        {due.has(day) && ", has a task due"}
                      </span>
                    </span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 flex gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-1.5 rounded-full bg-current" /> Event
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-1.5 rounded-xs border border-current" /> Task due
        </span>
      </p>
    </Panel>
  );
}
