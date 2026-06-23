
'use server';

import { generateUserLogsReport } from "@/ai/flows/generate-user-logs-report";

export async function downloadUserLogsReport(input: { format: 'pdf' | 'xls' | 'csv' }) {
  try {
    const result = await generateUserLogsReport(input);
    return result;
  } catch (error) {
    console.error('Error generating user logs report:', error);
    return {
      fileContent: '',
      fileName: 'error-report.txt'
    };
  }
}
