
'use server';

import { z } from 'zod';
import { generateSpentTimeReport } from '@/ai/flows/generate-spent-time-report';


const RoleDataSchema = z.object({
  role: z.string(),
  conversationsByAgent: z.number(),
  conversationsByBot: z.number(),
  timeSpentByAgent: z.number(), // in minutes
  timeSpentByBot: z.number(), // in minutes
});

export type RoleData = z.infer<typeof RoleDataSchema>;

const MOCK_DATA: RoleData[] = [
  {
    role: 'Admin',
    conversationsByAgent: 25,
    conversationsByBot: 10,
    timeSpentByAgent: 300,
    timeSpentByBot: 50,
  },
  {
    role: 'Principal',
    conversationsByAgent: 15,
    conversationsByBot: 5,
    timeSpentByAgent: 200,
    timeSpentByBot: 25,
  },
  {
    role: 'Teacher',
    conversationsByAgent: 150,
    conversationsByBot: 80,
    timeSpentByAgent: 1800,
    timeSpentByBot: 400,
  },
  {
    role: 'Student',
    conversationsByAgent: 300,
    conversationsByBot: 500,
    timeSpentByAgent: 2500,
    timeSpentByBot: 1500,
  },
  {
    role: 'DLIS',
    conversationsByAgent: 5,
    conversationsByBot: 2,
    timeSpentByAgent: 60,
    timeSpentByBot: 10,
  },
];

export async function getSpentTimeData(): Promise<RoleData[]> {
  // In a real app, this data would be fetched from a database and processed.
  return new Promise((resolve) => setTimeout(() => resolve(MOCK_DATA), 500));
}

export async function downloadSpentTimeReport(input: { format: 'pdf' | 'xls' | 'csv', includeAnalysis: boolean }) {
    try {
        const result = await generateSpentTimeReport(input);
        return result;
    } catch (error) {
        console.error("Failed to generate spent time report:", error);
        throw new Error('Failed to generate report');
    }
}

    