
'use server';

/**
 * @fileOverview A satisfaction report generation AI agent.
 *
 * - generateSatisfactionReport - A function that handles the report generation process.
 * - GenerateSatisfactionReportInput - The input type for the generateSatisfactionReport function.
 * - GenerateSatisfactionReportOutput - The return type for the generateSatisfactionReport function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { getSatisfactionRatings } from '@/lib/actions';
import * as xlsx from 'xlsx';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import type { PDFFont } from 'pdf-lib';

const GenerateSatisfactionReportInputSchema = z.object({
  format: z.enum(['pdf', 'xls', 'csv']).describe('The format of the report to generate.'),
});
export type GenerateSatisfactionReportInput = z.infer<typeof GenerateSatisfactionReportInputSchema>;

const GenerateSatisfactionReportOutputSchema = z.object({
  fileContent: z.string().describe("The base64 encoded content of the generated report."),
  fileName: z.string().describe("The name of the generated file."),
});
export type GenerateSatisfactionReportOutput = z.infer<typeof GenerateSatisfactionReportOutputSchema>;

// Helper function to wrap text for PDF cells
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
                if(currentLine.length > 0) lines.push(currentLine);
                currentLine = word;
            }
        }
        if (currentLine.length > 0) lines.push(currentLine);
    }
    return lines.length > 0 ? lines : [''];
}


export async function generateSatisfactionReport(input: GenerateSatisfactionReportInput): Promise<GenerateSatisfactionReportOutput> {
  return generateSatisfactionReportFlow(input);
}

const generateSatisfactionReportFlow = ai.defineFlow(
  {
    name: 'generateSatisfactionReportFlow',
    inputSchema: GenerateSatisfactionReportInputSchema,
    outputSchema: GenerateSatisfactionReportOutputSchema,
  },
  async (input) => {
    const ratings = await getSatisfactionRatings();

    const reportData = ratings.map(r => ({
        Name: r.userName,
        Email: r.userEmail,
        Agent: r.agentName,
        Rating: r.rating,
        Comment: r.comment,
        ConversationID: r.conversationId,
    }));
    
    if (input.format === 'xls') {
      const ws = xlsx.utils.json_to_sheet(reportData);
      const wb = xlsx.utils.book_new();
      xlsx.utils.book_append_sheet(wb, ws, "Customer Satisfaction");
      const wbout = xlsx.write(wb, { bookType: 'xlsx', type: 'base64' });
      
      return {
          fileContent: wbout,
          fileName: 'satisfaction-report.xlsx'
      }
    } else if (input.format === 'csv') {
        const ws = xlsx.utils.json_to_sheet(reportData);
        const csv = xlsx.utils.sheet_to_csv(ws);
        const fileContent = Buffer.from(csv).toString('base64');
        return {
            fileContent: fileContent,
            fileName: 'satisfaction-report.csv'
        }
    } else {
        const pdfDoc = await PDFDocument.create();
        let page = pdfDoc.addPage();
        const { width, height } = page.getSize();
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        
        let y = height - 50;
        const margin = 40;

        page.drawText('Customer Satisfaction Report', {
            x: margin,
            y: y,
            font: boldFont,
            size: 24,
            color: rgb(0, 0, 0),
        });
        y -= 40;

        const tableHeader = ['Name', 'Agent', 'Rating', 'Comment'];
        const colWidths = [120, 100, 50, 250];
        let x = margin;
        const lineHeight = 10 * 1.2;

        tableHeader.forEach((header, i) => {
             page.drawText(header, { x: x, y: y, font: boldFont, size: 12, color: rgb(0,0,0) });
             x += colWidths[i];
        });
        y-=5;
        
        page.drawLine({
            start: { x: margin - 5, y: y },
            end: { x: width - margin + 5, y: y},
            thickness: 1,
            color: rgb(0,0,0)
        })
        y -= 15;

        for (const rating of ratings) {
            const commentLines = wrapText(String(rating.comment || '-'), font, 10, colWidths[3]);
            const rowHeight = Math.max(25, commentLines.length * lineHeight + 10);
            
            if (y < margin + rowHeight) {
                page = pdfDoc.addPage();
                y = height - margin;
            }
            x = margin;
            page.drawText(String(rating.userName), { x: x, y: y, font: font, size: 10, color: rgb(0,0,0) });
            x += colWidths[0];
            page.drawText(String(rating.agentName), { x: x, y: y, font: font, size: 10, color: rgb(0,0,0) });
            x += colWidths[1];
            page.drawText(String(rating.rating), { x: x, y: y, font: font, size: 10, color: rgb(0,0,0) });
            x += colWidths[2];

            let lineY = y;
            commentLines.forEach(line => {
                page.drawText(line, { x: x, y: lineY, font: font, size: 10, color: rgb(0,0,0) });
                lineY -= lineHeight;
            });
            
            y -= rowHeight;
        }

        // Add chart page
        try {
            const chartPage = pdfDoc.addPage();
            const { width: chartPageWidth, height: chartPageHeight } = chartPage.getSize();
            let chartY = chartPageHeight - 50;

            chartPage.drawText('Customer Satisfaction Chart', {
                x: margin,
                y: chartY,
                font: boldFont,
                size: 24,
                color: rgb(0, 0, 0),
            });
            chartY -= 50;

            const ratingCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
            ratings.forEach(r => {
                if (r.rating >=1 && r.rating <= 5) {
                    ratingCounts[r.rating as keyof typeof ratingCounts]++;
                }
            });

            const chartData = [
                { label: '5 Stars', count: ratingCounts[5], color: rgb(0.1, 0.6, 0.1) },
                { label: '4 Stars', count: ratingCounts[4], color: rgb(0.5, 0.8, 0.2) },
                { label: '3 Stars', count: ratingCounts[3], color: rgb(1, 0.9, 0.4) },
                { label: '2 Stars', count: ratingCounts[2], color: rgb(1, 0.6, 0) },
                { label: '1 Star', count: ratingCounts[1], color: rgb(0.8, 0.2, 0.2) },
            ];
            
            const totalRatings = ratings.length;
            const centerX = chartPageWidth / 2 - 100;
            const centerY = chartY - 150;
            const radius = 100;
            let startAngle = 0;

            if (totalRatings > 0) {
                chartData.forEach(data => {
                    if (data.count > 0) {
                        const angle = (data.count / totalRatings) * (2 * Math.PI); // angle in radians
                        const endAngle = startAngle + angle;
                        
                        chartPage.moveTo(centerX, centerY);
                        chartPage.arc(centerX, centerY, radius, startAngle, endAngle);
                        chartPage.closePath();
                        chartPage.fill(data.color);
                        
                        startAngle = endAngle;
                    }
                });
            } else {
                chartPage.drawCircle({
                    x: centerX,
                    y: centerY,
                    radius: radius,
                    color: rgb(0.9, 0.9, 0.9)
                })
                chartPage.drawText("No rating data available", {
                    x: centerX - 60,
                    y: centerY,
                    font: font,
                    size: 12,
                    color: rgb(0, 0, 0),
                });
            }

            // Draw Legend
            let legendX = centerX + radius + 50;
            let legendY = centerY + radius - 10;
            chartPage.drawText('Legend', {
                x: legendX,
                y: legendY,
                font: boldFont,
                size: 14,
                color: rgb(0,0,0)
            });
            legendY -= 20;

            chartData.forEach(data => {
                chartPage.drawRectangle({
                    x: legendX,
                    y: legendY,
                    width: 15,
                    height: 15,
                    color: data.color,
                });
                chartPage.drawText(`${data.label}: ${data.count}`, {
                    x: legendX + 25,
                    y: legendY + 2,
                    font: font,
                    size: 12,
                    color: rgb(0,0,0)
                });
                legendY -= 25;
            });
        } catch(chartError) {
            console.error("Could not generate satisfaction chart:", chartError);
        }

        const pdfBytes = await pdfDoc.saveAsBase64();
        return {
            fileContent: pdfBytes,
            fileName: 'satisfaction-report.pdf'
        };
    }
  }
);

    