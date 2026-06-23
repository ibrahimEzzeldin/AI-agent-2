
'use server';

/**
 * @fileOverview Utility flow for sending emails via Gmail (SMTP / nodemailer).
 *
 * - sendEmail - Sends an email through a Gmail account using an App Password.
 * - SendEmailInput / SendEmailOutput - I/O types.
 *
 * Configure with env vars:
 *   GMAIL_USER          - the sending Gmail address (e.g. you@gmail.com)
 *   GMAIL_APP_PASSWORD  - a Google "App Password" (requires 2FA on the account)
 *   GMAIL_FROM_NAME     - optional display name (default "Alef Agent AI")
 *
 * When credentials are absent the send is *simulated* (logged, not delivered)
 * so local development keeps working without secrets.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import nodemailer from 'nodemailer';

const SendEmailInputSchema = z.object({
  to: z.string().email().describe('The recipient email address.'),
  subject: z.string().describe('The subject of the email.'),
  body: z.string().describe('The HTML body of the email.'),
});
export type SendEmailInput = z.infer<typeof SendEmailInputSchema>;

const SendEmailOutputSchema = z.object({
  success: z.boolean(),
  messageId: z.string().optional(),
  simulated: z.boolean().optional(),
});
export type SendEmailOutput = z.infer<typeof SendEmailOutputSchema>;

export async function sendEmail(input: SendEmailInput): Promise<SendEmailOutput> {
  return sendEmailFlow(input);
}

const sendEmailFlow = ai.defineFlow(
  {
    name: 'sendEmailFlow',
    inputSchema: SendEmailInputSchema,
    outputSchema: SendEmailOutputSchema,
  },
  async (input) => {
    const user = process.env.GMAIL_USER;
    const pass = process.env.GMAIL_APP_PASSWORD;
    const fromName = process.env.GMAIL_FROM_NAME || 'Alef Agent AI';

    // Dev fallback: no credentials -> simulate instead of throwing.
    if (!user || !pass) {
      console.warn(
        `[sendEmail] GMAIL_USER/GMAIL_APP_PASSWORD not set. Simulating email to ${input.to}: "${input.subject}"`
      );
      return { success: true, simulated: true, messageId: 'simulated' };
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
    });

    try {
      const info = await transporter.sendMail({
        from: `${fromName} <${user}>`,
        to: input.to,
        subject: input.subject,
        html: input.body,
      });
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('[sendEmail] Gmail send failed:', error);
      throw error;
    }
  }
);
