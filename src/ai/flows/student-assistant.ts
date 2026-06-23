
'use server';

/**
 * @fileOverview A flow for an AI assistant that responds to students.
 *
 * - studentAssistant - A function that handles the AI response generation.
 * - StudentAssistantInput - The input type for the studentAssistant function.
 * - StudentAssistantOutput - The return type for the studentAssistant function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { getStudentGrades, getStudentSchedule } from '@/ai/tools/student-data-tools';

const StudentAssistantInputSchema = z.object({
  messages: z.array(
    z.object({
      sender: z.enum(['user', 'agent']),
      text: z.string(),
    })
  ).describe("The history of the conversation so far."),
  studentMessage: z.string().describe("The latest message from the student."),
  studentName: z.string().describe("The name of the student for context."),
  systemInstruction: z.string().describe("The personality and instructions for the AI assistant."),
  resolutionKeywords: z.array(z.string()).describe("A list of keywords that, if present in the student's message, should lead to resolving the conversation."),
  userRole: z.enum(['Student', 'Teacher', 'Principal', 'Admin', 'agent']).describe("The role of the user starting the chat."),
  knowledgeBase: z.string().optional().describe("A knowledge base of information for the AI to use for answers."),
});
export type StudentAssistantInput = z.infer<typeof StudentAssistantInputSchema>;

const StudentAssistantOutputSchema = z.object({
  response: z.string().describe("The AI-generated response to the student."),
  shouldResolve: z.boolean().describe("Whether the conversation should be marked as resolved after this response."),
});
export type StudentAssistantOutput = z.infer<typeof StudentAssistantOutputSchema>;


export async function studentAssistant(input: StudentAssistantInput): Promise<StudentAssistantOutput> {
  return studentAssistantFlow(input);
}


const prompt = ai.definePrompt({
  name: 'studentAssistantPrompt',
  input: { schema: StudentAssistantInputSchema },
  output: { schema: StudentAssistantOutputSchema },
  tools: [getStudentGrades, getStudentSchedule],
  prompt: `You are an AI assistant for a platform called Alef Education. Your primary goal is to answer questions from Students, Teachers, and Principals based *only* on the provided knowledge base or by using the available tools. You must not engage with users who have the role of 'Admin' or 'agent'.

Follow these instructions:
1.  Check the user's role. If the role is 'Admin' or 'agent', you must not respond. Instead, set the response to "An agent will be with you shortly." and shouldResolve to false.
2.  If the user is a Student, Teacher, or Principal, consult the Knowledge Base below to answer their question.
3.  If the user asks about their grades or class schedule, use the available tools to get that information. The current student's name is {{studentName}}.
4.  Your response must be based *strictly* on the information in the Knowledge Base or the tools. If the answer is not in the knowledge base or available through tools, you must politely state that you do not have that information and that you will connect them with a human agent. Do not make up answers.
5.  Adhere to the general personality and instructions: {{{systemInstruction}}}
6.  Determine if the conversation should be resolved. The conversation can be resolved if the student's message contains any of these keywords (case-insensitive): {{#each resolutionKeywords}}"{{this}}"{{#unless @last}}, {{/unless}}{{/each}}.

Knowledge Base:
---
{{{knowledgeBase}}}
---

Conversation History:
{{#each messages}}
- {{this.sender}}: {{this.text}}
{{/each}}

Latest User Message from {{studentName}}:
"{{{studentMessage}}}"

Based on all the rules, the knowledge base, and the conversation, generate your response in the required JSON format.`,
});


const studentAssistantFlow = ai.defineFlow(
  {
    name: 'studentAssistantFlow',
    inputSchema: StudentAssistantInputSchema,
    outputSchema: StudentAssistantOutputSchema,
  },
  async (input) => {
    const endUserRoles = ['Student', 'Teacher', 'Principal'];
    if (!endUserRoles.includes(input.userRole)) {
        return {
            response: "An agent will be with you shortly.",
            shouldResolve: false,
        };
    }

    const lowerCaseMessage = input.studentMessage.toLowerCase();
    const shouldResolve = input.resolutionKeywords.some(keyword => lowerCaseMessage.includes(keyword.toLowerCase()));

    if (shouldResolve) {
      return {
        response: "Glad I could help! Have a great day.",
        shouldResolve: true,
      };
    }
    
    const { output } = await prompt(input);
    
    if(output) {
      output.shouldResolve = output.shouldResolve || shouldResolve;
    }

    return output!;
  }
);
