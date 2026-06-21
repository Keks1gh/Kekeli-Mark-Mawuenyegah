export enum TicketStatus {
  NEW = 'NEW',
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  PENDING_USER = 'PENDING_USER',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED'
}

export enum TicketPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export enum TicketCategory {
  SOFTWARE = 'SOFTWARE',
  HARDWARE = 'HARDWARE',
  NETWORK = 'NETWORK',
  ACCESS_ACCOUNT = 'ACCESS_ACCOUNT',
  SECURITY = 'SECURITY',
  OTHER = 'OTHER'
}

export interface Comment {
  id: string;
  author: string;
  avatar?: string;
  role: 'user' | 'agent' | 'system' | 'ai';
  content: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  actor: string;
  action: string;
  timestamp: string;
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: TicketCategory;
  reporter: {
    name: string;
    email: string;
    department: string;
    site?: string;
  };
  site?: string;
  assignedTo?: {
    name: string;
    email: string;
    role: string;
  };
  createdAt: string;
  updatedAt: string;
  comments: Comment[];
  activityLogs: ActivityLog[];
  aiAdvice?: {
    summary: string;
    suggestedSteps: string[];
    potentialFix: string;
    isAutoCategorized: boolean;
  };
}

export enum UserRole {
  ADMIN = 'ADMIN',
  IT_MANAGER = 'IT_MANAGER',
  SUPPORT_AGENT = 'SUPPORT_AGENT',
  EMPLOYEE = 'EMPLOYEE'
}

export interface UserAccount {
  id: string;
  name: string;
  username?: string;
  email: string;
  role: UserRole;
  department: string;
  site?: string;
  createdAt?: string;
}

export interface TroubleshootingMessage {
  role: 'user' | 'assistant';
  content: string;
  codeSnippet?: {
    language: string;
    code: string;
    title: string;
  };
}
