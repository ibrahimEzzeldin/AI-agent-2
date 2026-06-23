
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Conversation } from '@/lib/types';
import { getConversionData, downloadConversionReport } from './actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Filter, Download, Loader2, BarChart3, PieChartIcon, Bot } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { BarChart, PieChart, Bar, Pie, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, Cell, CartesianGrid } from 'recharts';
import { ChartContainer, ChartTooltipContent } from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

interface MonthlyStats {
    month: string;
    totalChats: number;
    resolved: number;
    resolvedByAgent: number;
    resolvedByAI: number;
    raisedAsTicket: number;
}

const chartConfig = {
  totalChats: { label: "Total Chats", color: "hsl(var(--chart-2))" },
  resolvedByAgent: { label: "Resolved by Agent", color: "hsl(var(--chart-3))" },
  resolvedByAI: { label: "Resolved by AI", color: "hsl(var(--chart-1))" },
  raisedAsTicket: { label: "Tickets Raised", color: "hsl(var(--chart-4))" }
};

const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default function ConversionAnalyticsPage() {
    const [allConversations, setAllConversations] = useState<Conversation[]>([]);
    const [monthlyData, setMonthlyData] = useState<MonthlyStats[]>([]);
    const [availableYears, setAvailableYears] = useState<number[]>([]);
    const [selectedYear, setSelectedYear] = useState<string>('all');
    const [selectedMonth, setSelectedMonth] = useState<string>('all');
    const [isDownloading, setIsDownloading] = useState(false);
    const [chartType, setChartType] = useState<'bar' | 'pie'>('bar');
    const [analysis, setAnalysis] = useState<string>("");
    const [isAnalysisLoading, setIsAnalysisLoading] = useState(true);
    const { toast } = useToast();
    const [includeAnalysis, setIncludeAnalysis] = useState(true);
    
    useEffect(() => {
        async function initialLoad() {
            const conversations = await getConversionData();
            setAllConversations(conversations);

            const years = new Set(conversations.map(c => new Date(c.messages[0].timestamp).getFullYear()));
            setAvailableYears(Array.from(years).sort((a, b) => b - a));
        }
        initialLoad();
    }, []);

    const generateAnalysis = useCallback(async () => {
        setIsAnalysisLoading(true);
        try {
            const result = await downloadConversionReport({ format: 'csv', includeAnalysis: true }); // lightweight format
            setAnalysis(result.analysisText);
        } catch (error) {
            console.error("Failed to generate analysis:", error);
            setAnalysis("Could not generate analysis at this time.");
        } finally {
            setIsAnalysisLoading(false);
        }
    }, []);

    useEffect(() => {
        if (allConversations.length > 0) {
            processData(allConversations, selectedYear, selectedMonth);
            generateAnalysis();
        }
    }, [allConversations, selectedYear, selectedMonth, generateAnalysis]);


    const processData = (conversations: Conversation[], year: string, month: string) => {
        const statsByMonth: Record<string, Omit<MonthlyStats, 'month'>> = {};

        const filteredConversations = conversations.filter(convo => {
            const convoDate = new Date(convo.messages[0].timestamp);
            const convoYear = convoDate.getFullYear();
            const convoMonth = convoDate.getMonth(); // 0-11
            
            const yearMatch = year === 'all' || convoYear === parseInt(year);
            const monthMatch = month === 'all' || convoMonth === parseInt(month);

            return yearMatch && monthMatch;
        });

        filteredConversations.forEach(convo => {
            const convoDate = new Date(convo.messages[0].timestamp);
            const monthName = monthNames[convoDate.getMonth()];

            if (!statsByMonth[monthName]) {
                statsByMonth[monthName] = { totalChats: 0, resolved: 0, resolvedByAgent: 0, resolvedByAI: 0, raisedAsTicket: 0 };
            }

            statsByMonth[monthName].totalChats++;
            if (convo.status === 'closed') {
                statsByMonth[monthName].resolved++;
                // This is a mock logic. In a real scenario, you'd have a flag on the conversation.
                if (Math.random() > 0.7) { 
                    statsByMonth[monthName].resolvedByAI++;
                } else {
                    statsByMonth[monthName].resolvedByAgent++;
                }
            }
            if (convo.raisedAsTicket) {
                statsByMonth[monthName].raisedAsTicket++;
            }
        });
        
        const formattedData = monthNames
            .map(monthName => ({
                month: monthName,
                ...(statsByMonth[monthName] || { totalChats: 0, resolved: 0, resolvedByAgent: 0, resolvedByAI: 0, raisedAsTicket: 0 })
            }))
            .filter(data => data.totalChats > 0);
        
        setMonthlyData(formattedData);
    }
    
    const handleFilter = () => {
        processData(allConversations, selectedYear, selectedMonth);
    }
    
    const handleDownload = async (format: 'pdf' | 'xls' | 'csv') => {
        setIsDownloading(true);
        try {
          const { fileContent, fileName } = await downloadConversionReport({ format, includeAnalysis });
          let mimeType = '';
          switch (format) {
            case 'pdf':
              mimeType = 'application/pdf';
              break;
            case 'xls':
              mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
              break;
            case 'csv':
              mimeType = 'text/csv';
              break;
          }
    
          const byteCharacters = atob(fileContent);
          const byteNumbers = new Array(byteCharacters.length);
          for (let i = 0; i < byteCharacters.length; i++) {
              byteNumbers[i] = byteCharacters.charCodeAt(i);
          }
          const byteArray = new Uint8Array(byteNumbers);
          const blob = new Blob([byteArray], { type: mimeType });

          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          a.remove();
        } catch (error) {
          console.error("Download failed", error);
           toast({
            title: "Download Failed",
            description: "Could not generate the report. Please try again later.",
            variant: "destructive",
          });
        }
        setIsDownloading(false);
      }


    const formatPercentage = (value: number, total: number) => {
        if (total === 0) return '0.00%';
        return `${((value / total) * 100).toFixed(2)}%`;
    }
    
    const totalChats = monthlyData.reduce((acc, data) => acc + data.totalChats, 0);
    const totalResolved = monthlyData.reduce((acc, data) => acc + data.resolved, 0);
    const totalResolvedByAgent = monthlyData.reduce((acc, data) => acc + data.resolvedByAgent, 0);
    const totalResolvedByAI = monthlyData.reduce((acc, data) => acc + data.resolvedByAI, 0);
    const totalRaisedAsTicket = monthlyData.reduce((acc, data) => acc + data.raisedAsTicket, 0);
    
    const pieChartData = useMemo(() => ([
        { name: 'Resolved by Agent', value: totalResolvedByAgent, fill: 'hsl(var(--chart-3))' },
        { name: 'Resolved by AI', value: totalResolvedByAI, fill: 'hsl(var(--chart-1))' },
        { name: 'Tickets Raised', value: totalRaisedAsTicket, fill: 'hsl(var(--chart-4))' },
        { name: 'Unresolved', value: totalChats - totalResolved - totalRaisedAsTicket, fill: 'hsl(var(--chart-5))' },
    ]), [totalResolvedByAgent, totalResolvedByAI, totalRaisedAsTicket, totalChats, totalResolved]);

    const BarChartComponent = () => (
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={monthlyData} accessibilityLayer>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" tickLine={false} axisLine={false} stroke="hsl(var(--muted-foreground))" fontSize={12} />
          <YAxis tickLine={false} axisLine={false} stroke="hsl(var(--muted-foreground))" fontSize={12} />
          <Tooltip content={<ChartTooltipContent />} />
          <Legend />
          <Bar dataKey="totalChats" fill="hsl(var(--chart-2))" name="Total Chats" radius={4} />
          <Bar dataKey="resolvedByAgent" stackId="resolved" fill="hsl(var(--chart-3))" name="Resolved by Agent" radius={4} />
          <Bar dataKey="resolvedByAI" stackId="resolved" fill="hsl(var(--chart-1))" name="Resolved by AI" radius={4} />
          <Bar dataKey="raisedAsTicket" fill="hsl(var(--chart-4))" name="Tickets Raised" radius={4} />
        </BarChart>
      </ResponsiveContainer>
    );
    
    const PieChartComponent = () => (
        <ResponsiveContainer width="100%" height={250}>
            <PieChart>
                <Tooltip content={<ChartTooltipContent />} />
                <Legend />
                <Pie data={pieChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                    {pieChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                </Pie>
            </PieChart>
        </ResponsiveContainer>
    );

    const renderChart = () => {
        if (chartType === 'bar') {
            return <ChartContainer config={chartConfig} className="w-full h-[250px]"><BarChartComponent /></ChartContainer>;
        }
        return <ChartContainer config={chartConfig} className="w-full h-[250px]"><PieChartComponent /></ChartContainer>;
    };

    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">Conversion Analytics Report</h2>
                <div className="flex items-center gap-4">
                    <div className="flex items-center space-x-2">
                        <Checkbox id="include-analysis" checked={includeAnalysis} onCheckedChange={(checked) => setIncludeAnalysis(checked as boolean)} />
                        <Label htmlFor="include-analysis" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                            Include AI Analysis
                        </Label>
                    </div>
                     <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button disabled={isDownloading}>
                                {isDownloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                                Download Report
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                            <DropdownMenuItem onClick={() => handleDownload('pdf')}>PDF</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDownload('xls')}>XLS</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDownload('csv')}>CSV</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>
             <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Bot className="mr-2 h-5 w-5" />
                    AI-Generated Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {isAnalysisLoading ? (
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-3/4" />
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">{analysis}</p>
                  )}
                </CardContent>
              </Card>
            
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle>Chat Data Visualization</CardTitle>
                            <CardDescription>Visual summary of chat metrics. Switch between views.</CardDescription>
                        </div>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline">
                                    {chartType === 'bar' ? <BarChart3 className="mr-2 h-4 w-4" /> : <PieChartIcon className="mr-2 h-4 w-4" />}
                                    <span>{chartType === 'bar' ? 'Bar Chart' : 'Pie Chart'}</span>
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                                <DropdownMenuItem onClick={() => setChartType('bar')}>Bar Chart</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => setChartType('pie')}>Pie Chart</DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </CardHeader>
                <CardContent>
                    {renderChart()}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Monthly Chat Report</CardTitle>
                    <CardDescription>A detailed breakdown of chat and resolution metrics by month.</CardDescription>
                     <div className="flex items-center gap-4 pt-4">
                        <Select value={selectedYear} onValueChange={setSelectedYear}>
                            <SelectTrigger className="w-[180px]">
                                <SelectValue placeholder="Select Year" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Years</SelectItem>
                                {availableYears.map(year => (
                                    <SelectItem key={year} value={String(year)}>{year}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                            <SelectTrigger className="w-[180px]">
                                <SelectValue placeholder="Select Month" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Months</SelectItem>
                                {monthNames.map((name, index) => (
                                    <SelectItem key={name} value={String(index)}>{name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Button onClick={handleFilter}><Filter className="mr-2 h-4 w-4"/>Filter</Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted">
                                <TableHead rowSpan={2} className="align-middle text-center border">Month</TableHead>
                                <TableHead rowSpan={2} className="align-middle text-center border">Total Chat</TableHead>
                                <TableHead colSpan={2} className="text-center border">Conversation Resolved</TableHead>
                                <TableHead colSpan={2} className="text-center border">Resolved by AI Bot</TableHead>
                                <TableHead colSpan={2} className="text-center border">Resolved by Agent</TableHead>
                                <TableHead colSpan={2} className="text-center border">Tickets Raised</TableHead>
                            </TableRow>
                            <TableRow className="bg-muted">
                                <TableHead className="text-center border">Actual</TableHead>
                                <TableHead className="text-center border">%</TableHead>
                                <TableHead className="text-center border">Actual</TableHead>
                                <TableHead className="text-center border">%</TableHead>
                                <TableHead className="text-center border">Actual</TableHead>
                                <TableHead className="text-center border">%</TableHead>
                                <TableHead className="text-center border">Actual</TableHead>
                                <TableHead className="text-center border">%</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {monthlyData.length > 0 ? monthlyData.map(data => (
                                <TableRow key={data.month}>
                                    <TableCell className="font-medium border">{data.month}</TableCell>
                                    <TableCell className="text-center border">{data.totalChats}</TableCell>
                                    <TableCell className="text-center border">{data.resolved}</TableCell>
                                    <TableCell className="text-center border">{formatPercentage(data.resolved, data.totalChats)}</TableCell>
                                    <TableCell className="text-center border">{data.resolvedByAI}</TableCell>
                                    <TableCell className="text-center border">{formatPercentage(data.resolvedByAI, data.totalChats)}</TableCell>
                                    <TableCell className="text-center border">{data.resolvedByAgent}</TableCell>
                                    <TableCell className="text-center border">{formatPercentage(data.resolvedByAgent, data.totalChats)}</TableCell>
                                    <TableCell className="text-center border">{data.raisedAsTicket}</TableCell>
                                    <TableCell className="text-center border">{formatPercentage(data.raisedAsTicket, data.totalChats)}</TableCell>
                                </TableRow>
                            )) : (
                                <TableRow>
                                    <TableCell colSpan={11} className="text-center h-24">No data available for the selected period.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                         <TableFooter>
                            <TableRow className="font-bold bg-muted/50">
                                <TableCell className="border">Total</TableCell>
                                <TableCell className="text-center border">{totalChats}</TableCell>
                                <TableCell className="text-center border">{totalResolved}</TableCell>
                                <TableCell className="text-center border">{formatPercentage(totalResolved, totalChats)}</TableCell>
                                <TableCell className="text-center border">{totalResolvedByAI}</TableCell>
                                <TableCell className="text-center border">{formatPercentage(totalResolvedByAI, totalChats)}</TableCell>
                                <TableCell className="text-center border">{totalResolvedByAgent}</TableCell>
                                <TableCell className="text-center border">{formatPercentage(totalResolvedByAgent, totalChats)}</TableCell>
                                <TableCell className="text-center border">{totalRaisedAsTicket}</TableCell>
                                <TableCell className="text-center border">{formatPercentage(totalRaisedAsTicket, totalChats)}</TableCell>
                            </TableRow>
                        </TableFooter>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}

    