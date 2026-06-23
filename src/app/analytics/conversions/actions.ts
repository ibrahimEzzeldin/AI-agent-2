
'use server';

import { getConversations } from '@/lib/actions';
import { generateConversionReport } from '@/ai/flows/generate-conversion-report';

export async function getConversionData() {
  const allConversations = await getConversations();
  return allConversations;
}

export async function downloadConversionReport(input: { format: 'pdf' | 'xls' | 'csv', includeAnalysis: boolean }) {
    try {
        const result = await generateConversionReport(input);
        return result;
    } catch (error) {
        console.error("Failed to generate conversion report:", error);
        // Re-throw a generic error to be caught by the client-side try/catch.
        // This prevents unhandled promise rejections on the server and provides
        // a clearer error path to the client.
        throw new Error('Failed to generate report');
    }
}

    