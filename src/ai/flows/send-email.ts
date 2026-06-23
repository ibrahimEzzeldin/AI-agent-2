
'use server';

/**
 * @fileOverview A utility flow for sending emails.
 *
 * - sendEmail - A function that handles sending an email via Resend.
 * - SendEmailInput - The input type for the sendEmail function.
 * - SendEmailOutput - The return type for the sendEmail function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { Resend } from 'resend';

const SendEmailInputSchema = z.object({
  to: z.string().email().describe('The recipient email address.'),
  subject: z.string().describe('The subject of the email.'),
  body: z.string().describe('The HTML body of the email.'),
});
export type SendEmailInput = z.infer<typeof SendEmailInputSchema>;

const SendEmailOutputSchema = z.object({
  success: z.boolean(),
  messageId: z.string().optional(),
});
export type SendEmailOutput = z.infer<typeof SendEmailOutputSchema>;

// IMPORTANT: For production, you must replace 'yourdomain.com' with a domain
// you have verified in your Resend account.
// The `onboarding@resend.dev` address is for testing and development purposes ONLY.
// With an unverified domain, Resend only allows sending emails TO your own registered email address.
const FROM_EMAIL = 'Alef Agent AI <onboarding@resend.dev>';


export async function sendEmail(
  input: SendEmailInput
): Promise<SendEmailOutput> {
  return sendEmailFlow(input);
}

const sendEmailFlow = ai.defineFlow(
  {
    name: 'sendEmailFlow',
    inputSchema: SendEmailInputSchema,
    outputSchema: SendEmailOutputSchema,
  },
  async (input) => {
    // Using a dedicated transactional email service like Resend is the recommended
    // approach for sending application emails (e.g., welcome, password reset).
    // While the Gmail API can send emails, it's designed for interacting with
    // individual user mailboxes and has stricter sending limits.

    if (!process.env.RESEND_API_KEY) {
      console.error('RESEND_API_KEY is not set. Email will not be sent.');
      // Throw an error to ensure the calling function knows about the failure.
      throw new Error('Email sending is not configured. The RESEND_API_KEY is missing.');
    }

    const resend = new Resend(process.env.RESEND_API_KEY);

    try {
      const { data, error } = await resend.emails.send({
        from: FROM_EMAIL,
        to: [input.to],
        subject: input.subject,
        html: input.body,
      });

      if (error) {
        console.error('Resend API Error:', error);
        throw new Error(error.message);
      }

      return { success: true, messageId: data?.id };
    } catch (error) {
      console.error('Failed to send email:', error);
      throw error;
    }
  }
);
