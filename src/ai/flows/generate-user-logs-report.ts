
'use server';

/**
 * @fileOverview A user logs report generation AI agent.
 *
 * - generateUserLogsReport - A function that handles the report generation process.
 * - GenerateUserLogsReportInput - The input type for the generateUserLogsReport function.
 * - GenerateUserLogsReportOutput - The return type for the generateUserLogsReport function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { getUserLogs } from '@/lib/actions';
import * as xlsx from 'xlsx';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import type { PDFFont } from 'pdf-lib';

const GenerateUserLogsReportInputSchema = z.object({
  format: z.enum(['pdf', 'xls', 'csv']).describe('The format of the report to generate.'),
});
export type GenerateUserLogsReportInput = z.infer<typeof GenerateUserLogsReportInputSchema>;

const GenerateUserLogsReportOutputSchema = z.object({
  fileContent: z.string().describe("The base64 encoded content of the generated report."),
  fileName: z.string().describe("The name of the generated file."),
});
export type GenerateUserLogsReportOutput = z.infer<typeof GenerateUserLogsReportOutputSchema>;

// A safer, more robust text wrapping function.
function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
    const lines: string[] = [];
    if (!text) return [''];

    const words = text.split(' ');
    let currentLine = '';

    for (const word of words) {
        // This is a failsafe for very long words (e.g., a long token without spaces)
        let processedWord = word;
        while (font.widthOfTextAtSize(processedWord, fontSize) > maxWidth) {
            let breakPoint = 0;
            for(let i = 1; i < processedWord.length; i++){
                if(font.widthOfTextAtSize(processedWord.substring(0, i), fontSize) > maxWidth){
                    breakPoint = i - 1;
                    break;
                }
            }
            // If the word is still too long, we forcefully break it.
            if(breakPoint === 0) breakPoint = Math.floor(maxWidth / (fontSize * 0.6));

            lines.push(processedWord.substring(0, breakPoint));
            processedWord = processedWord.substring(breakPoint);
        }

        const testLine = currentLine ? `${currentLine} ${processedWord}` : processedWord;
        if (font.widthOfTextAtSize(testLine, fontSize) < maxWidth) {
            currentLine = testLine;
        } else {
            lines.push(currentLine);
            currentLine = processedWord;
        }
    }
    if (currentLine) {
        lines.push(currentLine);
    }
    return lines.length > 0 ? lines : [''];
}

export async function generateUserLogsReport(input: GenerateUserLogsReportInput): Promise<GenerateUserLogsReportOutput> {
  return generateUserLogsReportFlow(input);
}

const generateUserLogsReportFlow = ai.defineFlow(
  {
    name: 'generateUserLogsReportFlow',
    inputSchema: GenerateUserLogsReportInputSchema,
    outputSchema: GenerateUserLogsReportOutputSchema,
  },
  async (input) => {
    const logs = await getUserLogs();

    const reportData = logs.map(log => ({
      Timestamp: String(log.timestamp ?? ''),
      Agent: String(log.agent ?? ''),
      User: String(log.user ?? ''),
      Action: String(log.action ?? ''),
      Details: String(log.details ?? ''),
    }));

    if (input.format === 'xls') {
      const ws = xlsx.utils.json_to_sheet(reportData);
      const wb = xlsx.utils.book_new();
      xlsx.utils.book_append_sheet(wb, ws, "User Logs");
      const wbout = xlsx.write(wb, { bookType: 'xlsx', type: 'base64' });
      return {
          fileContent: wbout,
          fileName: 'user-logs-report.xlsx'
      }
    } else if (input.format === 'csv') {
        const ws = xlsx.utils.json_to_sheet(reportData);
        const csv = xlsx.utils.sheet_to_csv(ws);
        const fileContent = Buffer.from(csv).toString('base64');
        return {
            fileContent: fileContent,
            fileName: 'user-logs-report.csv'
        }
    } else { // PDF
        const pdfDoc = await PDFDocument.create();
        let page = pdfDoc.addPage();
        const { width, height } = page.getSize();
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        
        const margin = 50;
        let y = height - margin;

        page.drawText('User Management Logs', { x: margin, y, font: boldFont, size: 18 });
        y -= 30;

        const tableTop = y;
        const columnWidths = [110, 80, 80, 60, 170];
        const headers = ['Timestamp', 'Agent', 'User', 'Action', 'Details'];
        const rowLineHeight = 12;

        // Draw header
        let x = margin;
        headers.forEach((header, i) => {
            page.drawText(header, { x: x, y, font: boldFont, size: 10 });
            x += columnWidths[i];
        });
        y -= (rowLineHeight + 5);
        page.drawLine({ start: { x: margin, y: y + 2 }, end: { x: width - margin, y: y + 2 }, thickness: 0.5 });
        y -= 2;

        // Draw rows
        for (const log of reportData) {
            const detailsLines = wrapText(log.Details, font, 8, columnWidths[4]);
            const rowHeight = Math.max(rowLineHeight, detailsLines.length * 10) + 8; // + padding

            // Check for page break BEFORE drawing
            if (y - rowHeight < margin) {
                page = pdfDoc.addPage();
                y = height - margin; // Reset y
                 let hx = margin;
                headers.forEach((header, i) => {
                    page.drawText(header, { x: hx, y, font: boldFont, size: 10 });
                    hx += columnWidths[i];
                });
                y -= (rowLineHeight + 5);
                page.drawLine({ start: { x: margin, y: y + 2 }, end: { x: width - margin, y: y + 2 }, thickness: 0.5 });
                y -= 2;
            }

            const rowY = y;
            let colX = margin;

            page.drawText(log.Timestamp, { x: colX, y: rowY - 10, font, size: 8 });
            colX += columnWidths[0];
            page.drawText(log.Agent, { x: colX, y: rowY - 10, font, size: 8 });
            colX += columnWidths[1];
            page.drawText(log.User, { x: colX, y: rowY - 10, font, size: 8 });
            colX += columnWidths[2];
            page.drawText(log.Action, { x: colX, y: rowY - 10, font, size: 8 });
            colX += columnWidths[3];
            
            let lineY = rowY - 10;
            detailsLines.forEach(line => {
                page.drawText(line, { x: colX, y: lineY, font, size: 8 });
                lineY -= 10;
            });
            
            y -= rowHeight;
            page.drawLine({ start: { x: margin, y: y }, end: { x: width - margin, y: y }, thickness: 0.5, color: rgb(0.8, 0.8, 0.8) });
        }
        
        const pdfBytes = await pdfDoc.saveAsBase64();
        return {
            fileContent: pdfBytes,
            fileName: 'user-logs-report.pdf'
        };
    }
  }
);
