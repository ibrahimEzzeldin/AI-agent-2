
'use server';

import { generateReport } from '@/ai/flows/generate-report';

export async function downloadReport(format: 'pdf' | 'xls' | 'csv') {
  try {
    const result = await generateReport({ format });
    return result;
  } catch (error) {
    console.error('Error generating report:', error);
    return {
      fileContent: Buffer.from(`Sorry, I couldn't generate a report at this time.`).toString('base64'),
      fileName: 'error.txt'
    };
  }
}
