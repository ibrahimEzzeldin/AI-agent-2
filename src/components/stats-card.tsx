import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  description: string;
  isActive?: boolean;
}

export function StatsCard({
  title,
  value,
  icon: Icon,
  description,
  isActive = false,
}: StatsCardProps) {
  return (
    <Card className={cn("transition-all duration-300 hover:scale-105 hover:shadow-lg", isActive && "ring-2 ring-primary shadow-lg")}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}
