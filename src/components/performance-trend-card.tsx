import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { TrendingUp, Clock, CheckCircle } from "lucide-react";

interface PerformanceTrendCardProps {
    firstResponseTime: string;
    resolutionTime: string;
    waitTime: string;
}

export function PerformanceTrendCard({ firstResponseTime, resolutionTime, waitTime }: PerformanceTrendCardProps) {
    return (
         <Card className="col-span-4">
              <CardHeader>
                <CardTitle className="flex items-center">
                    <TrendingUp className="mr-2 h-5 w-5 text-muted-foreground" />
                    Chat Performance Trends
                </CardTitle>
                <CardDescription>
                    Key metrics on chat performance.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex flex-col items-center justify-center p-4 border rounded-lg">
                    <CheckCircle className="h-8 w-8 text-green-500 mb-2" />
                    <p className="text-2xl font-bold">{firstResponseTime}</p>
                    <p className="text-sm text-muted-foreground">First Response Time</p>
                </div>
                 <div className="flex flex-col items-center justify-center p-4 border rounded-lg">
                    <Clock className="h-8 w-8 text-blue-500 mb-2" />
                    <p className="text-2xl font-bold">{resolutionTime}</p>
                    <p className="text-sm text-muted-foreground">Resolution Time</p>
                </div>
                 <div className="flex flex-col items-center justify-center p-4 border rounded-lg">
                    <Clock className="h-8 w-8 text-yellow-500 mb-2" />
                    <p className="text-2xl font-bold">{waitTime}</p>
                    <p className="text-sm text-muted-foreground">Wait Time</p>
                </div>
              </CardContent>
          </Card>
    )
}
