
'use client';

import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, Label } from 'recharts';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltipContent,
} from "@/components/ui/chart";

interface CsatChartProps {
  data: {
    rating: string;
    count: number;
    fill: string;
  }[];
}

const chartConfig = {
  count: {
    label: "Count",
  },
} satisfies ChartConfig;

const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const total = payload[0].payload.total;
       const percentage = total > 0 ? ((data.count / total) * 100).toFixed(0) : 0;
      return (
        <div className="p-2 text-sm bg-background/80 border rounded-md shadow-lg">
            <p className="font-bold">{`${data.rating}`}</p>
            <p className="">{`Count: ${data.count} (${percentage}%)`}</p>
        </div>
      );
    }
  
    return null;
};

export function CsatChart({ data }: CsatChartProps) {
    const total = data.reduce((acc, curr) => acc + curr.count, 0);

    const chartDataWithTotal = data.map(d => ({...d, total}));

  return (
    <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
        <ResponsiveContainer width="100%" height={200}>
            <PieChart>
                 <Tooltip
                    cursor={{ fill: "transparent" }}
                    content={<CustomTooltip />}
                />
                <Pie
                    data={chartDataWithTotal}
                    dataKey="count"
                    nameKey="rating"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    innerRadius={60}
                    paddingAngle={2}
                >
                    {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                    <Label
                        value={total}
                        position="center"
                        fill="hsl(var(--foreground))"
                        className="text-3xl font-bold"
                        dy={0}
                    />
                    <Label
                        value="Total"
                        position="center"
                        fill="hsl(var(--muted-foreground))"
                        className="text-sm"
                        dy={20}
                    />
                </Pie>
            </PieChart>
        </ResponsiveContainer>
     </ChartContainer>
  );
}
