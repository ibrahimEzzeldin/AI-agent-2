
'use server';

import { getSatisfactionRatings as getData } from '@/lib/actions';
import { generateSatisfactionReport } from '@/ai/flows/generate-satisfaction-report';
import { redirect } from 'next/navigation';

export async function getSatisfactionRatings() {
  return getData();
}

export async function downloadSatisfactionReport(input: { format: 'pdf' | 'xls' | 'csv' }) {
  try {
    const result = await generateSatisfactionReport(input);
    return result;
  } catch (error) {
    console.error('Error generating satisfaction report:', error);
    return {
      fileContent: Buffer.from(`Sorry, I couldn't generate a report at this time.`).toString('base64'),
      fileName: 'error.txt'
    };
  }
}

// Rename page.tsx to satisfaction/page.tsx and redirect from the old analytics page.
// The new page is at src/app/analytics/satisfaction/page.tsx
export async function navigate() {
    redirect('/analytics/satisfaction');
}
