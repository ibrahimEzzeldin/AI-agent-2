
'use server';

/**
 * @fileOverview A categories analytics report generation AI agent.
 *
 * - generateCategoriesReport - A function that handles the report generation process.
 * - GenerateCategoriesReportInput - The input type for the generateCategoriesReport function.
 * - GenerateCategoriesReportOutput - The return type for the generateCategoriesReport function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { getCategoriesData } from '@/app/analytics/categories/actions';
import * as xlsx from 'xlsx';
import { PDFDocument, rgb, StandardFonts, PDFFont } from 'pdf-lib';
import { DateRange } from 'react-day-picker';

const GenerateCategoriesReportInputSchema = z.object({
  format: z.enum(['pdf', 'xls', 'csv']).describe('The format of the report to generate.'),
  tenants: z.array(z.string()).describe('List of tenants to filter by. Empty for all.'),
  roles: z.array(z.string()).describe('List of roles to filter by. Empty for all.'),
  includeAnalysis: z.boolean().optional().describe('Whether to include the AI-generated analysis in the report.'),
  dateRange: z.object({ from: z.date().optional(), to: z.date().optional() }).optional(),
  analysisOnly: z.boolean().optional().describe('If true, only generate and return the analysis text.'),
});
export type GenerateCategoriesReportInput = z.infer<typeof GenerateCategoriesReportInputSchema>;

const GenerateCategoriesReportOutputSchema = z.object({
  fileContent: z.string().optional().describe("The base64 encoded content of the generated report."),
  fileName: z.string().optional().describe("The name of the generated file."),
  analysisText: z.string().describe("The AI-generated analysis text.")
});
export type GenerateCategoriesReportOutput = z.infer<typeof GenerateCategoriesReportOutputSchema>;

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
                if(currentLine) lines.push(currentLine);
                currentLine = word;
            }
        }
        if(currentLine) lines.push(currentLine);
    }
    return lines.length > 0 ? lines : [''];
}

const analysisPrompt = ai.definePrompt({
    name: 'generateCategoryAnalysis',
    input: { schema: z.any() },
    output: { schema: z.object({ summary: z.string().optional() }) },
    prompt: `You are a data analyst AI. Based on the following issue category statistics for the selected period, generate a concise, insightful summary (2-3 paragraphs) as a JSON object with a single key "summary". Highlight the top 3 categories with the most issues and identify any significant trends or concentrations within specific tenants or roles. If the data is insufficient for analysis, return an empty string for the summary.

Data:
{{#each flatData}}
- Category: {{this.category}}, Tenant: {{this.tenant}}, Role: {{this.role}}, Count: {{this.count}}
{{/each}}

Grand Total Issues: {{grandTotal}}

Analysis:
`
});


export async function generateCategoriesReport(input: GenerateCategoriesReportInput): Promise<GenerateCategoriesReportOutput> {
  return generateCategoriesReportFlow(input);
}

const generateCategoriesReportFlow = ai.defineFlow(
  {
    name: 'generateCategoriesReportFlow',
    inputSchema: GenerateCategoriesReportInputSchema,
    outputSchema: GenerateCategoriesReportOutputSchema,
  },
  async (input) => {
    const allData = await getCategoriesData(input.dateRange);
    const { includeAnalysis = true, analysisOnly = false } = input;
    
    // Determine filtered tenants and roles
    let tenantsToProcess = allData.tenants;
    if (input.tenants.length > 0) {
        tenantsToProcess = tenantsToProcess.filter(t => input.tenants.includes(t.name));
    }
    tenantsToProcess = tenantsToProcess.map(t => ({
        ...t,
        roles: input.roles.length > 0 ? t.roles.filter(r => input.roles.includes(r)) : t.roles
    })).filter(t => t.roles.length > 0);


    // Create a flat structure for easier processing
    const flatData = allData.labels.flatMap(label =>
        tenantsToProcess.flatMap(tenant =>
            tenant.roles.map(role => {
                const count = allData.data[label]?.[`${tenant.name}_${role}`] ?? 0;
                return {
                    category: label,
                    tenant: tenant.name,
                    role: role,
                    count: count,
                };
            })
        )
    ).filter(item => item.count > 0);
    
    
    let analysisText = "AI analysis was not included in this report.";
    if (includeAnalysis) {
        if (flatData.length > 0) {
            const grandTotal = flatData.reduce((sum, item) => sum + item.count, 0);
            const { output } = await analysisPrompt({
               flatData: flatData,
               grandTotal
            });
            analysisText = output?.summary || "AI analysis could not be generated.";
        } else {
            analysisText = "No data available for AI analysis based on the current filters. Please select different filters or resolve more conversations with categories.";
        }
    }
    
    if (analysisOnly) {
        return { analysisText };
    }

    if (flatData.length === 0) {
        const noDataMessage = "No data available for the selected filters to generate a report.";
        
        if (input.format === 'pdf') {
            const pdfDoc = await PDFDocument.create();
            const page = pdfDoc.addPage();
            page.drawText(noDataMessage, { x: 50, y: page.getHeight() - 50, font: await pdfDoc.embedFont(StandardFonts.Helvetica), size: 12 });
            const pdfBytes = await pdfDoc.saveAsBase64();
            return {
                fileContent: pdfBytes,
                fileName: 'categories-analytics-report.pdf',
                analysisText
            };
        } else if (input.format === 'xls') {
             const wb = xlsx.utils.book_new();
             const ws = xlsx.utils.json_to_sheet([{ "Message": noDataMessage }]);
             xlsx.utils.book_append_sheet(wb, ws, "Data");
             const wbout = xlsx.write(wb, { bookType: 'xlsx', type: 'base64' });
             return {
                 fileContent: wbout,
                 fileName: 'categories-analytics-report.xlsx',
                 analysisText
             };
        } else { // csv
            const csv = xlsx.utils.sheet_to_csv(xlsx.utils.json_to_sheet([{ "Message": noDataMessage }]));
            const fileContent = Buffer.from(csv).toString('base64');
            return {
                fileContent: fileContent,
                fileName: 'categories-analytics-report.csv',
                analysisText
            };
        }
    }
    
    // Re-create the pivot table for export from the filtered flat data
    const categories = [...new Set(flatData.map(d => d.category))];
    const roleKeys = tenantsToProcess.flatMap(t => t.roles.map(r => `${t.name} - ${r}`));

    const reportTable = categories.map(category => {
        const row: Record<string, string | number> = { 'Category': category };
        let rowTotal = 0;
        roleKeys.forEach(roleKey => {
            const [tenantName, roleName] = roleKey.split(' - ');
            const item = flatData.find(d => d.category === category && d.tenant === tenantName && d.role === roleName);
            const count = item?.count ?? 0;
            row[roleKey] = count;
            rowTotal += count;
        });
        row['Total'] = rowTotal;
        return row;
    });

    const totalsRow: Record<string, string | number> = { 'Category': 'Total' };
    let finalGrandTotal = 0;
    roleKeys.forEach(roleKey => {
        const colTotal = reportTable.reduce((sum, row) => sum + (row[roleKey] as number), 0);
        totalsRow[roleKey] = colTotal;
        finalGrandTotal += colTotal;
    });
    totalsRow['Total'] = finalGrandTotal;
    reportTable.push(totalsRow);


    if (input.format === 'xls') {
      const wb = xlsx.utils.book_new();
      if (includeAnalysis) {
        const wsAnalysis = xlsx.utils.json_to_sheet([{ "AI-Generated Analysis": analysisText }]);
        xlsx.utils.book_append_sheet(wb, wsAnalysis, "AI Analysis");
      }
      const wsData = xlsx.utils.json_to_sheet(reportTable);
      xlsx.utils.book_append_sheet(wb, wsData, "Categories Data");
      const wbout = xlsx.write(wb, { bookType: 'xlsx', type: 'base64' });
      
      return {
          fileContent: wbout,
          fileName: 'categories-analytics-report.xlsx',
          analysisText
      }
    } else if (input.format === 'csv') {
        const wsData = xlsx.utils.json_to_sheet(reportTable);
        let csv = xlsx.utils.sheet_to_csv(wsData);

        if (includeAnalysis) {
            const analysisHeader = "AI-Generated Analysis";
            // Escape quotes in analysis text for CSV
            const escapedAnalysis = `"${analysisText.replace(/"/g, '""')}"`;
            csv = `"${analysisHeader}"\n${escapedAnalysis}\n\n${csv}`;
        }
        
        const fileContent = Buffer.from(csv).toString('base64');
        return {
            fileContent: fileContent,
            fileName: 'categories-analytics-report.csv',
            analysisText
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

        page.drawText('Categories Analytics Report', { x: margin, y: y, font: boldFont, size: 24 });
        y -= 30;
        
        if (includeAnalysis) {
            page.drawText('AI-Generated Analysis', { x: margin, y: y, font: boldFont, size: 16 });
            y -= 20;
            const summaryLines = wrapText(analysisText, font, 10, width - (margin * 2));
            summaryLines.forEach(line => {
                 if (y < margin) { page = pdfDoc.addPage(); y = height - margin; }
                 page.drawText(line, { x: margin + 10, y: y, font: font, size: 10, color: rgb(0.2, 0.2, 0.2) });
                 y -= lineHeight;
            });
            y -= 20;
        }
        
        if (y < 200) { // Check if there's enough space for the table
            page = pdfDoc.addPage();
            y = height - margin;
        }

        page.drawText('Detailed Report', { x: margin, y: y, font: boldFont, size: 16 });
        y -= 25;

        const baseColWidth = 55;
        const categoryColWidth = 120;
        const totalColWidth = 50;
        const columnKeys = ['Category', ...roleKeys, 'Total'];
        const columnWidths = [categoryColWidth, ...roleKeys.map(() => baseColWidth), totalColWidth];
        
        // Header
        let x = margin;
        columnKeys.forEach((header, i) => {
            page.drawText(header, { x: x, y, font: boldFont, size: 7 });
            x += columnWidths[i];
        });
        y -= 15;
        
        // Data Rows
        reportTable.forEach(row => {
            if (y < margin) { page = pdfDoc.addPage(); y = height - margin; }
            let x = margin;
            const isTotalRow = row.Category === 'Total';
            const currentFont = isTotalRow ? boldFont : font;

            columnKeys.forEach((key, i) => {
                const text = String(row[key] ?? '0');
                const textWidth = currentFont.widthOfTextAtSize(text, 7);
                
                 if(key === 'Category') {
                     page.drawText(text, { x, y, font: currentFont, size: 7 });
                 } else {
                     const cellX = x + (columnWidths[i] / 2) - (textWidth / 2); // Center align
                     page.drawText(text, { x: cellX, y, font: currentFont, size: 7 });
                 }
                x += columnWidths[i];
            });

            y -= 12;
        });

        const pdfBytes = await pdfDoc.saveAsBase64();
        return {
            fileContent: pdfBytes,
            fileName: 'categories-analytics-report.pdf',
            analysisText
        };
    }
  }
);

    