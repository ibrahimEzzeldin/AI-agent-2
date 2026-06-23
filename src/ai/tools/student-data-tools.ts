
'use server';
/**
 * @fileOverview Defines AI tools for retrieving student data like grades and schedules.
 * These tools can be used by Genkit flows to provide contextual information to the AI model.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

// Mock data for demonstration purposes.
// In a real application, this data would come from a database.
const mockDatabase = {
    "Alice Johnson": {
        grades: [
            { subject: "Math", grade: "A" },
            { subject: "Science", grade: "B+" },
            { subject: "History", grade: "A-" }
        ],
        schedule: [
            { day: "Monday", time: "10:00 AM", course: "Algebra II" },
            { day: "Tuesday", time: "1:00 PM", course: "Chemistry Lab" },
            { day: "Wednesday", time: "10:00 AM", course: "Algebra II" },
            { day: "Thursday", time: "1:00 PM", course: "Chemistry Lab" },
            { day: "Friday", time: "10:00 AM", course: "World History" },
        ]
    }
}

/**
 * Defines a tool for retrieving a student's grades.
 * The AI model can invoke this tool when a student asks about their grades.
 */
export const getStudentGrades = ai.defineTool(
    {
        name: 'getStudentGrades',
        description: "Get the recent grades for a specific student.",
        inputSchema: z.object({
            studentName: z.string().describe("The full name of the student.")
        }),
        outputSchema: z.array(
            z.object({
                subject: z.string(),
                grade: z.string(),
            })
        )
    },
    async (input) => {
        console.log(`[Tool] Getting grades for: ${input.studentName}`);
        // In a real application, you would query your database here.
        const studentData = (mockDatabase as any)[input.studentName];
        return studentData?.grades || [];
    }
);

/**
 * Defines a tool for retrieving a student's class schedule.
 * The AI model can invoke this tool when a student asks about their classes.
 */
export const getStudentSchedule = ai.defineTool(
    {
        name: 'getStudentSchedule',
        description: "Get the weekly class schedule for a specific student.",
        inputSchema: z.object({
            studentName: z.string().describe("The full name of the student.")
        }),
        outputSchema: z.array(
            z.object({
                day: z.string(),
                time: z.string(),
                course: z.string()
            })
        )
    },
    async (input) => {
        console.log(`[Tool] Getting schedule for: ${input.studentName}`);
        // In a real application, you would query your database here.
        const studentData = (mockDatabase as any)[input.studentName];
        return studentData?.schedule || [];
    }
);
