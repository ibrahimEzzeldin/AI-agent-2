
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { getCategoriesData, downloadCategoriesReport } from './actions';
import type { CategoryData } from './actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Filter, ChevronDown, Download, Loader2, Bot, Calendar as CalendarIcon } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Label as RechartsLabel } from 'recharts';
import { ChartContainer, ChartTooltipContent } from '@/components/ui/chart';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { DateRange } from 'react-day-picker';
import { format } from 'date-fns';

const chartConfig = {
  count: {
    label: "Count",
    color: "hsl(var(--chart-1))",
  },
};

export default function CategoriesAnalyticsPage() {
  const [data, setData] = useState<CategoryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();
  
  const [selectedTenants, setSelectedTenants] = useState<string[]>([]);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [date, setDate] = useState<DateRange | undefined>(undefined);

  const [filteredTenants, setFilteredTenants] = useState<CategoryData['tenants']>([]);
  const [filteredLabels, setFilteredLabels] = useState<string[]>([]);
  const [analysis, setAnalysis] = useState<string>("");
  const [isAnalysisLoading, setIsAnalysisLoading] = useState(false);
  const [includeAnalysis, setIncludeAnalysis] = useState(true);

  const generateAnalysis = useCallback(async (tenants: string[], roles: string[], dateRange?: DateRange) => {
      setIsAnalysisLoading(true);
      setAnalysis("");
      try {
        const result = await downloadCategoriesReport({ 
            format: 'csv', // format is required, but ignored by flow when analysisOnly is true
            tenants, 
            roles, 
            includeAnalysis: true, 
            dateRange,
            analysisOnly: true // This is the key change
        });
        setAnalysis(result.analysisText);
      } catch (error) {
        console.error("Failed to generate analysis", error);
        setAnalysis("Could not generate analysis at this time. Please try again.");
      } finally {
        setIsAnalysisLoading(false);
      }
  }, []);

  const fetchData = useCallback(async (dateRange?: DateRange) => {
      setLoading(true);
      try {
        const result = await getCategoriesData(dateRange);
        setData(result);
        
        // This part seems correct, let's keep it
        let initialTenants = result.tenants;
        if (selectedTenants.length > 0) {
            initialTenants = initialTenants.filter(t => selectedTenants.includes(t.name));
        }
        if (selectedRoles.length > 0) {
             initialTenants = initialTenants.map(t => ({
                ...t,
                roles: t.roles.filter(r => selectedRoles.includes(r))
            })).filter(t => t.roles.length > 0);
        }
        setFilteredTenants(initialTenants);
        
        const initialTotals = result.labels.map(label => {
            const tenantRoleKeys = initialTenants.flatMap(tenant => tenant.roles.map(role => `${tenant.name}_${role}`));
            let total = 0;
            tenantRoleKeys.forEach(key => {
                total += result.data[label]?.[key] ?? 0;
            });
            return { label, total };
        });

        const initialLabelsWithData = initialTotals.filter(c => c.total > 0).map(c => c.label);
        setFilteredLabels(initialLabelsWithData);
        
        // Trigger analysis generation with the new filters
        await generateAnalysis(selectedTenants, selectedRoles, dateRange);

      } catch (error) {
        console.error("Failed to fetch category data", error);
        toast({ title: "Error", description: "Could not load category data.", variant: "destructive" });
        setAnalysis("Failed to load analysis.");
      } finally {
        setLoading(false);
      }
  }, [toast, selectedRoles, selectedTenants, generateAnalysis]);

  useEffect(() => {
    fetchData();
  }, []);
  
  const allTenants = useMemo(() => data?.tenants.map(t => t.name).sort() || [], [data]);
  const allRoles = useMemo(() => {
      if (!data) return [];
      const roles = new Set<string>();
      data.tenants.forEach(tenant => {
          tenant.roles.forEach(role => roles.add(role));
      });
      return Array.from(roles).sort();
  }, [data]);

  const handleFilter = () => {
      fetchData(date);
  };
  
  const chartData = useMemo(() => {
    if (!data || filteredTenants.length === 0) return [];
    
    const categoryTotals = data.labels.map(label => {
        let total = 0;
        filteredTenants.forEach(tenant => {
            tenant.roles.forEach(role => {
                const key = `${tenant.name}_${role}`;
                total += data.data[label]?.[key] ?? 0;
            });
        });
        return { name: label, count: total };
    });
    
    return categoryTotals.filter(c => c.count > 0).sort((a,b) => b.count - a.count);

  }, [data, filteredTenants]);

  const tableTotals = useMemo(() => {
    if (!data) return { roleTotals: {}, grandTotal: 0 };
    const roleTotals: Record<string, number> = {};
    
    filteredLabels.forEach(label => {
        filteredTenants.forEach(tenant => {
            tenant.roles.forEach(role => {
                const key = `${tenant.name}_${role}`;
                const value = data.data[label]?.[key] ?? 0;
                const roleKey = `${tenant.name}_${role}`;
                if (!roleTotals[roleKey]) {
                    roleTotals[roleKey] = 0;
                }
                roleTotals[roleKey] += value;
            });
        });
    });
    
    const grandTotal = Object.values(roleTotals).reduce((sum, val) => sum + val, 0);


    return { roleTotals, grandTotal };
  }, [data, filteredLabels, filteredTenants]);
  
  const onTenantSelect = (tenant: string) => {
    setSelectedTenants(prev => 
        prev.includes(tenant) 
        ? prev.filter(t => t !== tenant) 
        : [...prev, tenant]
    );
  }

  const onRoleSelect = (role: string) => {
      setSelectedRoles(prev => 
          prev.includes(role)
          ? prev.filter(r => r !== role)
          : [...prev, role]
      );
  }

  const handleDownload = async (format: 'pdf' | 'xls' | 'csv') => {
    setIsDownloading(true);
    try {
      const { fileContent, fileName } = await downloadCategoriesReport({
        format,
        tenants: selectedTenants,
        roles: selectedRoles,
        includeAnalysis,
        dateRange: date
      });
      
      if (!fileContent || !fileName) {
        throw new Error("Received empty file from server.");
      }
      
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


  if (loading) {
    return (
      <div className="flex-1 space-y-4 p-8 pt-6">
        <div className="flex items-center justify-between space-y-2">
          <h2 className="text-3xl font-bold tracking-tight">Categories Analytics</h2>
        </div>
        <Card>
            <CardHeader>
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-4 w-3/4" />
            </CardHeader>
            <CardContent>
                <div className="space-y-2">
                    {[...Array(10)].map((_, i) => (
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
        <h2 className="text-3xl font-bold tracking-tight">Categories Analytics</h2>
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
          <CardTitle>Category Data Visualization</CardTitle>
          <CardDescription>
            A visual summary of the most common issue categories based on filters.
          </CardDescription>
        </CardHeader>
        <CardContent>
            <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={chartData} margin={{ top: 20, right: 20, bottom: 80, left: 20 }}>
                   <CartesianGrid vertical={false} />
                  <XAxis 
                    dataKey="name" 
                    tickLine={false} 
                    axisLine={false} 
                    interval={0}
                    angle={-45}
                    textAnchor="end"
                    height={100}
                    />
                  <YAxis>
                    <RechartsLabel
                      value="Number of Issues"
                      angle={-90}
                      position="insideLeft"
                      style={{ textAnchor: 'middle' }}
                    />
                  </YAxis>
                  <Tooltip cursor={{ fill: 'hsl(var(--muted))' }} content={<ChartTooltipContent indicator="dot" />} />
                  <Bar dataKey="count" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Issue Categories by Tenant and Role</CardTitle>
          <CardDescription>
            A breakdown of reported issues across different user segments. Use the filters to narrow down the results.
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
                        <span>Pick a date range</span>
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
                          <span>{selectedTenants.length > 0 ? `${selectedTenants.length} Tenant(s)` : 'All Tenants'}</span>
                          <ChevronDown className="h-4 w-4" />
                       </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-[180px]">
                      <DropdownMenuLabel>Tenants</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      {allTenants.map(t => (
                          <DropdownMenuCheckboxItem key={t} checked={selectedTenants.includes(t)} onSelect={(e) => e.preventDefault()} onCheckedChange={() => onTenantSelect(t)}>
                              {t}
                          </DropdownMenuCheckboxItem>
                      ))}
                  </DropdownMenuContent>
              </DropdownMenu>

               <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                       <Button variant="outline" className="w-[180px] justify-between">
                            <span>{selectedRoles.length > 0 ? `${selectedRoles.length} Role(s)` : 'All Roles'}</span>
                           <ChevronDown className="h-4 w-4" />
                       </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-[180px]">
                      <DropdownMenuLabel>Roles</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      {allRoles.map(role => (
                        <DropdownMenuCheckboxItem key={role} checked={selectedRoles.includes(role)} onSelect={(e) => e.preventDefault()} onCheckedChange={() => onRoleSelect(role)}>
                          {role}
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
                  <TableHead rowSpan={2} className="sticky left-0 bg-muted/50 border-r text-center align-middle">
                    Categories
                  </TableHead>
                  {filteredTenants.map((tenant) => (
                    <TableHead
                      key={tenant.name}
                      colSpan={tenant.roles.length}
                      className="text-center border"
                    >
                      {tenant.name}
                    </TableHead>
                  ))}
                   <TableHead rowSpan={2} className="text-center align-middle border-l font-bold">Total</TableHead>
                </TableRow>
                <TableRow className="bg-muted/50">
                  {filteredTenants.flatMap((tenant) =>
                    tenant.roles.map((role) => (
                      <TableHead key={`${tenant.name}_${role}`} className="text-center border">
                        {role}
                      </TableHead>
                    ))
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLabels.length > 0 ? (
                  filteredLabels.map((label) => {
                      const rowTotal = filteredTenants.flatMap(tenant =>
                          tenant.roles.map(role => data?.data[label]?.[`${tenant.name}_${role}`] ?? 0)
                      ).reduce((sum, count) => sum + count, 0);

                      if(rowTotal === 0) return null;

                      return (
                          <TableRow key={label}>
                              <TableCell className="font-medium sticky left-0 bg-background border-r">{label}</TableCell>
                              {filteredTenants.flatMap((tenant) =>
                              tenant.roles.map((role) => (
                                  <TableCell key={`${tenant.name}_${role}`} className="text-center border">
                                  {data?.data[label]?.[`${tenant.name}_${role}`] ?? 0}
                                  </TableCell>
                              ))
                              )}
                              <TableCell className="text-center border-l font-bold">{rowTotal}</TableCell>
                          </TableRow>
                      );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={filteredTenants.reduce((acc, t) => acc + t.roles.length, 0) + 2} className="h-24 text-center">
                      No results found for the selected filters.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
               <TableFooter>
                <TableRow className="bg-muted/50 font-bold">
                    <TableCell className="sticky left-0 bg-muted/50 border-r">Total</TableCell>
                    {filteredTenants.flatMap(tenant =>
                        tenant.roles.map(role => (
                            <TableCell key={`${tenant.name}_${role}`} className="text-center border">
                                {tableTotals.roleTotals[`${tenant.name}_${role}`] ?? 0}
                            </TableCell>
                        ))
                    )}
                    <TableCell className="text-center border-l">{tableTotals.grandTotal}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

    