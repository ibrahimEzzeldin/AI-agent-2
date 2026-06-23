
"use client";

import * as React from "react";
import { Pie, PieChart, ResponsiveContainer, Tooltip, Legend, Cell, Label } from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart";

interface ConversationsStatusChartProps {
  data: {
    status: string;
    count: number;
    fill: string;
  }[];
}

const chartConfig = {
  count: {
    label: "Count",
  },
  pending: {
    label: "Pending",
    color: "hsl(var(--chart-1))",
  },
  responded: {
    label: "Responded",
    color: "hsl(var(--chart-2))",
  },
  closed: {
    label: "Closed",
    color: "hsl(var(--chart-3))",
  },
} satisfies ChartConfig;


export function ConversationsStatusChart({ data }: ConversationsStatusChartProps) {
  const totalConversations = React.useMemo(() => {
    return data.reduce((acc, curr) => acc + curr.count, 0)
  }, [data])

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
            data={data}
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
                        {totalConversations.toLocaleString()}
                      </tspan>
                      <tspan
                        x={viewBox.cx}
                        y={(viewBox.cy || 0) + 24}
                        className="fill-muted-foreground"
                      >
                        Conversations
                      </tspan>
                    </text>
                  )
                }
              }}
            />
            {data.map((entry) => (
              <Cell key={entry.status} fill={entry.fill} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}
