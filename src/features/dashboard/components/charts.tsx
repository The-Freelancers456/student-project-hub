"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface ChartPoint {
  label: string;
  count: number;
}

const axis = {
  tickLine: false,
  axisLine: false,
  tick: { fill: "var(--muted-foreground)", fontSize: 12 },
};

const tooltip = {
  cursor: { fill: "var(--muted)" },
  contentStyle: {
    background: "var(--popover)",
    border: "1px solid var(--border)",
    borderRadius: 8,
    fontSize: 12,
  },
  labelStyle: { color: "var(--foreground)" },
  itemStyle: { color: "var(--foreground)" },
};

/** The same numbers as text, for anyone who cannot use the picture. */
function DataTable({
  caption,
  heading,
  data,
}: {
  caption: string;
  heading: string;
  data: ChartPoint[];
}) {
  return (
    <details className="mt-2 text-xs">
      <summary className="w-fit cursor-pointer rounded-sm text-muted-foreground">
        View as table
      </summary>
      <table className="mt-2 w-full text-left">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th className="py-1 font-medium">{heading}</th>
            <th className="py-1 text-right font-medium">Tasks</th>
          </tr>
        </thead>
        <tbody>
          {data.map((point) => (
            <tr key={point.label} className="border-t">
              <td className="py-1">{point.label}</td>
              <td className="py-1 text-right tabular-nums">{point.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

export function StatusChart({ data }: { data: ChartPoint[] }) {
  return (
    <>
      <div className="h-52" aria-hidden>
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 320, height: 208 }}
        >
          <BarChart data={data} layout="vertical" margin={{ right: 28 }} accessibilityLayer={false}>
            <XAxis type="number" hide allowDecimals={false} />
            <YAxis type="category" dataKey="label" width={84} {...axis} />
            <Tooltip {...tooltip} />
            <Bar
              dataKey="count"
              name="Tasks"
              fill="var(--chart)"
              barSize={18}
              radius={[0, 4, 4, 0]}
            >
              <LabelList dataKey="count" position="right" fill="var(--foreground)" fontSize={12} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable caption="Tasks by status" heading="Status" data={data} />
    </>
  );
}

export function TrendChart({ data }: { data: ChartPoint[] }) {
  return (
    <>
      <div className="h-52" aria-hidden>
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 320, height: 208 }}
        >
          <BarChart data={data} margin={{ left: -28, top: 8 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="label" interval="preserveStartEnd" minTickGap={8} {...axis} />
            <YAxis allowDecimals={false} {...axis} />
            <Tooltip {...tooltip} labelFormatter={(label) => `Week from ${label}`} />
            <Bar
              dataKey="count"
              name="Completed"
              fill="var(--chart)"
              maxBarSize={24}
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable caption="Tasks completed per week" heading="Week from" data={data} />
    </>
  );
}
