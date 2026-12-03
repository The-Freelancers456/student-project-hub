import { Section } from "./section";

const stats = [
  { label: "Progress", value: "62%" },
  { label: "Open tasks", value: "14" },
  { label: "Days left", value: "38" },
];

const columns = [
  { title: "To do", cards: ["Write test plan", "Review ER diagram"] },
  { title: "In progress", cards: ["Build login screens", "Draft chapter 3"] },
  { title: "Done", cards: ["Problem statement", "Literature survey"] },
];

export function DashboardPreview() {
  return (
    <Section
      id="preview"
      title="A clear view of where you stand"
      description="This is a design preview with sample data. The project dashboard is not released yet."
    >
      <div
        role="img"
        aria-label="Design preview of a project dashboard showing progress figures and a task board with sample data"
        className="rounded-3xl glass p-3 sm:p-6"
      >
        <div aria-hidden className="space-y-4">
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-xl border bg-popover p-3 sm:p-4">
                <p className="text-xs text-muted-foreground">{stat.label}</p>
                <p className="text-xl font-semibold sm:text-3xl">{stat.value}</p>
              </div>
            ))}
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full w-[62%] rounded-full bg-primary" />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {columns.map((column) => (
              <div key={column.title} className="space-y-2 rounded-xl bg-muted p-3">
                <p className="text-xs font-semibold">{column.title}</p>
                {column.cards.map((card) => (
                  <p key={card} className="rounded-lg border bg-popover p-3 text-sm">
                    {card}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}
