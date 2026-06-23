
'use server';

/**
 * @fileOverview A report generation AI agent.
 *
 * - generateReport - A function that handles the report generation process.
 * - GenerateReportInput - The input type for the generateReport function.
 * - GenerateReportOutput - The return type for the generateReport function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { getConversations } from '@/lib/actions';
import * as xlsx from 'xlsx';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import type { PDFFont } from 'pdf-lib';


const GenerateReportInputSchema = z.object({
  format: z.enum(['pdf', 'xls', 'csv']).describe('The format of the report to generate.'),
});
export type GenerateReportInput = z.infer<typeof GenerateReportInputSchema>;

const GenerateReportOutputSchema = z.object({
  fileContent: z.string().describe("The base64 encoded content of the generated report."),
  fileName: z.string().describe("The name of the generated file."),
});
export type GenerateReportOutput = z.infer<typeof GenerateReportOutputSchema>;

// Helper function to wrap text for PDF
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
                if (currentLine.length > 0) {
                    lines.push(currentLine);
                }
                currentLine = word;
            }
        }
        if (currentLine.length > 0) {
            lines.push(currentLine);
        }
    }
    return lines.length > 0 ? lines : [''];
}


const analysisPrompt = ai.definePrompt({
    name: 'generateReportAnalysis',
    input: { schema: z.any() },
    output: { schema: z.object({ summary: z.string().optional() }) },
    prompt: `You are a data analyst AI. Based on the following support dashboard statistics, generate a concise, insightful summary (2-3 paragraphs) of the current situation as a JSON object with a single key "summary". Highlight key trends, potential issues, and positive points.

Statistics:
- Total Conversations: {{totalConversations}}
- Responded Conversations: {{respondedConversations}}
- Pending Conversations: {{pendingConversations}}
- Closed Conversations: {{closedConversations}}
- First Resolution Rate: {{firstResolutionRate}}%
- Available Agents: {{availableAgents}}

Recent Conversation Summaries:
{{#each recentConversationSummaries}}
- {{this}}
{{/each}}

Analysis:
`
});


export async function generateReport(input: GenerateReportInput): Promise<GenerateReportOutput> {
  return generateReportFlow(input);
}

const generateReportFlow = ai.defineFlow(
  {
    name: 'generateReportFlow',
    inputSchema: GenerateReportInputSchema,
    outputSchema: GenerateReportOutputSchema,
  },
  async (input) => {
    const conversations = await getConversations();
    const totalConversations = conversations.length;
    const respondedConversations = conversations.filter((c) => c.status === 'responded').length;
    const pendingConversations = conversations.filter((c) => c.status === 'pending').length;
    const closedConversations = conversations.filter((c) => c.status === 'closed').length;
    const firstResolutionConversations = conversations.filter(
      (c) => c.status === 'closed' && c.messages.filter((m) => m.sender === 'agent').length <= 1
    ).length;
    const availableAgents = 5;

    const firstResolutionRate = closedConversations > 0
          ? ((firstResolutionConversations / closedConversations) * 100).toFixed(0)
          : "0";

    const stats = {
      'Total Conversations': totalConversations,
      'Responded Conversations': respondedConversations,
      'Pending Conversations': pendingConversations,
      'Closed Conversations': closedConversations,
      'First Resolution Rate': `${firstResolutionRate}%`,
      'Available Agents': availableAgents,
    };
    
    const recentConversations = conversations.slice(0, 5).map(c => ({
        Customer: c.user.name,
        Summary: c.summary,
        Status: c.status
    }));

    // Generate AI Analysis
    const { output: aiAnalysis } = await analysisPrompt({
        totalConversations,
        respondedConversations,
        pendingConversations,
        closedConversations,
        firstResolutionRate,
        availableAgents,
        recentConversationSummaries: recentConversations.map(c => c.Summary)
    });
    const analysisText = aiAnalysis?.summary || "AI analysis could not be generated at this time.";
    
    const conversationStatusData = [
        { status: "Pending", count: pendingConversations, color: rgb(0.95, 0.6, 0.4) },
        { status: "Responded", count: respondedConversations, color: rgb(0.2, 0.6, 0.8) },
        { status: "Closed", count: closedConversations, color: rgb(0.2, 0.8, 0.6) },
    ];

    const agentPerformanceData = [
      { agent: "Agent A", resolved: 18, pending: 12 },
      { agent: "Agent B", resolved: 25, pending: 8 },
      { agent: "Agent C", resolved: 15, pending: 5 },
      { agent: "Agent D", resolved: 22, pending: 10 },
      { agent: "Agent E", resolved: 19, pending: 15 },
    ];


    if (input.format === 'xls') {
      const wb = xlsx.utils.book_new();
      const wsAnalysis = xlsx.utils.json_to_sheet([{ "AI-Generated Summary": analysisText }]);
      const wsStats = xlsx.utils.json_to_sheet([stats]);
      const wsConversations = xlsx.utils.json_to_sheet(recentConversations);
      const wsAgentPerformance = xlsx.utils.json_to_sheet(agentPerformanceData);
      
      xlsx.utils.book_append_sheet(wb, wsAnalysis, "AI Summary");
      xlsx.utils.book_append_sheet(wb, wsStats, "Dashboard Stats");
      xlsx.utils.book_append_sheet(wb, wsConversations, "Recent Conversations");
      xlsx.utils.book_append_sheet(wb, wsAgentPerformance, "Agent Performance");
      
      const wbout = xlsx.write(wb, { bookType: 'xlsx', type: 'base64' });
      
      return {
          fileContent: wbout,
          fileName: 'report.xlsx'
      }
    } else if (input.format === 'csv') {
        const statsArray = Object.entries(stats).map(([key, value]) => ({ Metric: key, Value: value }));
        const wsStats = xlsx.utils.json_to_sheet(statsArray);
        const wsConversations = xlsx.utils.json_to_sheet(recentConversations);
        const wsAgentPerformance = xlsx.utils.json_to_sheet(agentPerformanceData);
        
        const csvStats = xlsx.utils.sheet_to_csv(wsStats);
        const csvConversations = xlsx.utils.sheet_to_csv(wsConversations);
        const csvAgentPerformance = xlsx.utils.sheet_to_csv(wsAgentPerformance);

        const combinedCsv = 
`AI-Generated Summary\n"${analysisText.replace(/"/g, '""')}"\n\nDashboard Stats\n${csvStats}\n\nRecent Conversations\n${csvConversations}\n\nAgent Performance\n${csvAgentPerformance}`;
        
        const fileContent = Buffer.from(combinedCsv).toString('base64');
        return {
            fileContent: fileContent,
            fileName: 'report.csv'
        };
    } else {
        const pdfDoc = await PDFDocument.create();
        let page = pdfDoc.addPage();
        const { width, height } = page.getSize();
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        const italicFont = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
        
        let y = height - 50;
        const margin = 50;
        const lineHeight = 12 * 1.2;

        page.drawText('Dashboard Report', { x: margin, y: y, font: boldFont, size: 24, color: rgb(0, 0, 0) });
        y -= 40;

        // AI Summary Section
        page.drawText('Dynamic AI Summary', { x: margin, y: y, font: boldFont, size: 18, color: rgb(0, 0, 0) });
        y -= 25;
        const summaryLines = wrapText(analysisText, italicFont, 12, width - (margin * 2));
        summaryLines.forEach(line => {
             if (y < margin) { page = pdfDoc.addPage(); y = height - margin; }
             page.drawText(line, { x: margin + 10, y: y, font: italicFont, size: 12, color: rgb(0.2, 0.2, 0.2) });
             y -= lineHeight;
        });
        
        y -= 20;

        // Start new page if content is too long
        if (y < 300) {
            page = pdfDoc.addPage();
            y = height - margin;
        }


        page.drawText('Dashboard Stats', { x: margin, y: y, font: boldFont, size: 18, color: rgb(0, 0, 0) });
        y -= 25;

        for (const [key, value] of Object.entries(stats)) {
            page.drawText(`${key}: ${String(value)}`, { x: margin + 10, y: y, font: font, size: 12, color: rgb(0, 0, 0) });
            y -= 20;
        }

        y -= 20;
        page.drawText('Recent Conversations', { x: margin, y: y, font: boldFont, size: 18, color: rgb(0, 0, 0) });
        y -= 25;
        
        const tableHeader = ['Customer', 'Summary', 'Status'];
        const colWidths = [100, 300, 80];
        let x = margin + 10;

        tableHeader.forEach((header, i) => {
             page.drawText(header, { x: x, y: y, font: boldFont, size: 12, color: rgb(0,0,0) });
             x += colWidths[i];
        });
        y-=5;
        
        page.drawLine({ start: { x: margin, y: y }, end: { x: width - margin, y: y}, thickness: 1, color: rgb(0,0,0) });
        y -= 15;


        recentConversations.forEach(convo => {
            x = margin + 10;
            const summaryLinesWrapped = wrapText(String(convo.Summary), font, 10, colWidths[1] - 10);
            const rowHeight = Math.max(20, summaryLinesWrapped.length * 12);

            if (y < rowHeight + margin) { // New page for new row if not enough space
                page = pdfDoc.addPage();
                y = height - margin;
            }
            page.drawText(String(convo.Customer), { x: x, y: y, font: font, size: 10, color: rgb(0,0,0) });
            x += colWidths[0];
            
            let lineY = y;
            summaryLinesWrapped.forEach(line => {
                page.drawText(line, { x: x, y: lineY, font: font, size: 10, color: rgb(0,0,0) });
                lineY -= 12;
            })
            x += colWidths[1];
            page.drawText(String(convo.Status), { x: x, y: y, font: font, size: 10, color: rgb(0,0,0) });
            y -= (rowHeight + 8);
        });

        // This part with charts is complex and prone to errors.
        // It will be simplified or temporarily removed if issues persist.
        try {
            const page2 = pdfDoc.addPage();
            let y2 = height - 50;

            page2.drawText('Conversation Status Chart', { x: margin, y: y2, font: boldFont, size: 18, color: rgb(0,0,0) });
            y2 -= 40;

            const chartWidth = width - (margin * 2) - 50;
            const chartHeight = 150;
            const chartX = margin + 25;
            const chartY = y2 - chartHeight;
            
            const maxCount = Math.max(...conversationStatusData.map(d => d.count), 0) + 5;
            const barWidth = chartWidth / conversationStatusData.length / 2;
            
            conversationStatusData.forEach((item, index) => {
                const barHeight = item.count > 0 ? (item.count / maxCount) * chartHeight : 0;
                const barX = chartX + (chartWidth / conversationStatusData.length * index) + barWidth / 2;
                
                page2.drawRectangle({ x: barX, y: chartY, width: barWidth, height: barHeight, color: item.color });
                page2.drawText(item.status, {x: barX, y: chartY - 15, size: 10, font: font, color: rgb(0,0,0)});
                page2.drawText(item.count.toString(), {x: barX + barWidth/2 - 5, y: chartY + barHeight + 5, size: 10, font: font, color: rgb(0,0,0)})
            });

            y2 -= chartHeight + 60;

            page2.drawText('Agent Performance Chart', { x: margin, y: y2, font: boldFont, size: 18, color: rgb(0,0,0) });
            y2 -= 40;

            const agentChartY = y2 - chartHeight;
            const maxAgentTasks = Math.max(...agentPerformanceData.map(d => d.resolved + d.pending), 0) + 5;
            const agentBarWidth = chartWidth / agentPerformanceData.length / 2;
            const resolvedColor = rgb(0.2, 0.6, 0.8);
            const pendingColor = rgb(0.95, 0.6, 0.4);

            agentPerformanceData.forEach((item, index) => {
                const barX = chartX + (chartWidth / agentPerformanceData.length * index) + agentBarWidth / 2;
                const resolvedHeight = item.resolved > 0 ? (item.resolved / maxAgentTasks) * chartHeight : 0;
                const pendingHeight = item.pending > 0 ? (item.pending / maxAgentTasks) * chartHeight : 0;

                page2.drawRectangle({ x: barX, y: agentChartY, width: agentBarWidth, height: resolvedHeight, color: resolvedColor });
                page2.drawRectangle({ x: barX, y: agentChartY + resolvedHeight, width: agentBarWidth, height: pendingHeight, color: pendingColor });
                page2.drawText(item.agent, {x: barX, y: agentChartY - 15, size: 10, font: font, color: rgb(0,0,0)});
                page2.drawText((item.resolved+item.pending).toString(), {x: barX + agentBarWidth/2 - 5, y: agentChartY + resolvedHeight + pendingHeight + 5, size: 10, font: font, color: rgb(0,0,0)});
            });
        } catch (chartError) {
             console.error("Could not generate charts for PDF report:", chartError);
             // Continue without the chart page if it fails
        }


        const pdfBytes = await pdfDoc.saveAsBase64();
        return {
            fileContent: pdfBytes,
            fileName: 'report.pdf'
        };
    }
  }
);

    