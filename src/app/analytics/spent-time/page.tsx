
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { getSpentTimeData, downloadSpentTimeReport } from './actions';
import type { RoleData } from './actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { DateRange } from 'react-day-picker';
import { addDays, format } from 'date-fns';
import { Filter, Download, Loader2, Calendar as CalendarIcon, ChevronDown, Bot } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { ChartContainer, ChartTooltipContent } from '@/components/ui/chart';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

const chartConfig = {
  timeSpentByAgent: {
    label: "Agent Time (min)",
    color: "hsl(var(--chart-1))",
  },
  timeSpentByBot: {
    label: "Bot Time (min)",
    color: "hsl(var(--chart-2))",
  },
};

const allOrgs = ["UAE Private", "Athena", "MOE", "UAE Indian Schools", "Morocco"];
const allSchools = ["Horizon High", "Northwood Academy", "Sunrise International", "Global Edu", "District Office"];

export default function SpentTimeAnalyticsPage() {
  const [allData, setAllData] = useState<RoleData[]>([]);
  const [filteredData, setFilteredData] = useState<RoleData[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();

  const [date, setDate] = useState<DateRange | undefined>({
    from: new Date(2024, 0, 1),
    to: new Date(),
  });
  const [selectedOrgs, setSelectedOrgs] = useState<string[]>([]);
  const [selectedSchools, setSelectedSchools] = useState<string[]>([]);
  const [analysis, setAnalysis] = useState<string>("");
  const [isAnalysisLoading, setIsAnalysisLoading] = useState(true);
  const [includeAnalysis, setIncludeAnalysis] = useState(true);

  const generateAnalysis = useCallback(async () => {
    setIsAnalysisLoading(true);
    setAnalysis("");
    try {
        const result = await downloadSpentTimeReport({ format: 'csv', includeAnalysis: true });
        setAnalysis(result.analysisText);
    } catch (error) {
        console.error("Failed to generate analysis", error);
        setAnalysis("Could not generate analysis at this time.");
    } finally {
        setIsAnalysisLoading(false);
    }
  }, []);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const result = await getSpentTimeData();
      setAllData(result);
      setFilteredData(result);
      setLoading(false);
      generateAnalysis();
    }
    fetchData();
  }, [generateAnalysis]);
  
  const handleFilter = () => {
    // NOTE: This is a mock filter implementation as we don't have date/org/school data per role.
    // In a real application, you would re-fetch data from the server with filter parameters.
    let data = [...allData];

    // This randomization simulates data changing based on filters.
    data = data.map(item => ({
        ...item,
        conversationsByAgent: Math.round(item.conversationsByAgent * (Math.random() * 0.4 + 0.8)),
        conversationsByBot: Math.round(item.conversationsByBot * (Math.random() * 0.4 + 0.8)),
        timeSpentByAgent: Math.round(item.timeSpentByAgent * (Math.random() * 0.4 + 0.8)),
        timeSpentByBot: Math.round(item.timeSpentByBot * (Math.random() * 0.4 + 0.8)),
    })).sort(() => Math.random() - 0.5);

    setFilteredData(data);
    
    toast({
        title: "Filters Applied",
        description: "The data has been updated based on your selections."
    });
  };

  const handleDownload = async (format: 'pdf' | 'xls' | 'csv') => {
    setIsDownloading(true);
    try {
      // Note: The downloaded report will contain all data, not the filtered mock data.
      const { fileContent, fileName } = await downloadSpentTimeReport({ format, includeAnalysis });
      let mimeType = '';
      switch (format) {
        case 'pdf': mimeType = 'application/pdf'; break;
        case 'xls': mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'; break;
        case 'csv': mimeType = 'text/csv'; break;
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

  const totals = useMemo(() => {
    return filteredData.reduce(
      (acc, curr) => {
        acc.conversationsByAgent += curr.conversationsByAgent;
        acc.conversationsByBot += curr.conversationsByBot;
        acc.timeSpentByAgent += curr.timeSpentByAgent;
        acc.timeSpentByBot += curr.timeSpentByBot;
        return acc;
      },
      {
        conversationsByAgent: 0,
        conversationsByBot: 0,
        timeSpentByAgent: 0,
        timeSpentByBot: 0,
      }
    );
  }, [filteredData]);

  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return `${hours > 0 ? `${hours}h ` : ''}${mins}m`;
  };

  const calculateAverage = (totalTime: number, totalConvos: number) => {
    if (totalConvos === 0) return 0;
    return totalTime / totalConvos;
  };
  
  const onOrgSelect = (org: string) => {
    setSelectedOrgs(prev => 
        prev.includes(org) 
        ? prev.filter(o => o !== org) 
        : [...prev, org]
    );
  }

  const onSchoolSelect = (school: string) => {
      setSelectedSchools(prev => 
          prev.includes(school)
          ? prev.filter(s => s !== school)
          : [...prev, school]
      );
  }
  
  if (loading) {
    return (
      <div className="flex-1 space-y-4 p-8 pt-6">
        <div className="flex items-center justify-between space-y-2">
          <h2 className="text-3xl font-bold tracking-tight">Spent Time Analytics</h2>
        </div>
        <Card>
            <CardHeader>
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-4 w-3/4" />
            </CardHeader>
            <CardContent>
                <div className="space-y-2">
                    {[...Array(6)].map((_, i) => (
                        <Skeleton key={i} className="h-10 w-full" />
                    ))}
                </div>
            </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Spent Time Analytics</h2>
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
          <CardTitle>Time Spent by Role</CardTitle>
          <CardDescription>
            Comparison of time spent by agents and bots for different user roles.
          </CardDescription>
        </CardHeader>
        <CardContent>
            <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={filteredData}>
                   <CartesianGrid vertical={false} />
                  <XAxis dataKey="role" tickLine={false} axisLine={false} />
                  <YAxis unit="m" />
                  <Tooltip content={<ChartTooltipContent formatter={(value) => `${formatTime(value as number)}`} />} />
                  <Legend />
                  <Bar dataKey="timeSpentByAgent" fill="var(--color-timeSpentByAgent)" radius={4} name="Agent Time" />
                  <Bar dataKey="timeSpentByBot" fill="var(--color-timeSpentByBot)" radius={4} name="Bot Time" />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Detailed Report</CardTitle>
          <CardDescription>
            A breakdown of conversations and time spent by role.
          </CardDescription>
           <div className="flex items-center gap-4 pt-4">
                <Popover>
                    <PopoverTrigger asChild>
                    <Button
                        id="date"
                        variant={"outline"}
                        className="w-[260px] justify-start text-left font-normal"
                    >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date?.from ? (
                        date.to ? (
                            <>
                            {format(date.from, "LLL dd, y")} -{" "}
                            {format(date.to, "LLL dd, y")}
                            </>
                        ) : (
                            format(date.from, "LLL dd, y")
                        )
                        ) : (
                        <span>Pick a date</span>
                        )}
                    </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                        initialFocus
                        mode="range"
                        defaultMonth={date?.from}
                        selected={date}
                        onSelect={setDate}
                        numberOfMonths={2}
                    />
                    </PopoverContent>
                </Popover>

               <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                       <Button variant="outline" className="w-[180px] justify-between">
                          <span>{selectedOrgs.length > 0 ? `${selectedOrgs.length} Org(s)` : 'All Organizations'}</span>
                          <ChevronDown className="h-4 w-4" />
                       </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-[180px]">
                      <DropdownMenuLabel>Organizations</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      {allOrgs.map(org => (
                          <DropdownMenuCheckboxItem key={org} checked={selectedOrgs.includes(org)} onSelect={(e) => e.preventDefault()} onCheckedChange={() => onOrgSelect(org)}>
                              {org}
                          </DropdownMenuCheckboxItem>
                      ))}
                  </DropdownMenuContent>
              </DropdownMenu>
              
               <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                       <Button variant="outline" className="w-[180px] justify-between">
                           <span>{selectedSchools.length > 0 ? `${selectedSchools.length} School(s)` : 'All Schools'}</span>
                           <ChevronDown className="h-4 w-4" />
                       </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-[180px]">
                      <DropdownMenuLabel>Schools</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      {allSchools.map(school => (
                        <DropdownMenuCheckboxItem key={school} checked={selectedSchools.includes(school)} onSelect={(e) => e.preventDefault()} onCheckedChange={() => onSchoolSelect(school)}>
                          {school}
                        </DropdownMenuCheckboxItem>
                      ))}
                  </DropdownMenuContent>
              </DropdownMenu>

              <Button onClick={handleFilter}><Filter className="mr-2 h-4 w-4"/>Filter</Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table className="border">
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead rowSpan={2} className="text-center align-middle border-r">Role</TableHead>
                  <TableHead colSpan={2} className="text-center border">No Of Conversations</TableHead>
                  <TableHead colSpan={2} className="text-center border">Total time spent</TableHead>
                  <TableHead colSpan={2} className="text-center border">Average time spent</TableHead>
                </TableRow>
                <TableRow className="bg-muted/50">
                    <TableHead className="text-center border">By Agent</TableHead>
                    <TableHead className="text-center border">By Bot</TableHead>
                    <TableHead className="text-center border">By Agent</TableHead>
                    <TableHead className="text-center border">By Bot</TableHead>
                    <TableHead className="text-center border">By Agent</TableHead>
                    <TableHead className="text-center border">By Bot</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.map((row) => (
                    <TableRow key={row.role}>
                        <TableCell className="font-medium border-r">{row.role}</TableCell>
                        <TableCell className="text-center border">{row.conversationsByAgent}</TableCell>
                        <TableCell className="text-center border">{row.conversationsByBot}</TableCell>
                        <TableCell className="text-center border">{formatTime(row.timeSpentByAgent)}</TableCell>
                        <TableCell className="text-center border">{formatTime(row.timeSpentByBot)}</TableCell>
                        <TableCell className="text-center border">{formatTime(calculateAverage(row.timeSpentByAgent, row.conversationsByAgent))}</TableCell>
                        <TableCell className="text-center border">{formatTime(calculateAverage(row.timeSpentByBot, row.conversationsByBot))}</TableCell>
                    </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow className="bg-muted/50 font-bold">
                    <TableCell className="border-r">Total</TableCell>
                    <TableCell className="text-center border">{totals.conversationsByAgent}</TableCell>
                    <TableCell className="text-center border">{totals.conversationsByBot}</TableCell>
                    <TableCell className="text-center border">{formatTime(totals.timeSpentByAgent)}</TableCell>
                    <TableCell className="text-center border">{formatTime(totals.timeSpentByBot)}</TableCell>
                    <TableCell className="text-center border">{formatTime(calculateAverage(totals.timeSpentByAgent, totals.conversationsByAgent))}</TableCell>
                    <TableCell className="text-center border">{formatTime(calculateAverage(totals.timeSpentByBot, totals.conversationsByBot))}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
