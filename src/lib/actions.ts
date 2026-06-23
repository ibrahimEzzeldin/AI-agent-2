
'use server';

import 'dotenv/config';
import type { Conversation, User, CannedResponse, FAQ, UserLog, SatisfactionRating, Category, SentEmail } from "./types";
import { Resend } from 'resend';
import admin from 'firebase-admin';
import type { Auth } from 'firebase-admin/auth';
import { v4 as uuidv4 } from 'uuid';
import { sendEmail as sendEmailFlow } from '@/ai/flows/send-email';

// --- Firebase Admin SDK Initialization ---
let firebaseInitialized = false;

function ensureFirebaseInitialized(): boolean {
    if (firebaseInitialized && admin.apps.length > 0) {
        return true;
    }

    const serviceAccountKey = process.env.SERVICE_ACCOUNT_KEY;

    if (!serviceAccountKey || serviceAccountKey.trim() === '') {
        console.warn('WARNING: SERVICE_ACCOUNT_KEY environment variable is not set. Firebase Admin SDK not initialized. Using mock data.');
        return false;
    }
    
    if (admin.apps.length > 0) {
        firebaseInitialized = true;
        return true;
    }

    try {
        const serviceAccount = JSON.parse(serviceAccountKey);
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });
        console.log("Firebase Admin SDK initialized successfully.");
        firebaseInitialized = true;
        return true;
    } catch (error: any) {
        console.error('Firebase Admin initialization error:', error.message);
        // Do not throw an error, instead return false to allow fallback to mock data
        firebaseInitialized = false;
        return false;
    }
}


let CATEGORY_LABELS: Category[] = [
    { id: uuidv4(), label: 'No Response' },
    { id: uuidv4(), label: 'No Issue' },
    { id: uuidv4(), label: 'Platform Issue' },
    { id: uuidv4(), label: 'Platform Inquiry' },
    { id: uuidv4(), label: 'Content Issue' },
    { id: uuidv4(), label: 'Assessment Issue' },
    { id: uuidv4(), label: 'Alef Academy Issue' },
    { id: uuidv4(), label: 'Feedback' },
    { id: uuidv4(), label: 'Add Teacher' },
    { id: uuidv4(), label: 'Add Student' },
    { id: uuidv4(), label: 'Enable Student Account' },
    { id: uuidv4(), label: 'Enable Teacher/Principal' },
    { id: uuidv4(), label: 'Move Student' },
    { id: uuidv4(), label: 'Update class/section' },
    { id: uuidv4(), label: 'Self registration inquiry' },
    { id: uuidv4(), label: 'Self registration Issue' },
    { id: uuidv4(), label: 'Alef Award Inquiry/Issue' },
    { id: uuidv4(), label: 'EcoChamps Program inquiry/issue' },
    { id: uuidv4(), label: 'Guardian App/Messaging' },
    { id: uuidv4(), label: 'Request/Password Reset' },
    { id: uuidv4(), label: 'Lock/Unlock Activity' },
    { id: uuidv4(), label: 'Change Avatar' },
    { id: uuidv4(), label: 'Testing' },
    { id: uuidv4(), label: 'Student Application' },
    { id: uuidv4(), label: 'Abjadiyat Inquiry' },
];


// --- In-Memory Data Store (for non-user data) ---

let users: User[] = [
    { id: "user1", uid: "user1", name: "Alice Johnson", avatar: "https://placehold.co/100x100.png", email: "alice@student.edu", role: "Student", school: "Horizon High", tenant: "Private", organization: "UAE Private", lastSeen: "2 hours ago", journey: ["Viewed pricing page", "Added item to cart", "Initiated checkout"], ipAddress: "192.168.1.101", location: "New York, USA", welcomeEmailSent: false, status: 'active', isOnline: true },
    { id: "user2", uid: "user2", name: "Bob Williams", avatar: "https://placehold.co/100x100.png", email: "bob@teacher.edu", role: "Teacher", school: "Northwood Academy", tenant: "MOE", organization: "Athena", lastSeen: "5 minutes ago", journey: ["Visited homepage", "Searched for '-Alef-'", "Read help article 'Getting Started'"], ipAddress: "10.0.0.5", location: "London, UK", welcomeEmailSent: false, status: 'active', isOnline: true },
    { id: "user3", uid: "user3", name: "Charlie Brown", avatar: "https://placehold.co/100x100.png", email: "charlie@student.edu", role: "Student", school: "Sunrise International", tenant: "Private", organization: "UAE Indian Schools", lastSeen: "1 day ago", journey: ["Landed on features page", "Watched demo video"], ipAddress: "172.16.0.12", location: "Sydney, AU", welcomeEmailSent: false, status: 'active', isOnline: false },
    { id: "user4", uid: "user4", name: "Diana Prince", avatar: "https://placehold.co/100x100.png", email: "diana@admin.edu", role: "Admin", school: "District Office", tenant: "MOE", organization: "Athena", lastSeen: "20 minutes ago", journey: [], ipAddress: "203.0.113.45", location: "Paris, FR", welcomeEmailSent: false, status: 'active', isOnline: true },
    { id: "user5", uid: "user5", name: "Ethan Hunt", avatar: "https://placehold.co/100x100.png", email: "ethan@principal.edu", role: "Principal", school: "Global Edu", tenant: "Morocco", organization: "UAE Private", lastSeen: "30 minutes ago", journey: [], ipAddress: "198.51.100.2", location: "Tokyo, JP", welcomeEmailSent: false, status: 'active', isOnline: false },
    { id: "agent1", uid: "agent1", name: "Support Agent", avatar: "https://placehold.co/100x100.png", email: "agent@alef.com", role: "agent", lastSeen: "Online", journey: [], ipAddress: "127.0.0.1", location: "Office", welcomeEmailSent: true, status: 'active', isOnline: true },
    { id: "agent2", uid: "agent2", name: "Abdelhammid Djermoun", avatar: "https://placehold.co/100x100.png", email: "abdelhammid.djermoun@alef.com", role: "agent", lastSeen: "Online", journey: [], ipAddress: "127.0.0.1", location: "Office", welcomeEmailSent: true, status: 'active', isOnline: true }
];

let conversations: Conversation[] = [
  {
    id: "1",
    user: users.find(u => u.id === 'user1')!,
    messages: [
        { id: "msg1", sender: "user", text: "Hi, I have a question about my order.", timestamp: "2024-07-15T10:30:00.000Z" },
        { id: "msg2", sender: "agent", text: "Hello Alice, I can help with that. What's your order number?", timestamp: "2024-07-15T10:31:00.000Z" },
        { id: "msg3", sender: "user", text: "It's #12345. I was wondering about the shipping status.", timestamp: "2024-07-15T10:32:00.000Z" },
    ],
    status: "responded",
    summary: "Inquiry about shipping status for order #12345.",
    raisedAsTicket: false,
  },
  {
    id: "2",
    user: users.find(u => u.id === 'user2')!,
    messages: [
        { id: "msg4", sender: "user", text: "I'm having trouble setting up my account.", timestamp: "2024-07-20T15:15:00.000Z" },
    ],
    status: "pending",
    summary: "User needs help with account setup.",
    raisedAsTicket: false,
  },
  {
    id: "3",
    user: users.find(u => u.id === 'user3')!,
    messages: [
        { id: "msg5", sender: "user", text: "What's the difference between the Basic and Pro plans?", timestamp: "2024-06-10T09:00:00.000Z" },
        { id: "msg6", sender: "agent", text: "Hi Charlie, the Pro plan includes advanced features like AI assistance and team collaboration. You can find a full comparison on our pricing page.", timestamp: "2024-06-10T09:05:00.000Z" },
        { id: "msg7", sender: "user", text: "Great, thanks!", timestamp: "2024-06-10T09:06:00.000Z" },
    ],
    status: "closed",
    summary: "Question about plan differences, resolved.",
    resolvedBy: "Support Agent",
    raisedAsTicket: false,
    category: "Platform Inquiry",
  },
  {
    id: "4",
    user: users.find(u => u.id === 'user4')!,
    messages: [
        { id: "msg8", sender: "user", text: "I can't log in.", timestamp: "2023-12-05T11:00:00.000Z" },
        { id: "msg9", sender: "agent", text: "I've reset your password.", timestamp: "2023-12-05T11:05:00.000Z" }
    ],
    status: "closed",
    summary: "Password reset.",
    resolvedBy: "Abdelhammid Djermoun",
    raisedAsTicket: true,
    category: "Request/Password Reset",
  },
   {
    id: "5",
    user: users.find(u => u.id === 'user5')!,
    messages: [
        { id: "msg10", sender: "user", text: "Billing issue.", timestamp: "2023-11-20T14:00:00.000Z" },
        { id: "msg11", sender: "agent", text: "Resolved.", timestamp: "2023-11-20T14:05:00.000Z" }
    ],
    status: "closed",
    summary: "Billing issue resolved.",
    resolvedBy: "Support Agent",
    raisedAsTicket: true,
    category: "Platform Issue",
  },
  {
    id: "6",
    user: users.find(u => u.id === 'user1')!,
    messages: [
        { id: "msg12", sender: "user", text: "Another issue from last year.", timestamp: "2023-10-01T14:00:00.000Z" },
        { id: "msg13", sender: "agent", text: "Checking on this now.", timestamp: "2023-10-01T14:05:00.000Z" }
    ],
    status: "closed",
    summary: "Another issue from last year, resolved.",
    resolvedBy: "Support Agent",
    raisedAsTicket: false,
    category: "Feedback",
  }
];

let cannedResponses: CannedResponse[] = [
    { id: 'cr1', title: 'Greeting', content: 'Hello! How can I help you today?' },
    { id: 'cr2', title: 'Password Reset', content: 'You can reset your password by visiting this link: [link]' },
    { id: 'cr3', title: 'Closing', content: 'Is there anything else I can help you with?' }
];

let faqs: FAQ[] = [
    { id: 'faq1', question: 'How do I update my billing information?', answer: 'You can update your billing information in the "Account" section of your settings.' },
    { id: 'faq2', question: 'What is the refund policy?', answer: 'Our refund policy is outlined in our terms of service.' },
];

let userLogs: UserLog[] = [
    { id: 'log1', timestamp: '2023-10-27 10:00:00', agent: 'Admin', user: 'Alice', action: 'Update', details: 'Updated profile picture' },
    { id: 'log2', timestamp: '2023-10-27 10:05:00', agent: 'Admin', user: 'Bob', action: 'Create', details: 'Created new account' }
];

let satisfactionRatings: SatisfactionRating[] = [
    { id: 'sat1', conversationId: '3', userName: 'Fahad Albeshr', userEmail: 'ais.fahad@amityabudhabi.ae', agentName: 'Abdelhammid Djermoun', rating: 5, comment: 'Very helpful and quick!' },
    { id: 'sat2', conversationId: '1', userName: 'Muhammad Zeyyam Hassan', userEmail: 'affan.shahid-smm@smgeducation.org', agentName: 'Abdelhammid Djermoun', rating: 1, comment: 'Did not solve my issue.' },
    { id: 'sat3', conversationId: '2', userName: 'Sami Ouhmane', userEmail: 'ais.sami2@amityabudhabi.ae', agentName: 'Abdelhammid Djermoun', rating: 2, comment: '' },
    { id: 'sat4', conversationId: '1', userName: 'Alice Johnson', userEmail: 'alice@student.edu', agentName: 'Support Agent', rating: 5, comment: 'Quick resolution.' },
    { id: 'sat5', conversationId: '2', userName: 'Bob Williams', userEmail: 'bob@teacher.edu', agentName: 'Support Agent', rating: 4, comment: '' },
    { id: 'sat6', conversationId: '3', userName: 'Charlie Brown', userEmail: 'charlie@student.edu', agentName: 'Support Agent', rating: 4, comment: 'Good service.' },
    { id: 'sat7', conversationId: '1', userName: 'Diana Prince', userEmail: 'diana@admin.edu', agentName: 'Support Agent', rating: 5, comment: null },
    { id: 'sat8', conversationId: '2', userName: 'Ethan Hunt', userEmail: 'ethan@principal.edu', agentName: 'Support Agent', rating: 3, comment: 'A bit slow.' },
    { id: 'sat9', conversationId: '3', userName: 'User Test', userEmail: 'test@test.com', agentName: 'Support Agent', rating: 5, comment: 'Perfect!' }
];

let sentEmails: SentEmail[] = [];


// --- Data Access Functions ---

const getCurrentTimestamp = () => new Date().toLocaleString('en-US', { timeZone: 'UTC' });

async function addLog(user: string, action: string, details: string) {
    const log: UserLog = {
        id: `log${userLogs.length + 1}`,
        timestamp: getCurrentTimestamp(),
        agent: "Admin Agent", // Assuming the current user is an admin agent
        user,
        action,
        details,
    };
    userLogs.unshift(log); // Add to the beginning of the array
}

export async function buildLoginLink(email: string): Promise<string> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:9000";
  const url = new URL("/login", baseUrl);
  url.searchParams.set("mode", "signIn");
  url.searchParams.set("email", email);
  return url.toString();
}

export async function getUsers(): Promise<User[]> {
    if (!ensureFirebaseInitialized()) {
        return users.filter(u => u.role !== 'agent');
    }
    
    const auth = admin.auth();
    const result = await auth.listUsers();
    return result.users
        .filter(u => u.customClaims?.role !== 'agent' && u.customClaims?.role !== 'Admin')
        .map(u => ({
            id: u.uid,
            uid: u.uid,
            name: u.displayName || 'User',
            email: u.email || 'No Email',
            avatar: u.photoURL || 'https://placehold.co/100x100.png',
            role: u.customClaims?.role || 'Student',
            status: u.disabled ? 'disabled' : 'active',
            welcomeEmailSent: u.customClaims?.welcomeEmailSent || false,
            isOnline: Math.random() > 0.5,
            journey: [], ipAddress: 'N/A', location: 'N/A', lastSeen: 'N/A',
        }));
}

export async function getUserById(id: string): Promise<User | undefined> {
    if (!ensureFirebaseInitialized()) {
        return users.find(u => u.id === id);
    }

    const auth = admin.auth();
    const firebaseUser = await auth.getUser(id);
    const customClaims = firebaseUser.customClaims || {};
    return {
        id: firebaseUser.uid,
        uid: firebaseUser.uid,
        name: firebaseUser.displayName || 'No Name',
        email: firebaseUser.email || 'No Email',
        avatar: firebaseUser.photoURL || 'https://placehold.co/100x100.png',
        role: customClaims.role || 'agent',
        status: firebaseUser.disabled ? 'disabled' : 'active',
        welcomeEmailSent: customClaims.welcomeEmailSent || false,
        isOnline: Math.random() > 0.5,
        journey: [], ipAddress: 'N/A', location: 'N/A', lastSeen: 'N/A',
    };
}

export async function getAgents(callback: (data: User[]) => void): Promise<() => void> {
    const isFirebaseReady = ensureFirebaseInitialized();
    
    const fetchAndCallback = async () => {
        if (!isFirebaseReady) {
            callback(users.filter(u => u.role === 'agent' || u.role === 'Admin'));
            return;
        }
        try {
            const auth = admin.auth();
            const result = await auth.listUsers();
            const agentUsers = result.users
              .filter(u => u.customClaims?.role === 'agent' || u.customClaims?.role === 'Admin')
              .map(u => ({
                id: u.uid,
                uid: u.uid,
                name: u.displayName || 'Agent',
                email: u.email || 'No Email',
                avatar: u.photoURL || 'https://placehold.co/100x100.png',
                role: u.customClaims?.role || 'agent',
                status: u.disabled ? 'disabled' : 'active',
                welcomeEmailSent: u.customClaims?.welcomeEmailSent || false,
                isOnline: Math.random() > 0.5,
                journey: [], ipAddress: 'N/A', location: 'N/A', lastSeen: 'N/A',
              }));
            callback(agentUsers);
        } catch (error) {
            console.error("Error fetching agents:", error);
            callback([]);
        }
    };

    fetchAndCallback();
    // No real-time subscription for mock, but we can simulate for dev purposes if needed
    const interval = setInterval(fetchAndCallback, 30000); 

    return () => clearInterval(interval);
}

export async function sendWelcomeEmail(agent: User): Promise<void> {
  const subject = 'Welcome to Agent Assist AI!';
  const isFirebaseReady = ensureFirebaseInitialized();

  if (!process.env.RESEND_API_KEY) {
    console.error("sendWelcomeEmail: RESEND_API_KEY is not configured. Email cannot be sent.");
    sentEmails.unshift({ id: uuidv4(), timestamp: getCurrentTimestamp(), to: agent.email, subject, status: 'Failed' });
    throw new Error('Email sending is not configured on the server. Please set the RESEND_API_KEY.');
  }

  const loginLink = await buildLoginLink(agent.email);
  const body = `<div><h1>Welcome, ${agent.name}!</h1><p>Your agent account has been created.</p><p>Please click the link below to sign in:</p><a href="${loginLink}">Log In to Agent Assist</a></div>`;
  
  if (!isFirebaseReady) {
    console.warn('Firebase not ready. Simulating email send and link generation.');
    try {
      await sendEmailFlow({ to: agent.email, subject, body });
      const mockUser = users.find(u => u.id === agent.id);
      if (mockUser) mockUser.welcomeEmailSent = true;
      sentEmails.unshift({
        id: uuidv4(),
        timestamp: getCurrentTimestamp(),
        to: agent.email,
        subject,
        status: 'Simulated',
        messageId: 'simulated_id',
      });
    } catch (error: any) {
      sentEmails.unshift({ id: uuidv4(), timestamp: getCurrentTimestamp(), to: agent.email, subject, status: 'Failed' });
      throw error;
    }
    return;
  }
  
  const auth = admin.auth();
  
  try {
    const result = await sendEmailFlow({
      to: agent.email,
      subject,
      body,
    });

    const existingClaims = (await auth.getUser(agent.uid)).customClaims || {};
    await auth.setCustomUserClaims(agent.uid, { ...existingClaims, welcomeEmailSent: true });

    sentEmails.unshift({
      id: uuidv4(),
      timestamp: getCurrentTimestamp(),
      to: agent.email,
      subject,
      status: 'Sent',
      messageId: result.messageId,
    });
  } catch (error: any) {
    console.error("Error in sendWelcomeEmail process:", error);
    sentEmails.unshift({
      id: uuidv4(),
      timestamp: getCurrentTimestamp(),
      to: agent.email,
      subject,
      status: 'Failed',
    });
    throw new Error(`Failed to send welcome email: ${error.message}`);
  }
}


export async function addAgent(agentData: { name: string; email: string; role: User['role'] }): Promise<User> {
    const isFirebaseReady = ensureFirebaseInitialized();
    if (!isFirebaseReady) {
        console.log("Firebase not initialized. Adding agent to mock data.");
        const newAgent: User = {
            id: uuidv4(),
            uid: uuidv4(),
            name: agentData.name,
            email: agentData.email,
            role: agentData.role,
            avatar: 'https://placehold.co/100x100.png',
            status: 'active',
            welcomeEmailSent: false,
            lastSeen: 'Never',
            journey: [],
            ipAddress: 'N/A',
            location: 'N/A',
            isOnline: false,
        };
        users.push(newAgent);
        await addLog(agentData.name, "Create (Mock)", `New ${agentData.role} account created.`);
        return newAgent;
    }
    
    const auth = admin.auth();
    
    let existingUser;
    try {
        existingUser = await auth.getUserByEmail(agentData.email);
    } catch(error: any) {
        if (error.code !== 'auth/user-not-found') throw error;
    }

    if (existingUser) {
        throw new Error("An agent with this email already exists.");
    }
    
    const newUserRecord = await auth.createUser({
        email: agentData.email,
        displayName: agentData.name,
        emailVerified: false, // Will be verified via email link
    });
    
    await auth.setCustomUserClaims(newUserRecord.uid, { role: agentData.role, welcomeEmailSent: false });
    await addLog(agentData.name, "Create", `New ${agentData.role} account created in Firebase: ${agentData.email}`);

    return {
        id: newUserRecord.uid,
        uid: newUserRecord.uid,
        name: newUserRecord.displayName || 'Agent',
        email: newUserRecord.email || 'No Email',
        avatar: newUserRecord.photoURL || 'https://placehold.co/100x100.png',
        role: agentData.role,
        status: 'active',
        welcomeEmailSent: false,
        isOnline: false,
        journey: [], ipAddress: 'N/A', location: 'N/A', lastSeen: 'N/A',
    };
}


export async function addUser(userData: Omit<User, 'id' | 'uid' | 'avatar' | 'journey' | 'welcomeEmailSent' | 'status' | 'isOnline'>) {
    if (!ensureFirebaseInitialized()) {
        console.warn("Firebase not initialized. Cannot add user.");
        return;
    }
    const auth = admin.auth();
    const newUser = await auth.createUser({
        email: userData.email,
        displayName: userData.name,
    });
    
    await auth.setCustomUserClaims(newUser.uid, { role: userData.role });
    await addLog(userData.name, "Create", "New user created with role " + userData.role);
}


export async function updateUser(id: string, userData: Partial<Omit<User, 'id' | 'uid'>>) {
    if (!ensureFirebaseInitialized()) {
        console.warn("Firebase not initialized. Cannot update user using mock data.");
        return;
    }
    const auth = admin.auth();
    await auth.updateUser(id, {
        email: userData.email,
        displayName: userData.name,
    });

    if (userData.role) {
        const existingClaims = (await auth.getUser(id)).customClaims || {};
        await auth.setCustomUserClaims(id, { ...existingClaims, role: userData.role });
    }
    await addLog(userData.name || id, "Update", `User details updated: ${Object.keys(userData).join(', ')}`);
}

export async function deleteUser(id: string) {
    const isFirebaseReady = ensureFirebaseInitialized();
    if (!isFirebaseReady) {
        const userIndex = users.findIndex(u => u.id === id);
        if (userIndex !== -1) {
            const user = users[userIndex];
            users.splice(userIndex, 1);
            await addLog(user.name, "Delete (Mock)", `User account permanently deleted.`);
        }
        return;
    }
    const auth = admin.auth();
    const user = await auth.getUser(id);
    await auth.deleteUser(id);
    await addLog(user.displayName || user.email!, "Delete", `User account permanently deleted.`);
}

export async function toggleUserStatus(id: string) {
    const isFirebaseReady = ensureFirebaseInitialized();
    if (!isFirebaseReady) {
        const userIndex = users.findIndex(u => u.id === id);
        if (userIndex !== -1) {
            const newStatus = users[userIndex].status === 'active' ? 'disabled' : 'active';
            users[userIndex].status = newStatus;
            await addLog(users[userIndex].name, "Update (Mock)", `User account status changed to ${newStatus}.`);
        }
        return;
    }
    const auth = admin.auth();
    const user = await auth.getUser(id);
    const newStatus = !user.disabled;
    await auth.updateUser(id, { disabled: newStatus });
    await addLog(user.displayName || user.email!, "Update", `User account status changed to ${newStatus ? 'disabled' : 'active'}.`);
}

// Named getConversations to avoid conflict with streaming version
export async function getConversations(): Promise<Conversation[]> {
    return [...conversations].sort((a, b) => 
        new Date(b.messages.at(-1)!.timestamp).getTime() - new Date(a.messages.at(-1)!.timestamp).getTime()
    );
}

// Renamed from getConversations
export async function getConversationsStream(callback: (data: Conversation[]) => void): Promise<() => void> {
    const handleDataChange = () => {
        const sortedConversations = [...conversations].sort((a, b) => 
            new Date(b.messages.at(-1)!.timestamp).getTime() - new Date(a.messages.at(-1)!.timestamp).getTime()
        );
        callback(sortedConversations);
    };

    handleDataChange();
    
    const interval = setInterval(() => {
        const randomIndex = Math.floor(Math.random() * conversations.length);
        const statuses: Conversation['status'][] = ['pending', 'responded', 'closed'];
        if (conversations[randomIndex]) {
            conversations[randomIndex].status = statuses[Math.floor(Math.random() * statuses.length)];
        }
        handleDataChange();
    }, 15000);

    return () => clearInterval(interval);
}


export async function getConversationById(id: string): Promise<Conversation | undefined> {
  return conversations.find((c) => c.id === id);
}

export async function updateConversationStatus(id: string, status: 'pending' | 'responded' | 'closed', agentName?: string, category?: string) {
    const index = conversations.findIndex(c => c.id === id);
    if (index !== -1) {
        conversations[index].status = status;
        if (status === 'closed') {
            conversations[index].resolvedBy = agentName || 'Support Agent';
            if (category) {
                conversations[index].category = category;
            }
        }
        console.log(`Conversation ${id} status updated to ${status}`);
    }
}

export async function setConversationTicketStatus(id: string, raisedAsTicket: boolean) {
    const index = conversations.findIndex(c => c.id === id);
    if (index !== -1) {
        conversations[index].raisedAsTicket = raisedAsTicket;
        console.log(`Conversation ${id} ticket status updated to ${raisedAsTicket}`);
    }
}



export async function getCannedResponses(): Promise<CannedResponse[]> {
    return cannedResponses;
}

export async function addCannedResponse(response: Omit<CannedResponse, 'id'>) {
    const newResponse = { id: `cr${Date.now()}`, ...response };
    cannedResponses.push(newResponse);
    await addLog('Canned Responses', 'Create', `New response added: "${newResponse.title}"`);
}

export async function updateCannedResponse(id: string, data: Partial<Omit<CannedResponse, 'id'>>) {
    const index = cannedResponses.findIndex(r => r.id === id);
    if (index !== -1) {
        cannedResponses[index] = { ...cannedResponses[index], ...data };
        await addLog('Canned Responses', 'Update', `Response updated: "${cannedResponses[index].title}"`);
    }
}

export async function deleteCannedResponse(id: string) {
    const response = cannedResponses.find(r => r.id === id);
    if(response) {
        cannedResponses = cannedResponses.filter(r => r.id !== id);
        await addLog('Canned Responses', 'Delete', `Response deleted: "${response.title}"`);
    }
}


export async function getFAQs(): Promise<FAQ[]> {
    return faqs;
}

export async function addFAQ(faq: Omit<FAQ, 'id'>) {
    const newFaq = { id: `faq${Date.now()}`, ...faq };
    faqs.push(newFaq);
    await addLog('FAQs', 'Create', `New FAQ added: "${newFaq.question}"`);
}

export async function updateFAQ(id: string, data: Partial<Omit<FAQ, 'id'>>) {
    const index = faqs.findIndex(f => f.id === id);
    if (index !== -1) {
        faqs[index] = { ...faqs[index], ...data };
        await addLog('FAQs', 'Update', `FAQ updated: "${faqs[index].question}"`);
    }
}

export async function deleteFAQ(id: string) {
    const faq = faqs.find(f => f.id === id);
    if (faq) {
        faqs = faqs.filter(f => f.id !== id);
        await addLog('FAQs', 'Delete', `FAQ deleted: "${faq.question}"`);
    }
}

export async function getUserLogs(): Promise<UserLog[]> {
    return userLogs;
}

export async function getSatisfactionRatings(): Promise<SatisfactionRating[]> {
    return satisfactionRatings;
}

export async function getCategoryLabels(): Promise<Category[]> {
    return CATEGORY_LABELS;
}

export async function addCategoryLabel(label: string) {
    const newCategory: Category = { id: uuidv4(), label };
    CATEGORY_LABELS.push(newCategory);
    await addLog('Categories', 'Create', `New category added: "${label}"`);
}

export async function updateCategoryLabel(id: string, label: string) {
    const index = CATEGORY_LABELS.findIndex(c => c.id === id);
    if (index !== -1) {
        CATEGORY_LABELS[index].label = label;
        await addLog('Categories', 'Update', `Category updated to: "${label}"`);
    }
}

export async function deleteCategoryLabel(id: string) {
    const category = CATEGORY_LABELS.find(c => c.id === id);
    if (category) {
        CATEGORY_LABELS = CATEGORY_LABELS.filter(c => c.id !== id);
        await addLog('Categories', 'Delete', `Category deleted: "${category.label}"`);
    }
}

export async function getSentEmails(): Promise<SentEmail[]> {
    return sentEmails.sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}
