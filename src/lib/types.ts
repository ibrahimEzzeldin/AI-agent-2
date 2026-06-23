









export type User = {
  id: string;
  uid: string; // Add this for Firebase Auth compatibility
  name: string;
  avatar: string;
  email: string;
  role: 'Student' | 'Teacher' | 'Admin' | 'Principal' | 'agent';
  school?: string;
  tenant?: string;
  organization?: 'UAE Indian Schools' | 'UAE Private' | 'Athena';
  lastSeen: string;
  journey: string[];
  ipAddress: string;
  location: string;
  welcomeEmailSent?: boolean;
  status: 'active' | 'disabled';
  isOnline?: boolean;
};

export type NewUser = Omit<User, 'id' | 'uid' | 'avatar' | 'journey' | 'welcomeEmailSent' | 'status'>;

export type Attachment = {
  name: string;
  url: string;
  type: 'image' | 'file';
};

export type Message = {
  id: string;
  sender: 'user' | 'agent';
  text: string;
  timestamp: string;
  attachments?: Attachment[];
};

export type Conversation = {
  id:string;
  user: User;
  messages: Message[];
  status: 'pending' | 'responded' | 'closed';
  summary: string;
  resolvedBy?: string; // Agent name
  raisedAsTicket?: boolean;
  category?: string;
};

export type CannedResponse = {
  id: string;
  title: string;
  content: string;
};

export type FAQ = {
  id: string;
  question: string;
  answer: string;
};

export type UserLog = {
    id: string;
    timestamp: string;
    agent: string;
    user: string;
    action: string;
    details: string;
};

export type SatisfactionRating = {
    id: string;
    conversationId: string;
    userName: string;
    userEmail: string;
    agentName: string;
    rating: number; // 1-5
    comment: string | null;
};

export type Category = {
    id: string;
    label: string;
};

export type SentEmail = {
    id: string;
    timestamp: string;
    to: string;
    subject: string;
    status: 'Sent' | 'Failed' | 'Simulated';
    messageId?: string;
}
