
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { DateRange } from 'react-day-picker';
import { addDays, format } from 'date-fns';
import { getSatisfactionRatings, downloadSatisfactionReport } from '../actions';
import type { SatisfactionRating } from '@/lib/types';
import { Star, Filter, Calendar as CalendarIcon, Download, Loader2, MessageSquare, ExternalLink, Palette, ChevronDown } from 'lucide-react';
import { CsatChart } from '@/components/csat-chart';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';


export default function AnalyticsPage() {
    const [ratings, setRatings] = useState<SatisfactionRating[]>([]);
    const [date, setDate] = useState<DateRange | undefined>({
        from: new Date(2025, 5, 1),
        to: addDays(new Date(2025, 5, 8), 0),
    });
    const [isDownloading, setIsDownloading] = useState(false);
    const { toast } = useToast();
    
    const [chartColors, setChartColors] = useState({
        'Five star': '#16a34a', // green-600
        'Four star': '#65a30d', // lime-600
        'Three star': '#facc15', // yellow-400
        'Two star': '#f97316', // orange-500
        'One star': '#dc2626', // red-600
        'Not rated': '#a1a1aa', // zinc-400
    });

    useEffect(() => {
        async function fetchData() {
            const data = await getSatisfactionRatings();
            setRatings(data);
        }
        fetchData();
    }, []);

    const handleColorChange = (rating: keyof typeof chartColors, color: string) => {
        setChartColors(prev => ({ ...prev, [rating]: color }));
    }

    const averageRating = ratings.length > 0 ? ratings.reduce((acc, r) => acc + r.rating, 0) / ratings.length : 0;
    const satisfactoryCount = ratings.filter(r => r.rating >= 4).length;
    const unsatisfactoryCount = ratings.filter(r => r.rating < 4).length;

    const chartData = [
        { rating: 'Five star', count: ratings.filter(r => r.rating === 5).length, fill: chartColors['Five star'] },
        { rating: 'Four star', count: ratings.filter(r => r.rating === 4).length, fill: chartColors['Four star'] },
        { rating: 'Three star', count: ratings.filter(r => r.rating === 3).length, fill: chartColors['Three star'] },
        { rating: 'Two star', count: ratings.filter(r => r.rating === 2).length, fill: chartColors['Two star'] },
        { rating: 'One star', count: ratings.filter(r => r.rating === 1).length, fill: chartColors['One star'] },
        { rating: 'Not rated', count: 0, fill: chartColors['Not rated']},
    ];

    const handleDownload = async (format: 'pdf' | 'xls' | 'csv') => {
        setIsDownloading(true);
        try {
          const { fileContent, fileName } = await downloadSatisfactionReport({ format });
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
            description: "Could not generate the report.",
            variant: "destructive",
          });
        }
        setIsDownloading(false);
      }

    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">Customer Satisfaction</h2>
                <div className="flex items-center space-x-2">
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
            
            <div className="space-y-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                             <Popover>
                                <PopoverTrigger asChild>
                                <Button variant="outline"><Filter className="mr-2 h-4 w-4" /> Filter</Button>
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
                        </div>
                         {date?.from && (
                            <div className="text-sm text-muted-foreground">
                                <span className="font-semibold">Applied filter: </span>
                                {format(date.from, "dd LLL, y")}
                                {date.to && ` - ${format(date.to, "dd LLL, y")}`}
                            </div>
                        )}
                    </CardHeader>
                    <CardContent className="grid gap-6 md:grid-cols-3">
                        <div className="flex flex-col items-center justify-center space-y-2 rounded-lg bg-muted/50 p-6">
                           <CardTitle className="text-sm font-medium">AVERAGE CUSTOMER SATISFACTION</CardTitle>
                           <div className="flex items-center">
                                {[...Array(5)].map((_, i) => (
                                    <Star key={i} className={`h-8 w-8 ${i < Math.round(averageRating) ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground'}`} />
                                ))}
                                <span className="ml-2 text-3xl font-bold">{averageRating.toFixed(1)}/5</span>
                           </div>
                           <div className="rounded-lg bg-background p-4 text-center">
                                <p className="text-sm text-muted-foreground">TOTAL CSAT RESPONSES</p>
                                <p className="text-4xl font-bold">{ratings.length}</p>
                           </div>
                        </div>
                         <div className="flex flex-col items-center justify-center space-y-4 rounded-lg bg-muted/50 p-6">
                            <div>
                                <CardTitle className="text-sm font-medium text-center">SATISFACTORY INTERACTIONS</CardTitle>
                                <p className="text-5xl font-bold text-blue-500 text-center">{satisfactoryCount}</p>
                            </div>
                            <div>
                                <CardTitle className="text-sm font-medium text-center">UNSATISFACTORY INTERACTIONS</CardTitle>
                                <p className="text-5xl font-bold text-red-500 text-center">{unsatisfactoryCount}</p>
                            </div>
                        </div>
                        <div className="rounded-lg bg-muted/50 p-6">
                            <CardTitle className="text-sm font-medium">CSAT RATED CONVERSATIONS</CardTitle>
                            <CardDescription>Click the slices to view conversations.</CardDescription>
                            <CsatChart data={chartData} />
                        </div>
                    </CardContent>
                </Card>
                
                 <Accordion type="single" collapsible className="w-full">
                    <AccordionItem value="item-1">
                        <AccordionTrigger>
                            <div className="flex items-center gap-2 text-base">
                                <Palette className="mr-2 h-5 w-5" /> Customize Chart Appearance
                            </div>
                        </AccordionTrigger>
                        <AccordionContent>
                           <Card>
                             <CardContent className="p-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                                {Object.entries(chartColors).map(([name, color]) => (
                                    <div key={name} className="space-y-2">
                                        <Label htmlFor={`color-${name}`}>{name}</Label>
                                        <div className="relative">
                                            <Input 
                                                id={`color-${name}`}
                                                type="color" 
                                                value={color}
                                                onChange={(e) => handleColorChange(name as keyof typeof chartColors, e.target.value)}
                                                className="w-full h-10 p-1"
                                            />
                                        </div>
                                    </div>
                                ))}
                             </CardContent>
                           </Card>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
                
                <Card>
                    <CardContent className="pt-6">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Agent Handled</TableHead>
                                    <TableHead>Rated</TableHead>
                                    <TableHead>Rating</TableHead>
                                    <TableHead>Customer Comment</TableHead>
                                    <TableHead>Link</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {ratings.map(rating => (
                                    <TableRow key={rating.id}>
                                        <TableCell>
                                            <div className="font-medium">{rating.userName}</div>
                                            <div className="text-sm text-muted-foreground">{rating.userEmail}</div>
                                        </TableCell>
                                        <TableCell>{rating.agentName}</TableCell>
                                        <TableCell>Satisfactory ({rating.rating >= 4 ? 'Yes' : 'No'})</TableCell>
                                        <TableCell>
                                            <div className="flex items-center">
                                                 {[...Array(5)].map((_, i) => (
                                                    <Star key={i} className={`h-5 w-5 ${i < rating.rating ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground'}`} />
                                                ))}
                                            </div>
                                        </TableCell>
                                        <TableCell>{rating.comment || '-'}</TableCell>
                                        <TableCell>
                                            <Link href={`/conversations/${rating.conversationId}`}>
                                                <Button variant="ghost" size="icon">
                                                    <MessageSquare className="h-5 w-5 text-muted-foreground" />
                                                </Button>
                                            </Link>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
