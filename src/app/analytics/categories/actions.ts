

'use server';

import { z } from 'zod';
import { generateCategoriesReport } from '@/ai/flows/generate-categories-report';
import { getConversations } from '@/lib/actions';
import { getCategoryLabels } from '@/lib/actions';
import { DateRange } from 'react-day-picker';

const CategoryDataSchema = z.object({
  labels: z.array(z.string()),
  tenants: z.array(
    z.object({
      name: z.string(),
      roles: z.array(z.string()),
    })
  ),
  data: z.record(z.record(z.number())),
});

export type CategoryData = z.infer<typeof CategoryDataSchema>;

const DateRangeSchema = z.object({
    from: z.date().optional(),
    to: z.date().optional(),
}).optional();

export async function getCategoriesData(dateRange?: DateRange): Promise<CategoryData> {
  let conversations = await getConversations();
  const rawLabels = await getCategoryLabels();
  const labels = rawLabels.map(l => l.label);

  if (dateRange?.from) {
      conversations = conversations.filter(c => new Date(c.messages[0].timestamp) >= dateRange.from!);
  }
   if (dateRange?.to) {
      // Add one day to the 'to' date to make the range inclusive
      const inclusiveToDate = new Date(dateRange.to);
      inclusiveToDate.setDate(inclusiveToDate.getDate() + 1);
      conversations = conversations.filter(c => new Date(c.messages[0].timestamp) < inclusiveToDate);
  }

  const tenantMap: Record<string, Set<string>> = {};
  const data: Record<string, Record<string, number>> = {};

  // Initialize data object for all possible labels
  labels.forEach(label => {
    data[label] = {};
  });

  // Populate data from real conversations and discover tenants/roles
  conversations.forEach(convo => {
    const tenantName = convo.user.tenant;
    const roleName = convo.user.role;
    const category = convo.category;

    if (tenantName && roleName) {
      if (!tenantMap[tenantName]) {
        tenantMap[tenantName] = new Set();
      }
      tenantMap[tenantName].add(roleName);

      if (category && data[category]) {
        const key = `${tenantName}_${roleName}`;
        if (!data[category][key]) {
          data[category][key] = 0;
        }
        data[category][key]++;
      }
    }
  });

  // Format tenants for the output
  const tenants = Object.entries(tenantMap).map(([name, rolesSet]) => ({
    name,
    roles: Array.from(rolesSet).sort(),
  })).sort((a,b) => a.name.localeCompare(b.name));

  return {
    labels,
    tenants,
    data,
  };
}


export async function downloadCategoriesReport(input: { format: 'pdf' | 'xls' | 'csv', tenants: string[], roles: string[], includeAnalysis: boolean, dateRange?: DateRange, analysisOnly?: boolean }) {
    try {
        const result = await generateCategoriesReport(input);
        return result;
    } catch (error) {
        console.error("Failed to generate categories report:", error);
        throw new Error('Failed to generate report');
    }
}

    
