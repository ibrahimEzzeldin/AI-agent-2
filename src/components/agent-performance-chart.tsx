
"use client";

import * as React from "react"
import { Pie, PieChart, ResponsiveContainer, Tooltip, Legend, Cell, Label } from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltipContent,
  ChartLegendContent,
} from "@/components/ui/chart";

const agentData = [
  { agent: "Agent A", resolved: 18, pending: 12 },
  { agent: "Agent B", resolved: 25, pending: 8 },
  { agent: "Agent C", resolved: 15, pending: 5 },
  { agent: "Agent D", resolved: 22, pending: 10 },
  { agent: "Agent E", resolved: 19, pending: 15 },
]

const chartConfig = {
  resolved: {
    label: "Resolved",
    color: "hsl(var(--chart-2))",
  },
  pending: {
    label: "Pending",
    color: "hsl(var(--chart-1))",
  },
} satisfies ChartConfig;


export function AgentPerformanceChart() {
    const totalResolved = React.useMemo(() => {
        return agentData.reduce((acc, curr) => acc + curr.resolved, 0)
    }, []);

    const totalPending = React.useMemo(() => {
        return agentData.reduce((acc, curr) => acc + curr.pending, 0)
    }, []);

    const chartData = [
        { status: 'resolved', count: totalResolved, fill: 'var(--color-resolved)' },
        { status: 'pending', count: totalPending, fill: 'var(--color-pending)' }
    ];

    const totalTasks = totalResolved + totalPending;

  return (
    <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
      <ResponsiveContainer width="100%" height={250}>
        <PieChart>
           <Tooltip
            cursor={{ fill: "transparent" }}
            content={<ChartTooltipContent hideLabel />}
          />
           <Legend content={<ChartLegendContent nameKey="status" />} />
           <Pie
            data={chartData}
            dataKey="count"
            nameKey="status"
            innerRadius={60}
            strokeWidth={5}
           >
                <Label
                    content={({ viewBox }) => {
                        if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                        return (
                            <text
                            x={viewBox.cx}
                            y={viewBox.cy}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            >
                            <tspan
                                x={viewBox.cx}
                                y={viewBox.cy}
                                className="fill-foreground text-3xl font-bold"
                            >
                                {totalTasks.toLocaleString()}
                            </tspan>
                            <tspan
                                x={viewBox.cx}
                                y={(viewBox.cy || 0) + 24}
                                className="fill-muted-foreground"
                            >
                                Total Tasks
                            </tspan>
                            </text>
                        )
                        }
                    }}
                />
                 {chartData.map((entry) => (
                    <Cell key={entry.status} fill={entry.fill} />
                ))}
            </Pie>
        </PieChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}
