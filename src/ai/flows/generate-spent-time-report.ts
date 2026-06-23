
'use server';

/**
 * @fileOverview A spent time analytics report generation AI agent.
 *
 * - generateSpentTimeReport - A function that handles the report generation process.
 * - GenerateSpentTimeReportInput - The input type for the generateSpentTimeReport function.
 * - GenerateSpentTimeReportOutput - The return type for the generateSpentTimeReport function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { getSpentTimeData } from '@/app/analytics/spent-time/actions';
import * as xlsx from 'xlsx';
import { PDFDocument, rgb, StandardFonts, PDFFont } from 'pdf-lib';

const GenerateSpentTimeReportInputSchema = z.object({
  format: z.enum(['pdf', 'xls', 'csv']).describe('The format of the report to generate.'),
  includeAnalysis: z.boolean().optional().describe('Whether to include the AI-generated analysis in the report.')
});
export type GenerateSpentTimeReportInput = z.infer<typeof GenerateSpentTimeReportInputSchema>;

const GenerateSpentTimeReportOutputSchema = z.object({
  fileContent: z.string().describe("The base64 encoded content of the generated report."),
  fileName: z.string().describe("The name of the generated file."),
  analysisText: z.string().describe("The AI-generated analysis text.")
});
export type GenerateSpentTimeReportOutput = z.infer<typeof GenerateSpentTimeReportOutputSchema>;

const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return `${hours > 0 ? `${hours}h ` : ''}${mins}m`;
};

const calculateAverage = (totalTime: number, totalConvos: number) => {
    if (totalConvos === 0) return 0;
    return totalTime / totalConvos;
};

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
            let testLine = currentLine.length > 0 ? `${currentLine} ${word}` : word;
            const width = font.widthOfTextAtSize(testLine, fontSize);
            
            if (width < maxWidth) {
                currentLine = testLine;
            } else {
                if (currentLine.length > 0) lines.push(currentLine);
                currentLine = word;
            }
        }
        if (currentLine.length > 0) lines.push(currentLine);
    }
    return lines.length > 0 ? lines : [''];
}

const analysisPrompt = ai.definePrompt({
    name: 'generateSpentTimeAnalysis',
    input: { schema: z.any() },
    output: { schema: z.object({ summary: z.string().optional() }) },
    prompt: `You are a data analyst AI. Based on the following spent time statistics, generate a concise, insightful summary (2-3 paragraphs) as a JSON object with a single key "summary". Highlight the roles with the highest agent/bot interaction times and point out any significant differences in average handling time between bots and agents.

Data by Role:
{{#each roleData}}
- Role: {{this.role}}
  - Agent Conversations: {{this.conversationsByAgent}}, Agent Time: {{this.formattedAgentTime}} (Avg: {{this.avgAgentTime}})
  - Bot Conversations: {{this.conversationsByBot}}, Bot Time: {{this.formattedBotTime}} (Avg: {{this.avgBotTime}})
{{/each}}

Overall Summary:
- Total Agent Conversations: {{totals.conversationsByAgent}}
- Total Bot Conversations: {{totals.conversationsByBot}}
- Total Agent Time: {{totals.formattedAgentTime}}
- Total Bot Time: {{totals.formattedBotTime}}
- Overall Average Agent Time: {{totals.avgAgentTime}}
- Overall Average Bot Time: {{totals.avgBotTime}}

Analysis:
`
});

export async function generateSpentTimeReport(input: GenerateSpentTimeReportInput): Promise<GenerateSpentTimeReportOutput> {
  return generateSpentTimeReportFlow(input);
}

const generateSpentTimeReportFlow = ai.defineFlow(
  {
    name: 'generateSpentTimeReportFlow',
    inputSchema: GenerateSpentTimeReportInputSchema,
    outputSchema: GenerateSpentTimeReportOutputSchema,
  },
  async (input) => {
    const roleData = await getSpentTimeData();
    const { includeAnalysis = true } = input;
    
    if (!roleData || roleData.length === 0) {
        const message = "No spent time data available to generate a report.";
        const pdfDoc = await PDFDocument.create();
        const page = pdfDoc.addPage();
        page.drawText(message, { x: 50, y: page.getHeight() - 50, font: await pdfDoc.embedFont(StandardFonts.Helvetica), size: 12 });
        const pdfBytes = await pdfDoc.saveAsBase64();
        return {
            fileContent: pdfBytes,
            fileName: 'spent-time-report.pdf',
            analysisText: "No data available for AI analysis."
        };
    }

    const totals = roleData.reduce(
      (acc, curr) => {
        acc.conversationsByAgent += curr.conversationsByAgent;
        acc.conversationsByBot += curr.conversationsByBot;
        acc.timeSpentByAgent += curr.timeSpentByAgent;
        acc.timeSpentByBot += curr.timeSpentByBot;
        return acc;
      },
      { conversationsByAgent: 0, conversationsByBot: 0, timeSpentByAgent: 0, timeSpentByBot: 0 }
    );
    
    let analysisText = "AI analysis was not included in this report.";
    if (includeAnalysis) {
        const formattedRoleDataForPrompt = roleData.map(d => ({
            ...d,
            formattedAgentTime: formatTime(d.timeSpentByAgent),
            formattedBotTime: formatTime(d.timeSpentByBot),
            avgAgentTime: formatTime(calculateAverage(d.timeSpentByAgent, d.conversationsByAgent)),
            avgBotTime: formatTime(calculateAverage(d.timeSpentByBot, d.conversationsByBot)),
        }));

        const formattedTotalsForPrompt = {
            ...totals,
            formattedAgentTime: formatTime(totals.timeSpentByAgent),
            formattedBotTime: formatTime(totals.timeSpentByBot),
            avgAgentTime: formatTime(calculateAverage(totals.timeSpentByAgent, totals.conversationsByAgent)),
            avgBotTime: formatTime(calculateAverage(totals.timeSpentByBot, totals.conversationsByBot)),
        }

        const { output: aiAnalysisObj } = await analysisPrompt({
           roleData: formattedRoleDataForPrompt,
           totals: formattedTotalsForPrompt
        });
        analysisText = aiAnalysisObj?.summary ?? "AI analysis could not be generated.";
    }
    
    const reportTableData = roleData.map(row => ({
        'Role': row.role,
        'Agent Conversations': row.conversationsByAgent,
        'Bot Conversations': row.conversationsByBot,
        'Agent Time': formatTime(row.timeSpentByAgent),
        'Bot Time': formatTime(row.timeSpentByBot),
        'Avg Agent Time': formatTime(calculateAverage(row.timeSpentByAgent, row.conversationsByAgent)),
        'Avg Bot Time': formatTime(calculateAverage(row.timeSpentByBot, row.conversationsByBot)),
    }));

    if (input.format === 'xls') {
      const wb = xlsx.utils.book_new();
      if (includeAnalysis) {
        const wsAnalysis = xlsx.utils.json_to_sheet([{ "AI-Generated Analysis": analysisText }]);
        xlsx.utils.book_append_sheet(wb, wsAnalysis, "AI Analysis");
      }
      const ws = xlsx.utils.json_to_sheet(reportTableData);
      xlsx.utils.book_append_sheet(wb, ws, "Spent Time Data");
      const wbout = xlsx.write(wb, { bookType: 'xlsx', type: 'base64' });
      
      return {
          fileContent: wbout,
          fileName: 'spent-time-report.xlsx',
          analysisText
      }
    } else if (input.format === 'csv') {
        if (includeAnalysis) {
            const analysisData = [{ 'AI-Generated Analysis': analysisText.replace(/"/g, '""') }];
            const ws = xlsx.utils.json_to_sheet(analysisData, { skipHeader: false });
            xlsx.utils.sheet_add_json(ws, [{}], { skipHeader: true, origin: -1 });
            xlsx.utils.sheet_add_json(ws, reportTableData, { skipHeader: false, origin: -1 });
            const csv = xlsx.utils.sheet_to_csv(ws);
            const fileContent = Buffer.from(csv).toString('base64');
            return {
                fileContent: fileContent,
                fileName: 'spent-time-report.csv',
                analysisText
            }
        } else {
            const ws = xlsx.utils.json_to_sheet(reportTableData);
            const csv = xlsx.utils.sheet_to_csv(ws);
            const fileContent = Buffer.from(csv).toString('base64');
            return {
                fileContent: fileContent,
                fileName: 'spent-time-report.csv',
                analysisText
            }
        }

    } else { // PDF
        const pdfDoc = await PDFDocument.create();
        let page = pdfDoc.addPage();
        const { width, height } = page.getSize();
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        
        const margin = 40;
        let y = height - margin;
        const lineHeight = 12 * 1.2;

        page.drawText('Spent Time Analytics Report', { x: margin, y: y, font: boldFont, size: 24 });
        y -= 40;

        if (includeAnalysis) {
            page.drawText('AI-Generated Analysis', { x: margin, y: y, font: boldFont, size: 18 });
            y -= 25;
            const summaryLines = wrapText(analysisText, font, 12, width - (margin * 2));
            summaryLines.forEach(line => {
                 if (y < margin) { page = pdfDoc.addPage(); y = height - margin; }
                 page.drawText(line, { x: margin + 10, y: y, font: font, size: 12 });
                 y -= lineHeight;
            });
            y -= 20;
        }

        if (y < 250) { page = pdfDoc.addPage(); y = height - margin; }

        page.drawText('Detailed Report', { x: margin, y: y, font: boldFont, size: 18 });
        y -= 35;
        
        const colWidths = [80, 50, 50, 60, 60, 60, 60, 60, 60];
        const headers = ['Role', 'Agent Convos', 'Bot Convos', 'Agent Time', 'Bot Time', 'Avg Agent', 'Avg Bot'];
        let x = margin;
        
        headers.forEach((header, i) => {
            page.drawText(header, { x: x, y, font: boldFont, size: 8 });
            x += colWidths[i] + 10;
        });
       
        y -= 20;

        reportTableData.forEach(row => {
            if (y < margin) { page = pdfDoc.addPage(); y = height - margin; }
            let currentX = margin;
            const values = Object.values(row);
            values.forEach((value, i) => {
                page.drawText(String(value), { x: currentX, y: y, font: font, size: 8 });
                currentX += colWidths[i] + 10;
            });
            y -= 15;
        });

        const pdfBytes = await pdfDoc.saveAsBase64();
        return {
            fileContent: pdfBytes,
            fileName: 'spent-time-report.pdf',
            analysisText
        };
    }
  }
);

    