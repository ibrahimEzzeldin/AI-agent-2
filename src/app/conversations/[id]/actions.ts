
'use server';

import { suggestResponse } from '@/ai/flows/suggested-response';
import { sendEmail } from '@/ai/flows/send-email';
import { getConversationById, updateConversationStatus, setConversationTicketStatus } from '@/lib/actions';

export async function getSuggestion(conversationHistory: string) {
  try {
    const result = await suggestResponse({
      message:
        'Generate a helpful response for the agent based on the conversation.',
      context: conversationHistory,
    });
    return result.response;
  } catch (error) {
    console.error('Error getting suggestion:', error);
    return "Sorry, I couldn't generate a suggestion at this time.";
  }
}

export async function resolveAndEmailConversation(
  conversationId: string,
  ticketNumber: string,
  additionalNotes: string,
  category: string
) {
  const conversation = await getConversationById(conversationId);
  if (!conversation) {
    throw new Error('Conversation not found');
  }

  const { user, messages } = conversation;

  const subject = `Conversation with ${user.name} - Ticket: ${ticketNumber || 'N/A'}`;
  const transcript = messages
    .map((m) => `[${m.timestamp}] ${m.sender}: ${m.text}`)
    .join('\n');

  const body = `
        <h2>Conversation Transcript</h2>
        <p><strong>User:</strong> ${user.name} (${user.email})</p>
        <p><strong>Role:</strong> ${user.role}</p>
        <p><strong>Last Seen:</strong> ${user.lastSeen}</p>
        <p><strong>Ticket Number:</strong> ${ticketNumber || 'N/A'}</p>
        <p><strong>Category:</strong> ${category}</p>
        
        <h3>Additional Agent Notes:</h3>
        <p>${additionalNotes || 'None'}</p>

        <hr>

        <h3>Full Transcript:</h3>
        <pre>${transcript}</pre>
    `;

  try {
    await sendEmail({
      to: 'helpdesk@alefeducation.com',
      subject,
      body,
    });

    // Update status to closed and set category, even if already closed
    await updateConversationStatus(conversationId, 'closed', 'Support Agent', category);
    await setConversationTicketStatus(conversationId, true);

    return { success: true, message: 'Email sent successfully!' };
  } catch (error) {
    console.error('Error sending email:', error);
    return {
      success: false,
      message: "Failed to send email. Please try again.",
    };
  }
}
