

import { config } from 'dotenv';
config();

import '@/ai/flows/suggested-response.ts';
import '@/ai/flows/summarize-conversation.ts';
import '@/ai/flows/generate-report.ts';
import '@/ai/flows/generate-satisfaction-report.ts';
import '@/ai/flows/generate-conversion-report.ts';
import '@/ai/flows/generate-categories-report.ts';
import '@/ai/flows/send-email.ts';
import '@/ai/flows/generate-spent-time-report.ts';
import '@/ai/flows/generate-user-logs-report.ts';
import '@/ai/flows/student-assistant.ts';
import '@/ai/tools/student-data-tools.ts';

    
