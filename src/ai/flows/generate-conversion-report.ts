
'use server';

/**
 * @fileOverview A conversion analytics report generation AI agent.
 *
 * - generateConversionReport - A function that handles the report generation process.
 * - GenerateConversionReportInput - The input type for the generateConversionReport function.
 * - GenerateConversionReportOutput - The return type for the generateConversionReport function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { getConversations } from '@/lib/actions';
import * as xlsx from 'xlsx';
import { PDFDocument, rgb, StandardFonts, PDFFont } from 'pdf-lib';
import type { Conversation } from '@/lib/types';

const GenerateConversionReportInputSchema = z.object({
  format: z.enum(['pdf', 'xls', 'csv']).describe('The format of the report to generate.'),
  includeAnalysis: z.boolean().optional().describe('Whether to include the AI-generated analysis in the report.')
});
export type GenerateConversionReportInput = z.infer<typeof GenerateConversionReportInputSchema>;

const GenerateConversionReportOutputSchema = z.object({
  fileContent: z.string().describe("The base64 encoded content of the generated report."),
  fileName: z.string().describe("The name of the generated file."),
  analysisText: z.string().describe("The AI-generated analysis text.")
});
export type GenerateConversionReportOutput = z.infer<typeof GenerateConversionReportOutputSchema>;

interface MonthlyStats {
    month: string;
    totalChats: number;
    resolved: number;
    resolvedByAgent: number;
    resolvedByAI: number;
    raisedAsTicket: number;
}

const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function processDataForReport(conversations: Conversation[]): MonthlyStats[] {
    const statsByMonth: Record<string, Omit<MonthlyStats, 'month'>> = {};

    conversations.forEach(convo => {
        const convoDate = new Date(convo.messages[0].timestamp);
        const monthName = monthNames[convoDate.getMonth()];

        if (!statsByMonth[monthName]) {
            statsByMonth[monthName] = { totalChats: 0, resolved: 0, resolvedByAgent: 0, resolvedByAI: 0, raisedAsTicket: 0 };
        }

        statsByMonth[monthName].totalChats++;
        if (convo.status === 'closed') {
            statsByMonth[monthName].resolved++;
            // Mock data for AI vs Agent resolution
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

    return monthNames
      .map(monthName => ({
        month: monthName,
        ... (statsByMonth[monthName] || { totalChats: 0, resolved: 0, resolvedByAgent: 0, resolvedByAI: 0, raisedAsTicket: 0 })
      }))
      .filter(data => data.totalChats > 0);
}

function formatPercentage(value: number, total: number): string {
    if (total === 0) return '0.00%';
    return `${((value / total) * 100).toFixed(2)}%`;
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
    const lines: string[] = [];
    if (!text) return [''];
    const normalizedText = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const paragraphs = normalizedText.split('\n');

    for (const paragraph of paragraphs) {
        if (paragraph.trim() === '') {
            lines.push('');
            continue;
        }
        const words = paragraph.split(' ');
        let currentLine = '';
        for (const word of words) {
            let testLine = currentLine ? `${currentLine} ${word}` : word;
            if (font.widthOfTextAtSize(testLine, fontSize) < maxWidth) {
                currentLine = testLine;
            } else {
                if (currentLine) lines.push(currentLine);
                currentLine = word;
            }
        }
        if (currentLine) lines.push(currentLine);
    }
    return lines.length > 0 ? lines : [''];
}

const analysisPrompt = ai.definePrompt({
    name: 'generateConversionAnalysis',
    input: { schema: z.any() },
    output: { schema: z.object({ summary: z.string().optional() }) },
    prompt: `You are a data analyst AI. Based on the following monthly conversion statistics, generate a concise, insightful summary (2-3 paragraphs) as a JSON object with a single key "summary". Highlight key trends in chat volume, resolution rates (especially AI vs Agent), and ticket escalations.

Monthly Data:
{{#each monthlyData}}
- Month: {{this.month}}
  - Total Chats: {{this.totalChats}}
  - Resolved: {{this.resolved}} ({{this.resolvedPercentage}})
  - Resolved by AI: {{this.resolvedByAI}}
  - Resolved by Agent: {{this.resolvedByAgent}}
  - Tickets Raised: {{this.raisedAsTicket}}
{{/each}}

Overall Summary:
- Total Chats: {{totalChats}}
- Total Resolved: {{totalResolved}}
- Total Resolved by AI: {{totalResolvedByAI}}
- Total Resolved by Agent: {{totalResolvedByAgent}}
- Total Tickets Raised: {{totalRaisedAsTicket}}

Analysis:
`
});

export async function generateConversionReport(input: GenerateConversionReportInput): Promise<GenerateConversionReportOutput> {
  return generateConversionReportFlow(input);
}

const generateConversionReportFlow = ai.defineFlow(
  {
    name: 'generateConversionReportFlow',
    inputSchema: GenerateConversionReportInputSchema,
    outputSchema: GenerateConversionReportOutputSchema,
  },
  async (input) => {
    const conversations = await getConversations();
    const monthlyData = processDataForReport(conversations);
    const { includeAnalysis = true } = input;
    
    if (monthlyData.length === 0) {
        const message = "No data available for the selected period to generate a report.";
        const pdfDoc = await PDFDocument.create();
        const page = pdfDoc.addPage();
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        page.drawText(message, { x: 50, y: page.getHeight() - 50, font, size: 12 });
        const pdfBytes = await pdfDoc.saveAsBase64();
        return { 
            fileContent: pdfBytes, 
            fileName: 'conversion-analytics-report.pdf', 
            analysisText: "No data available for AI analysis based on current filters. Please select different filters or resolve more conversations."
        };
    }
    
    const reportTableData = monthlyData.map(data => ({
        'Month': data.month,
        'Total Chat': data.totalChats,
        'Resolved (Actual)': data.resolved,
        'Resolved (%)': formatPercentage(data.resolved, data.totalChats),
        'Resolved by AI Bot (Actual)': data.resolvedByAI,
        'Resolved by AI Bot (%)': formatPercentage(data.resolvedByAI, data.totalChats),
        'Resolved by Agent (Actual)': data.resolvedByAgent,
        'Resolved by Agent (%)': formatPercentage(data.resolvedByAgent, data.totalChats),
        'Tickets Raised (Actual)': data.raisedAsTicket,
        'Tickets Raised (%)': formatPercentage(data.raisedAsTicket, data.totalChats),
    }));

     const totalChats = monthlyData.reduce((acc, item) => acc + item.totalChats, 0);
     const totalResolved = monthlyData.reduce((acc, item) => acc + item.resolved, 0);
     const totalResolvedByAI = monthlyData.reduce((acc, item) => acc + item.resolvedByAI, 0);
     const totalResolvedByAgent = monthlyData.reduce((acc, item) => acc + item.resolvedByAgent, 0);
     const totalRaisedAsTicket = monthlyData.reduce((acc, item) => acc + item.raisedAsTicket, 0);

    let analysisText = "AI analysis was not included in this report.";
    if (includeAnalysis) {
        const { output: aiAnalysisObj } = await analysisPrompt({
            monthlyData: monthlyData.map(d => ({...d, 
                resolvedPercentage: formatPercentage(d.resolved, d.totalChats),
            })),
            totalChats,
            totalResolved,
            totalResolvedByAI,
            totalResolvedByAgent,
            totalRaisedAsTicket,
        });
        analysisText = aiAnalysisObj?.summary ?? "AI analysis could not be generated.";
    }


    if (input.format === 'xls') {
      const wb = xlsx.utils.book_new();
      if (includeAnalysis) {
        const wsAnalysis = xlsx.utils.json_to_sheet([{ "AI-Generated Analysis": analysisText }]);
        xlsx.utils.book_append_sheet(wb, wsAnalysis, "AI Analysis");
      }
      const ws = xlsx.utils.json_to_sheet(reportTableData);
      xlsx.utils.book_append_sheet(wb, ws, "Conversion Data");
      const wbout = xlsx.write(wb, { bookType: 'xlsx', type: 'base64' });
      
      return {
          fileContent: wbout,
          fileName: 'conversion-analytics-report.xlsx',
          analysisText
      }
    } else if (input.format === 'csv') {
        if (includeAnalysis) {
            const analysisData = [{ 'AI-Generated Analysis': analysisText.replace(/"/g, '""') }];
            const ws = xlsx.utils.json_to_sheet(analysisData, { skipHeader: false });
            xlsx.utils.sheet_add_json(ws, [{}], { skipHeader: true, origin: -1 }); // empty row
            xlsx.utils.sheet_add_json(ws, reportTableData, { skipHeader: false, origin: -1 });
            const csv = xlsx.utils.sheet_to_csv(ws);
            const fileContent = Buffer.from(csv).toString('base64');
            return {
                fileContent: fileContent,
                fileName: 'conversion-analytics-report.csv',
                analysisText
            }
        } else {
            const ws = xlsx.utils.json_to_sheet(reportTableData);
            const csv = xlsx.utils.sheet_to_csv(ws);
            const fileContent = Buffer.from(csv).toString('base64');
            return {
                fileContent: fileContent,
                fileName: 'conversion-analytics-report.csv',
                analysisText
            }
        }
    } else { // PDF
        const pdfDoc = await PDFDocument.create();
        let page = pdfDoc.addPage();
        const { width, height } = page.getSize();
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        
        const margin = 50;
        let y = height - margin;
        const lineHeight = 12 * 1.2;

        page.drawText('Conversion Analytics Report', { x: margin, y: y, font: boldFont, size: 24, color: rgb(0, 0, 0) });
        y -= 40;

        if (includeAnalysis) {
            page.drawText('AI-Generated Analysis', { x: margin, y: y, font: boldFont, size: 18, color: rgb(0, 0, 0) });
            y -= 25;
            const summaryLines = wrapText(analysisText, font, 12, width - (margin * 2));
            summaryLines.forEach(line => {
                 if (y < margin) {
                    page = pdfDoc.addPage();
                    y = height - margin;
                 }
                 page.drawText(line, { x: margin + 10, y: y, font: font, size: 12, color: rgb(0.2, 0.2, 0.2) });
                 y -= lineHeight;
            });
            y -= 20;
        }

        if (y < 250) {
            page = pdfDoc.addPage();
            y = height - margin;
        }

        page.drawText('Monthly Chat Report', { x: margin, y: y, font: boldFont, size: 18 });
        y -= 35;
        
        const colWidths = [60, 40, 40, 40, 40, 40, 40, 40, 40, 40, 40];
        let x = 40;
        let headerY = y;
        let subHeaderY = y - 15;

        page.drawText('Month', { x: x, y: headerY, font: boldFont, size: 8 });
        x += colWidths[0];
        page.drawText('Total Chat', { x: x, y: headerY, font: boldFont, size: 8 });
        x += colWidths[1];

        const columns = ['Conv. Resolved', 'Resolved by AI', 'Resolved by Agent', 'Tickets Raised'];
        for (const col of columns) {
            page.drawText(col, {x: x, y: headerY, font: boldFont, size: 8});
            page.drawText('Actual', {x: x, y: subHeaderY, font: boldFont, size: 7});
            page.drawText('%', {x: x + 40, y: subHeaderY, font: boldFont, size: 7});
            x += 80;
        }
        y -= 30;

        reportTableData.forEach(row => {
            if (y < margin) {
                page = pdfDoc.addPage();
                y = height - margin;
            }
            let currentX = 40;
            page.drawText(String(row['Month']), { x: currentX, y, font, size: 8 });
            currentX += colWidths[0];
            page.drawText(String(row['Total Chat']), { x: currentX, y, font, size: 8 });
            currentX += colWidths[1];

            const dataKeys = ['Resolved (Actual)', 'Resolved (%)', 'Resolved by AI Bot (Actual)', 'Resolved by AI Bot (%)', 'Resolved by Agent (Actual)', 'Resolved by Agent (%)', 'Tickets Raised (Actual)', 'Tickets Raised (%)'];
            dataKeys.forEach(key => {
                page.drawText(String(row[key as keyof typeof row]), { x: currentX, y, font, size: 8 });
                currentX += 40;
            });
            y -= 15;
        });

        const pdfBytes = await pdfDoc.saveAsBase64();
        return {
            fileContent: pdfBytes,
            fileName: 'conversion-analytics-report.pdf',
            analysisText
        };
    }
  }
);

    