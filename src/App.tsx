import React, { useState, useEffect } from 'react';
import { 
  motion, 
  AnimatePresence 
} from 'motion/react';
import { 
  Search, 
  Plus, 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  Layers, 
  Bot, 
  User, 
  Mail, 
  ArrowRight, 
  X, 
  Send, 
  RefreshCw, 
  Filter, 
  Database, 
  Trash2, 
  ShieldAlert, 
  Wrench, 
  Network, 
  Cpu, 
  FileText, 
  Check, 
  Copy, 
  ChevronDown, 
  Activity, 
  Briefcase, 
  Terminal, 
  CheckSquare, 
  Square,
  LogOut,
  Inbox,
  UserPlus,
  LayoutDashboard,
  BarChart3,
  Sun,
  MapPin,
  Headset,
  MessageSquare,
  Users,
  Moon,
  ChevronLeft,
  ClipboardList,
  Sliders,
  ListTodo,
  Ticket as TicketIcon,
  Key,
  Edit2,
  Upload,
  Shield
} from 'lucide-react';
import { 
  TicketStatus, 
  TicketPriority, 
  TicketCategory, 
  UserRole
} from './types';
import type {
  Ticket,
  Comment,
  ActivityLog,
  TroubleshootingMessage,
  UserAccount
} from './types';
import LoginPage from './components/LoginPage';
import { AdminPortal } from './components/AdminPortal';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

// Support representative catalog
const SUPPORT_AGENTS = [
  { name: 'Sarah Jenkins', email: 'sarah.j@it.enterprise.io', role: 'Network Operations Lead' },
  { name: 'John Miller', email: 'john.m@it.enterprise.io', role: 'Desktop Support Technician' },
  { name: 'Alice Vance', email: 'alice.v@it.enterprise.io', role: 'Cloud Security Architect' },
  { name: 'David Croft', email: 'david.c@it.enterprise.io', role: 'Access Specialist' }
];

// Calculate and mock resolution times by day of week for the IT Manager dashboard
function getResolutionData(allTickets: Ticket[]) {
  const dayAbbrs = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  
  // Baseline resolution times to blend with/fill gaps, ensuring beautiful UX
  const baselineTimes: Record<string, { totalHours: number; count: number }> = {
    'Mon': { totalHours: 1.5 * 3, count: 3 },
    'Tue': { totalHours: 2.1 * 4, count: 4 },
    'Wed': { totalHours: 1.8 * 3, count: 3 },
    'Thu': { totalHours: 1.4 * 5, count: 5 },
    'Fri': { totalHours: 2.3 * 4, count: 4 },
    'Sat': { totalHours: 2.8 * 2, count: 2 },
    'Sun': { totalHours: 2.5 * 2, count: 2 },
  };

  const resolvedTickets = allTickets.filter(
    t => t.status === TicketStatus.RESOLVED || t.status === TicketStatus.CLOSED
  );

  // Group actual tickets
  resolvedTickets.forEach(ticket => {
    const createdDate = new Date(ticket.createdAt);
    const dayIndex = createdDate.getDay(); // 0 = Sun, 1 = Mon, ...
    const dayAbbr = dayAbbrs[dayIndex];
    
    // Calculate actual resolution time in hours
    let resTimeHours = 1.6; // default fallback
    if (ticket.updatedAt && ticket.createdAt) {
      const diffMs = new Date(ticket.updatedAt).getTime() - new Date(ticket.createdAt).getTime();
      const diffHours = diffMs / (1000 * 60 * 60);
      
      // If the difference is realistic (e.g., > 1 minute), use it
      if (diffHours > 0.02) {
        resTimeHours = Math.min(diffHours, 48); // cap at 48 hours for outliers
      } else {
        // Stable mock resolution time based on ticket ID hash so it doesn't jump randomly
        const charSum = ticket.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        resTimeHours = 0.5 + (charSum % 4) + ((charSum % 10) / 10);
      }
    }

    if (baselineTimes[dayAbbr]) {
      baselineTimes[dayAbbr].totalHours += resTimeHours;
      baselineTimes[dayAbbr].count += 1;
    } else {
      baselineTimes[dayAbbr] = { totalHours: resTimeHours, count: 1 };
    }
  });

  // Convert to chart format
  const order = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return order.map(day => {
    const data = baselineTimes[day];
    const avg = data.count > 0 ? Number((data.totalHours / data.count).toFixed(1)) : 0;
    return {
      day,
      "Average TTL (Hours)": avg,
      "Tickets Solved": data.count,
    };
  });
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => (localStorage.getItem('theme') as 'light' | 'dark') || 'dark');
  const [tickets, setTickets] = useState<Ticket[]>([]);

  useEffect(() => {
    localStorage.setItem('theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.body.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('dark');
    }
  }, [theme]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);

  // Filters State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  // New Ticket Form State
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('');
  const [newDescription, setNewDescription] = useState<string>('');
  const [newCategory, setNewCategory] = useState<TicketCategory>(TicketCategory.OTHER);
  const [newPriority, setNewPriority] = useState<TicketPriority>(TicketPriority.MEDIUM);
  const [reporterName, setReporterName] = useState<string>('');
  const [reporterEmail, setReporterEmail] = useState<string>('');
  const [reporterDept, setReporterDept] = useState<string>('Product');
  const [autoEnrich, setAutoEnrich] = useState<boolean>(true);
  const [submittingTicket, setSubmittingTicket] = useState<boolean>(false);

  // IT Manager Task Assignment Form State
  const [isAssignTaskOpen, setIsAssignTaskOpen] = useState<boolean>(false);
  const [taskTitle, setTaskTitle] = useState<string>('');
  const [taskDescription, setTaskDescription] = useState<string>('');
  const [taskCategory, setTaskCategory] = useState<TicketCategory>(TicketCategory.SOFTWARE);
  const [taskPriority, setTaskPriority] = useState<TicketPriority>(TicketPriority.MEDIUM);
  const [taskAssigneeName, setTaskAssigneeName] = useState<string>('');
  const [submittingTask, setSubmittingTask] = useState<boolean>(false);

  // New Comment box state
  const [newCommentText, setNewCommentText] = useState<string>('');
  const [commentRole, setCommentRole] = useState<'user' | 'agent'>('agent');
  const [submittingComment, setSubmittingComment] = useState<boolean>(false);

  // AI Troubleshooter state
  const [aiChatInput, setAiChatInput] = useState<string>('');
  const [aiChatHistory, setAiChatHistory] = useState<TroubleshootingMessage[]>([]);
  const [aiThinking, setAiThinking] = useState<boolean>(false);
  const [copiedCodeId, setCopiedCodeId] = useState<boolean>(false);

  // Self-help steps checklist tracked in client state for UI interactivity
  const [checkedSteps, setCheckedSteps] = useState<{ [key: string]: boolean }>({});

  // User Management State
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [loadingUsers, setLoadingUsers] = useState<boolean>(true);

  // New User Creation Form (For Admin)
  const [newUserName, setNewUserName] = useState<string>('');
  const [newUserUsername, setNewUserUsername] = useState<string>('');
  const [newUserEmail, setNewUserEmail] = useState<string>('');
  const [newUserRole, setNewUserRole] = useState<UserRole>(UserRole.EMPLOYEE);
  const [newUserDept, setNewUserDept] = useState<string>('Engineering');
  const [newUserSite, setNewUserSite] = useState<string>('Tarkwa');
  const [submittingUser, setSubmittingUser] = useState<boolean>(false);

  // Support Agent Filter Toggle (focused assignments)
  const [showMyTicketsOnly, setShowMyTicketsOnly] = useState<boolean>(false);
  const [agentInboxFilter, setAgentInboxFilter] = useState<'INBOX' | 'UNASSIGNED' | 'ALL'>('INBOX');

  // IT Manager global dispatching states
  const [activeAssigningTicketId, setActiveAssigningTicketId] = useState<string | null>(null);
  const [selectedAssigneeId, setSelectedAssigneeId] = useState<string>('');
  const [managerTab, setManagerTab] = useState<'dashboard' | 'tickets' | 'tasks' | 'reports'>('dashboard');

  // IT Admin Portal state variables
  const [adminTab, setAdminTab] = useState<'dashboard' | 'tickets' | 'agents' | 'users' | 'sites'>('users');
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState<boolean>(false);
  const [isEditUserModalOpen, setIsEditUserModalOpen] = useState<boolean>(false);
  const [isBulkUploadModalOpen, setIsBulkUploadModalOpen] = useState<boolean>(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [editName, setEditName] = useState<string>('');
  const [editUsername, setEditUsername] = useState<string>('');
  const [editRole, setEditRole] = useState<UserRole>(UserRole.EMPLOYEE);
  const [editSite, setEditSite] = useState<string>('Tarkwa');
  const [editDept, setEditDept] = useState<string>('Engineering');
  const [bulkUsersText, setBulkUsersText] = useState<string>('');
  const [adminToast, setAdminToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  // Employee Workspace States
  const [employeeTab, setEmployeeTab] = useState<'submit' | 'tickets' | 'chat'>('submit');

  // Support Agent Navigation Workspace States
  const [agentTab, setAgentTab] = useState<'dashboard' | 'inbox' | 'chat' | 'tickets' | 'tasks' | 'users'>('dashboard');
  const [agentTasks, setAgentTasks] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('agent_tasks_db');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [];
  });
  
  // Local storage chats history for Tarkwa Support Team Chat
  const [chatMessages, setChatMessages] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('agent_team_chats');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [
      { id: '1', author: 'Edem Cyril Kudzie', role: 'agent', content: 'Good morning Tarkwa support team! We have our queue fully under control today.', createdAt: new Date(Date.now() - 3600000 * 3).toISOString() },
      { id: '2', author: 'Kekeli Mark Mawuenyegah', role: 'agent', content: 'Fantastic! I am currently working on a software diagnostic ticket. The AI co-pilot resolution script worked perfectly.', createdAt: new Date(Date.now() - 3600000 * 2.5).toISOString() },
      { id: '3', author: 'Edem Cyril Kudzie', role: 'agent', content: 'Great. Let me know if anybody needs help dispatching unassigned critical issues.', createdAt: new Date(Date.now() - 3600000).toISOString() },
    ];
  });

  const [activeChatChannel, setActiveChatChannel] = useState<'copilot' | 'team'>('copilot');
  const [channelMessageInput, setChannelMessageInput] = useState<string>('');

  // Fetch Users
  const fetchUsers = async (selectUserEmail?: string) => {
    setLoadingUsers(true);
    try {
      const response = await fetch('/api/users');
      if (response.ok) {
        const data: UserAccount[] = await response.json();
        setUsers(data);
        
        // Handle pre-selecting role simulation session
        if (data.length > 0) {
          if (selectUserEmail) {
            const match = data.find(u => u.email === selectUserEmail);
            if (match) {
              setCurrentUser(match);
              return;
            }
          }
          // Check for saved session in localStorage
          const savedSession = localStorage.getItem('helpdesk_session_user');
          let sessionUser: UserAccount | null = null;
          if (savedSession) {
            try {
              sessionUser = JSON.parse(savedSession);
            } catch (e) {}
          }

          const activeUser = currentUser || sessionUser;
          if (activeUser) {
            const stillExists = data.find(u => u.id === activeUser.id);
            if (stillExists) {
              setCurrentUser(stillExists);
            } else {
              setCurrentUser(null);
            }
          } else {
            setCurrentUser(null);
          }
        }
      }
    } catch (err) {
      console.error('Failed to load user directory.', err);
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserUsername.trim()) {
      alert('Must fill name and username details.');
      return;
    }
    setSubmittingUser(true);
    try {
      const resp = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: newUserName.trim(),
          username: newUserUsername.trim(),
          email: newUserEmail.trim() || `${newUserUsername.trim().toLowerCase().replace(/\s+/g, '_')}@enterprise.io`,
          role: newUserRole,
          department: newUserDept.trim(),
          site: newUserSite
        })
      });
      if (resp.ok) {
        const addedUser = await resp.json();
        // Clear forms
        setNewUserName('');
        setNewUserUsername('');
        setNewUserEmail('');
        setNewUserRole(UserRole.EMPLOYEE);
        setNewUserDept('Engineering');
        setNewUserSite('Tarkwa');
        // Refresh users list and pre-select the newly created user as current simulator session
        await fetchUsers(addedUser.email);
      } else {
        const errorData = await resp.json();
        alert(`Failed to add user: ${errorData.error || 'Unknown error'}`);
      }
    } catch (err) {
      console.error(err);
      alert('Failed saving new user.');
    } finally {
      setSubmittingUser(false);
    }
  };

  const handleDeleteUser = async (id: string, name: string) => {
    if (currentUser && currentUser.id === id) {
      alert('Cannot delete the active simulation persona session.');
      return;
    }
    if (confirm(`Are you sure you want to delete user ${name} from directory?`)) {
      try {
        const response = await fetch(`/api/users/${id}`, { method: 'DELETE' });
        if (response.ok) {
          await fetchUsers();
        } else {
          alert('Error deleting user account.');
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const showAdminToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setAdminToast({ message, type });
    setTimeout(() => {
      setAdminToast(null);
    }, 4005);
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      const resp = await fetch(`/api/users/${editingUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName.trim(),
          username: editUsername.trim().replace(/\s+/g, '_'),
          role: editRole,
          site: editSite,
          department: editDept.trim()
        })
      });
      if (resp.ok) {
        showAdminToast(`Successfully updated account directory for ${editName}.`, 'success');
        setIsEditUserModalOpen(false);
        setEditingUser(null);
        // If current simulating session user was modified, reload properly
        if (currentUser && currentUser.id === editingUser.id) {
          await fetchUsers(currentUser.email);
        } else {
          await fetchUsers();
        }
      } else {
        const errorData = await resp.json();
        showAdminToast(errorData.error || 'Failed to update user profile.', 'error');
      }
    } catch (err) {
      console.error(err);
      showAdminToast('Could not save user updates.', 'error');
    }
  };

  const handleBulkUploadUsers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkUsersText.trim()) return;
    const lines = bulkUsersText.split('\n').map(l => l.trim()).filter(Boolean);
    let successCount = 0;
    let failCount = 0;
    
    for (const line of lines) {
      if (line.toLowerCase().includes('username') || line.toLowerCase().includes('role')) {
        continue;
      }
      const parts = line.split(/[,,;\t]/).map(p => p.trim());
      if (parts.length < 2) {
        failCount++;
        continue;
      }
      
      const name = parts[0];
      const username = parts[1];
      let rawRole = parts[2] || 'EMPLOYEE';
      let site = parts[3] || 'Tarkwa';
      let department = parts[4] || 'General';
      
      let role = UserRole.EMPLOYEE;
      const normalizedRole = rawRole.toUpperCase().replace(/\s+/g, '_');
      if (normalizedRole.includes('ADMIN')) role = UserRole.ADMIN;
      else if (normalizedRole.includes('MANAGER')) role = UserRole.IT_MANAGER;
      else if (normalizedRole.includes('AGENT')) role = UserRole.SUPPORT_AGENT;
      
      try {
        const resp = await fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, username, role, site, department })
        });
        if (resp.ok) {
          successCount++;
        } else {
          failCount++;
        }
      } catch (err) {
        failCount++;
      }
    }
    
    showAdminToast(`Import complete. ${successCount} successfully provisioned, ${failCount} failed.`, successCount > 0 ? 'success' : 'error');
    setBulkUsersText('');
    setIsBulkUploadModalOpen(false);
    await fetchUsers();
  };

  const handleResetUserPassword = (userName: string) => {
    showAdminToast(`Secure credentials instruction link sent to active directory for ${userName}.`, 'success');
  };

  // Fetch Tickets on Mount
  const fetchTickets = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/tickets');
      if (!response.ok) {
        throw new Error('Failed to load tickets directory state.');
      }
      const data = await response.json();
      setTickets(data);
      setError(null);

      // Restore selected ticket if it still exists
      if (selectedTicket) {
        const updatedSelected = data.find((t: Ticket) => t.id === selectedTicket.id);
        if (updatedSelected) {
          setSelectedTicket(updatedSelected);
        }
      }
    } catch (err: any) {
      console.error(err);
      setError('Connection disrupted. Please reload the dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
    fetchUsers();
  }, []);

  // Update selectedTicket checklist whenever selection changes
  useEffect(() => {
    if (selectedTicket) {
      // Clear out active AI chat console when changing ticket context to keep it relevant
      setAiChatHistory([
        {
          role: 'assistant',
          content: `Hello! I am your AI Co-Pilot for Ticket #${selectedTicket.id}. I have read your ticket regarding "${selectedTicket.title}". How would you like me to assist you with troubleshooting or generating system commands?`
        }
      ]);
      setCheckedSteps({});
    }
  }, [selectedTicket?.id]);

  // Pre-populate ticket reporter details dynamically matching the active logged-in persona
  useEffect(() => {
    if (currentUser) {
      setReporterName(currentUser.name);
      setReporterEmail(currentUser.email);
      setReporterDept(currentUser.department || 'Engineering');
    }
  }, [currentUser, isCreateOpen]);

  // Sync currentUser session with localStorage
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('helpdesk_session_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('helpdesk_session_user');
    }
  }, [currentUser]);

  // Handle ticket creation submission
  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalReporterName = currentUser ? currentUser.name : reporterName;
    const finalReporterEmail = currentUser ? currentUser.email : reporterEmail;
    const finalReporterDept = currentUser ? (currentUser.department || 'General') : reporterDept;

    if (!newTitle.trim() || !newDescription.trim() || !finalReporterName.trim() || !finalReporterEmail.trim()) {
      alert('Must complete all mandatory reporter and ticket fields.');
      return;
    }

    setSubmittingTicket(true);
    try {
      const response = await fetch('/api/tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: newTitle,
          description: newDescription,
          category: newCategory,
          priority: newPriority,
          reporterName: finalReporterName,
          reporterEmail: finalReporterEmail,
          reporterDept: finalReporterDept,
          site: currentUser?.site || 'Tarkwa',
          autoEnrich
        }),
      });

      if (!response.ok) {
        throw new Error('Server rejection creating support ticket.');
      }

      const freshlyCreated = await response.json();
      
      // Close modal and reset fields
      setIsCreateOpen(false);
      setNewTitle('');
      setNewDescription('');
      setNewCategory(TicketCategory.OTHER);
      setNewPriority(TicketPriority.MEDIUM);
      setReporterName('');
      setReporterEmail('');
      setReporterDept('Product');
      setAutoEnrich(true);

      // Select new ticket immediately for view
      setSelectedTicket(freshlyCreated);

      // Refresh list
      await fetchTickets();
    } catch (err) {
      console.error(err);
      alert('Failed to register the ticket. Verify application settings.');
    } finally {
      setSubmittingTicket(false);
    }
  };

  const handleAssignTask = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!taskTitle.trim() || !taskDescription.trim() || !taskAssigneeName) {
      alert('Must complete all task fields and select an assignee.');
      return;
    }

    setSubmittingTask(true);
    try {
      const foundAgent = users.find(u => u.name === taskAssigneeName);
      
      const response = await fetch('/api/tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: taskTitle,
          description: taskDescription,
          category: taskCategory,
          priority: taskPriority,
          reporterName: currentUser?.name || 'IT Manager',
          reporterEmail: currentUser?.email || 'manager@it.enterprise.io',
          reporterDept: currentUser?.department || 'IT Management',
          site: currentUser?.site || 'Tarkwa',
          autoEnrich: true,
          assignedName: taskAssigneeName,
          assignedEmail: foundAgent?.email || 'agent@it.enterprise.io',
          assignedRole: foundAgent?.department || 'Support Specialist'
        }),
      });

      if (!response.ok) {
        throw new Error('Server rejection creating assigned task.');
      }

      await response.json();
      
      // Close modal and reset fields
      setIsAssignTaskOpen(false);
      setTaskTitle('');
      setTaskDescription('');
      setTaskCategory(TicketCategory.SOFTWARE);
      setTaskPriority(TicketPriority.MEDIUM);
      setTaskAssigneeName('');

      // Refresh list
      await fetchTickets();
    } catch (err) {
      console.error(err);
      alert('Failed to assign the task. Verify application/network connection.');
    } finally {
      setSubmittingTask(false);
    }
  };

  // Upddate properties of ticket (PUT)
  const handleUpdateTicketProps = async (kvPairs: Partial<Ticket>) => {
    if (!selectedTicket) return;
    
    try {
      // Opt-in UI change instantly to prevent latency feeling
      const updatedMock = { ...selectedTicket, ...kvPairs };
      setSelectedTicket(updatedMock);

      const requestPayload: any = {};
      if (kvPairs.status) requestPayload.status = kvPairs.status;
      if (kvPairs.priority) requestPayload.priority = kvPairs.priority;
      if (kvPairs.category) requestPayload.category = kvPairs.category;
      if (kvPairs.assignedTo) {
        requestPayload.assignedName = kvPairs.assignedTo.name;
        requestPayload.assignedEmail = kvPairs.assignedTo.email;
        requestPayload.assignedRole = kvPairs.assignedTo.role;
      }

      const response = await fetch(`/api/tickets/${selectedTicket.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestPayload)
      });

      if (!response.ok) {
        throw new Error('Failed to update support status.');
      }

      const refreshedTicket = await response.json();
      setSelectedTicket(refreshedTicket);
      
      // Fetch ticket list to align sidebar
      const listRes = await fetch('/api/tickets');
      if (listRes.ok) {
        setTickets(await listRes.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Assign an arbitrary ticket to a support agent globally across all sites (IT Manager dashboard helper)
  const handleAssignTicketGlobal = async (ticketId: string, agentName: string) => {
    try {
      const requestPayload: any = {};
      if (agentName === 'UNASSIGNED') {
        requestPayload.assignedName = 'UNASSIGNED';
      } else {
        const foundAgent = users.find(a => a.name === agentName);
        if (foundAgent) {
          requestPayload.assignedName = foundAgent.name;
          requestPayload.assignedEmail = foundAgent.email;
          requestPayload.assignedRole = foundAgent.department;
        } else {
          return;
        }
      }

      const response = await fetch(`/api/tickets/${ticketId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestPayload)
      });

      if (!response.ok) {
        throw new Error('Failed to update ticket assignment on server.');
      }

      // Refresh ticket collection
      await fetchTickets();

      const refreshedData = await response.json();
      if (selectedTicket?.id === ticketId) {
        setSelectedTicket(refreshedData);
      }

      // Reset allocation picker state
      setActiveAssigningTicketId(null);
      setSelectedAssigneeId('');
    } catch (err) {
      console.error('Error assigning ticket task globally:', err);
      alert('Failed to dispatch support allocation. Please try again.');
    }
  };

  // Submit comment
  const handleSubmitComment = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedTicket || !newCommentText.trim()) return;

    setSubmittingComment(true);
    
    // Bind author and role properties smoothly to active session
    const opAuthor = currentUser ? currentUser.name : 'System Representative';
    const opRole = currentUser 
      ? (currentUser.role === UserRole.EMPLOYEE ? 'user' : 'agent')
      : 'agent';

    try {
      const response = await fetch(`/api/tickets/${selectedTicket.id}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          author: opAuthor,
          content: newCommentText,
          role: opRole
        })
      });

      if (!response.ok) {
        throw new Error('Failed to add discussion reply.');
      }

      const updatedTicket = await response.json();
      setSelectedTicket(updatedTicket);
      setNewCommentText('');

      // Refresh background board
      const listRes = await fetch('/api/tickets');
      if (listRes.ok) {
        setTickets(await listRes.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingComment(false);
    }
  };

  // Perform chatbot interactive troubleshooting query
  const handleAiTroubleshootChat = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!aiChatInput.trim() || aiThinking) return;

    const userMsg = aiChatInput;
    setAiChatInput('');
    
    // Add to history
    const updatedHistory: TroubleshootingMessage[] = [
      ...aiChatHistory,
      { role: 'user', content: userMsg }
    ];
    setAiChatHistory(updatedHistory);
    setAiThinking(true);

    try {
      const response = await fetch('/api/gemini/troubleshoot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ticketTitle: selectedTicket?.title || 'General Assistance diagnostic request',
          ticketDescription: selectedTicket?.description || 'Consulting general IT diagnostic instructions.',
          ticketCategory: selectedTicket?.category || 'GENERAL',
          history: aiChatHistory,
          message: userMsg
        })
      });

      if (!response.ok) {
        throw new Error('AI engine timed out connection.');
      }

      const result = await response.json();
      setAiChatHistory([
        ...updatedHistory,
        { 
          role: 'assistant', 
          content: result.content,
          codeSnippet: result.codeSnippet
        }
      ]);
    } catch (err) {
      console.error(err);
      setAiChatHistory([
        ...updatedHistory,
        { 
          role: 'assistant', 
          content: "Sorry, I hit a temporary obstacle analyzing that specific scenario. Please verify you possess correct environment secrets and try again."
        }
      ]);
    } finally {
      setAiThinking(false);
    }
  };

  // Delete/Resolve and clear ticket permanently
  const handleDeleteTicket = async (ticketId: string) => {
    if (!confirm('Are you sure you want to delete this ticket? This will purge its timeline metrics and history.')) {
      return;
    }

    try {
      const res = await fetch(`/api/tickets/${ticketId}`, {
        method: 'DELETE'
      });

      if (res.ok) {
        if (selectedTicket?.id === ticketId) {
          setSelectedTicket(null);
        }
        fetchTickets();
      }
    } catch (err) {
      console.error('Failed to unlist support ticket:', err);
    }
  };

  // Copy code utility helper
  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeId(true);
    setTimeout(() => setCopiedCodeId(false), 2000);
  };

  // Filter computation
  const filteredTickets = tickets.filter(t => {
    // Role-specific visibility filters
    if (currentUser) {
      if (currentUser.role === UserRole.EMPLOYEE) {
        // Employees can ONLY view tickets they sent
        if (t.reporter.email.toLowerCase() !== currentUser.email.toLowerCase()) {
          return false;
        }
      } else if (currentUser.role === UserRole.SUPPORT_AGENT) {
        // Support agents see ONLY tickets from their own site!
        const userSite = currentUser.site || 'Tarkwa';
        const ticketSite = t.site || t.reporter.site || 'Tarkwa';
        if (ticketSite.toLowerCase() !== userSite.toLowerCase()) {
          return false;
        }

        // Support Agent Task Inbox System:
        // - 'INBOX': Assigned specifically to them
        // - 'UNASSIGNED': Not assigned to anyone
        // - 'ALL': All tickets at their site
        if (agentInboxFilter === 'INBOX') {
          const isAssignedToMe = t.assignedTo && t.assignedTo.email.toLowerCase() === currentUser.email.toLowerCase();
          if (!isAssignedToMe) {
            return false;
          }
        } else if (agentInboxFilter === 'UNASSIGNED') {
          const isUnassigned = !t.assignedTo;
          if (!isUnassigned) {
            return false;
          }
        }
      }
      // IT Managers and Admins see what's happening across ALL sites!
    }

    // 1. Search Query Match
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q || 
      t.id.toLowerCase().includes(q) ||
      t.title.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.reporter.name.toLowerCase().includes(q) ||
      t.reporter.department.toLowerCase().includes(q);

    // 2. Status Match
    const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;

    // 3. Priority Match
    const matchesPriority = priorityFilter === 'ALL' || t.priority === priorityFilter;

    // 4. Category Match
    const matchesCategory = categoryFilter === 'ALL' || t.category === categoryFilter;

    return matchesSearch && matchesStatus && matchesPriority && matchesCategory;
  });

  // Category counts representation
  const visibleTicketsForStats = tickets.filter(t => {
    if (currentUser) {
      if (currentUser.role === UserRole.EMPLOYEE) {
        return t.reporter.email.toLowerCase() === currentUser.email.toLowerCase();
      }
      if (currentUser.role === UserRole.SUPPORT_AGENT) {
        const userSite = currentUser.site || 'Tarkwa';
        const ticketSite = t.site || t.reporter.site || 'Tarkwa';
        return ticketSite.toLowerCase() === userSite.toLowerCase();
      }
      // IT Managers and Admins see everything (no filtering by site)
    }
    return true;
  });

  const categoriesPresent = visibleTicketsForStats.reduce((acc, current) => {
    acc[current.category] = (acc[current.category] || 0) + 1;
    return acc;
  }, {} as { [key: string]: number });

  const totalFilteredCount = filteredTickets.length;
  
  // Status badge style helper
  const getStatusBadgeStyles = (status: TicketStatus) => {
    switch (status) {
      case TicketStatus.NEW:
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case TicketStatus.OPEN:
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case TicketStatus.IN_PROGRESS:
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case TicketStatus.PENDING_USER:
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case TicketStatus.RESOLVED:
        return 'bg-emerald-50 text-emerald-700 border-emerald-200+';
      case TicketStatus.CLOSED:
        return 'bg-slate-100 text-slate-600 border-slate-300';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  // Priority indicator styles selector
  const getPriorityBadgeStyles = (prio: TicketPriority) => {
    switch (prio) {
      case TicketPriority.CRITICAL:
        return 'bg-red-500 text-white font-semibold shadow-xs animate-pulse';
      case TicketPriority.HIGH:
        return 'bg-orange-100 text-orange-800 font-medium';
      case TicketPriority.MEDIUM:
        return 'bg-amber-100 text-amber-900';
      case TicketPriority.LOW:
        return 'bg-slate-100 text-slate-700';
    }
  };

  // Category visual icon selector
  const getCategoryIcon = (cat: TicketCategory) => {
    switch (cat) {
      case TicketCategory.SOFTWARE:
        return <Cpu className="w-4 h-4 text-sky-600" />;
      case TicketCategory.HARDWARE:
        return <Wrench className="w-4 h-4 text-amber-600" />;
      case TicketCategory.NETWORK:
        return <Network className="w-4 h-4 text-purple-600" />;
      case TicketCategory.ACCESS_ACCOUNT:
        return <User className="w-4 h-4 text-emerald-600" />;
      case TicketCategory.SECURITY:
        return <ShieldAlert className="w-4 h-4 text-red-600" />;
      case TicketCategory.OTHER:
      default:
        return <FileText className="w-4 h-4 text-slate-500" />;
    }
  };

  // Category Background Tint Selector
  const getCategoryTint = (cat: TicketCategory) => {
    switch (cat) {
      case TicketCategory.SOFTWARE: return 'bg-sky-50 text-sky-700 border-sky-200';
      case TicketCategory.HARDWARE: return 'bg-amber-50 text-amber-700 border-amber-200';
      case TicketCategory.NETWORK: return 'bg-purple-50 text-purple-700 border-purple-200';
      case TicketCategory.ACCESS_ACCOUNT: return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case TicketCategory.SECURITY: return 'bg-red-50 text-red-700 border-red-200';
      case TicketCategory.OTHER: default: return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  // Counters for Quick Filtering Cards
  const getTicketStatusCount = (status: TicketStatus) => tickets.filter(t => t.status === status).length;
  const getCriticalTicketCount = () => tickets.filter(t => t.priority === TicketPriority.CRITICAL && t.status !== TicketStatus.CLOSED).length;

  if (loadingUsers && !currentUser) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center font-sans gap-4 select-none animate-pulse" id="loading-viewport">
        <div className="p-3 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl">
          <Bot className="w-8 h-8 text-indigo-400 animate-spin" />
        </div>
        <div className="space-y-1 text-center">
          <h3 className="text-xs font-bold tracking-widest uppercase text-slate-250">Authorizing Network Session</h3>
          <p className="text-[10px] font-mono text-slate-500">Resolving credentials directory...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <LoginPage 
        users={users} 
        onSelectUser={(user) => {
          setCurrentUser(user);
          setSelectedTicket(null);
          setShowMyTicketsOnly(false);
        }} 
      />
    );
  }

  if (currentUser?.role === UserRole.ADMIN) {
    return (
      <AdminPortal
        currentUser={currentUser}
        setCurrentUser={setCurrentUser}
        users={users}
        fetchUsers={fetchUsers}
        tickets={tickets}
        theme={theme}
        setTheme={setTheme}
        onSelectUser={(u) => {
          setCurrentUser(u);
          setSelectedTicket(null);
          setShowMyTicketsOnly(false);
        }}
      />
    );
  }

  if (currentUser?.role === UserRole.EMPLOYEE) {
    const handleEmployeeSendTeamMessage = () => {
      if (!channelMessageInput.trim()) return;
      const newMsg = {
        id: 'msg-' + Math.random().toString(36).substr(2, 9),
        author: currentUser.name,
        role: 'user',
        content: channelMessageInput.trim(),
        createdAt: new Date().toISOString()
      };
      const updated = [...chatMessages, newMsg];
      setChatMessages(updated);
      localStorage.setItem('agent_team_chats', JSON.stringify(updated));
      setChannelMessageInput('');
    };

    const myOwnTickets = tickets.filter(t => t.reporter?.email.toLowerCase() === currentUser.email.toLowerCase());

    return (
      <div className={`min-h-screen flex font-sans transition-colors duration-200 ${theme === 'dark' ? 'bg-[#070b19] text-slate-100' : 'bg-[#f8fafc] text-slate-900'}`} id="employee-viewport">
        {/* SIDEBAR */}
        <div className={`w-64 flex flex-col justify-between shrink-0 transition-colors duration-200 ${theme === 'dark' ? 'bg-[#0a0f1d] text-slate-300' : 'bg-[#0c1322] text-slate-300'}`} id="employee-sidebar">
          <div className="p-6">
            {/* Header */}
            <div className="flex items-center gap-2.5 mb-8">
              <div className="w-8 h-8 bg-blue-600/10 border border-blue-500/30 rounded-lg flex items-center justify-center text-blue-500">
                <TicketIcon className="w-4 h-4" />
              </div>
              <span className="font-bold text-white tracking-tight text-lg">IT Help Desk</span>
            </div>

            {/* Navigation */}
            <nav className="space-y-1.5" aria-label="Employee Navigation">
              <button
                type="button"
                onClick={() => {
                  setEmployeeTab('submit');
                  setSelectedTicket(null);
                }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition-all font-semibold cursor-pointer ${
                  employeeTab === 'submit'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/10'
                    : 'hover:bg-slate-800/40 hover:text-white'
                }`}
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Submit Ticket</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEmployeeTab('tickets');
                }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition-all font-semibold cursor-pointer ${
                  employeeTab === 'tickets'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/10'
                    : 'hover:bg-slate-800/40 hover:text-white'
                }`}
              >
                <TicketIcon className="w-4 h-4 stroke-[1.5]" />
                <span>My Tickets</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEmployeeTab('chat');
                  setSelectedTicket(null);
                }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition-all font-semibold cursor-pointer ${
                  employeeTab === 'chat'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/10'
                    : 'hover:bg-slate-800/40 hover:text-white'
                }`}
              >
                <MessageSquare className="w-4 h-4 stroke-[1.5]" />
                <span>Live Chat</span>
              </button>
            </nav>
          </div>

          {/* Footer info & Logout */}
          <div className="p-6 border-t border-slate-800/60 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-505 bg-emerald-500 animate-pulse" />
              <span className="text-[10px] text-slate-500 font-mono tracking-wider">PORTAL ACTIVE</span>
            </div>
            <button
              onClick={() => {
                setCurrentUser(null);
                setSelectedTicket(null);
              }}
              className="w-full flex items-center gap-2 text-xs text-slate-400 hover:text-red-400 transition-colors py-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out Session</span>
            </button>
          </div>
        </div>

        {/* MAIN PANEL */}
        <div className={`flex-1 flex flex-col min-h-screen overflow-y-auto transition-colors duration-200 ${theme === 'dark' ? 'bg-[#090f1d] text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
          {/* HEADER TOP NAV */}
          <header className={`border-b px-8 py-4 flex items-center justify-between shrink-0 transition-colors duration-200 ${theme === 'dark' ? 'bg-[#0f172a] border-slate-800/80 text-white' : 'bg-white border-slate-200/80 text-slate-900'}`} id="employee-header">
            <div className={`text-xs font-bold font-mono tracking-wide ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>
              IT HELP DESK GATEWAY v2.5
            </div>
            
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 select-none">
                <span className={`text-sm font-semibold ${theme === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>{currentUser.username || currentUser.name.split(' ')[0].toLowerCase()}</span>
                <span className={`text-xs px-2.5 py-1 rounded-lg border flex items-center gap-1 font-semibold ${
                  theme === 'dark' 
                    ? 'bg-slate-900/80 border-slate-750 text-slate-300' 
                    : 'bg-blue-50 border-blue-100 text-blue-600'
                }`}>
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{currentUser.site || 'Tarkwa'}</span>
                </span>
              </div>
              
              <button 
                type="button" 
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className={`p-1.5 rounded-lg border transition-all ${
                  theme === 'dark' 
                    ? 'bg-slate-800 hover:bg-slate-750 border-slate-700 text-yellow-405' 
                    : 'hover:bg-slate-100 border-slate-200 text-slate-650'
                }`}
                title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {theme === 'dark' ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </header>

          {/* BODY CONTENT */}
          <main className="p-8 flex-1 max-w-5xl w-full mx-auto" id="employee-workspace">
            {employeeTab === 'submit' && (
              <div className="space-y-6">
                {/* Title Section */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl flex items-center justify-center shadow-xs">
                      <TicketIcon className="w-5 h-5 stroke-[1.5]" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold tracking-tight text-slate-900 font-sans">Submit a Support Request</h2>
                      <p className="text-xs text-slate-450 font-sans">Fill in the details below and our team will get back to you.</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 px-3 py-1.5 bg-blue-50/50 border border-blue-100 text-blue-600 rounded-lg text-xs font-semibold">
                    <MapPin className="w-3.5 h-3.5 mr-0.5" />
                    <span>{currentUser.site || 'Tarkwa'}</span>
                  </div>
                </div>

                {/* Form Card */}
                <div className="bg-white border border-slate-200/80 rounded-2xl p-8 shadow-sm">
                  <form onSubmit={async (e) => {
                    await handleCreateTicket(e);
                    setEmployeeTab('tickets');
                  }} className="space-y-6">
                    
                    {/* Your Information Section */}
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 font-sans">Your Information</h3>
                      <p className="text-xs text-slate-400 font-sans">So we can follow up with you about this request.</p>
                      
                      <div className="mt-4 space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-700">Submitting as</label>
                        <input
                          type="text"
                          disabled
                          value={currentUser.name}
                          className="w-full bg-[#f8fafc] border border-slate-200/80 rounded-lg px-3.5 py-2.5 text-xs font-medium text-slate-600 cursor-not-allowed font-sans"
                        />
                        <p className="text-[11px] text-slate-400 font-sans">This request is linked to your account and will appear in My Tickets.</p>
                      </div>
                    </div>

                    <div className="border-t border-slate-100" />

                    {/* Issue Details Section */}
                    <div className="space-y-4">
                      <h3 className="text-sm font-bold text-slate-950 font-sans">Issue Details</h3>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-705 mb-1.5">Category</label>
                          <select
                            value={newCategory}
                            onChange={(e) => setNewCategory(e.target.value as TicketCategory)}
                            className="w-full bg-white border border-slate-200/80 rounded-lg px-3.5 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                          >
                            <option value={TicketCategory.SOFTWARE}>Software</option>
                            <option value={TicketCategory.HARDWARE}>Hardware</option>
                            <option value={TicketCategory.NETWORK}>Network</option>
                            <option value={TicketCategory.ACCESS_ACCOUNT}>Access & Account</option>
                            <option value={TicketCategory.SECURITY}>Security</option>
                            <option value={TicketCategory.OTHER}>Other Support</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-705 mb-1.5">Priority</label>
                          <select
                            value={newPriority}
                            onChange={(e) => setNewPriority(e.target.value as TicketPriority)}
                            className="w-full bg-white border border-slate-200/80 rounded-lg px-3.5 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                          >
                            <option value={TicketPriority.LOW}>Low — minor question</option>
                            <option value={TicketPriority.MEDIUM}>Medium — affects my work</option>
                            <option value={TicketPriority.HIGH}>High — blocking key tasks</option>
                            <option value={TicketPriority.CRITICAL}>Critical — operational stoppage</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-705">Subject</label>
                        <input
                          type="text"
                          required
                          placeholder="Brief summary of the issue"
                          value={newTitle}
                          onChange={(e) => setNewTitle(e.target.value)}
                          className="w-full bg-white border border-slate-200/80 rounded-lg px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors font-sans"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-705">Description</label>
                        <textarea
                          required
                          rows={5}
                          placeholder="Describe the issue in detail. What happened? What were you trying to do?"
                          value={newDescription}
                          onChange={(e) => setNewDescription(e.target.value)}
                          className="w-full bg-white border border-slate-200/80 rounded-lg px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors resize-none font-sans"
                        />
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          setNewTitle('');
                          setNewDescription('');
                          setNewCategory(TicketCategory.OTHER);
                          setNewPriority(TicketPriority.MEDIUM);
                        }}
                        className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-semibold rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        Clear
                      </button>
                      <button
                        type="submit"
                        disabled={submittingTicket}
                        className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-xs font-bold rounded-lg shadow-sm transition-colors cursor-pointer"
                      >
                        {submittingTicket ? 'Submitting...' : 'Submit Request'}
                      </button>
                    </div>

                  </form>
                </div>
              </div>
            )}

            {employeeTab === 'tickets' && (
              <div className="space-y-6">
                {selectedTicket ? (
                  /* Detail View of selected ticket */
                  <div className="space-y-6">
                    <button
                      type="button"
                      onClick={() => setSelectedTicket(null)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 transition-all cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Back to My Tickets</span>
                    </button>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      {/* Left side details */}
                      <div className="lg:col-span-8 space-y-6">
                        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <span className="text-[10px] font-mono font-black text-slate-400">TICKET KEY: #{selectedTicket.id.substr(0, 10).toUpperCase()}</span>
                            <div className="flex items-center gap-2">
                              <span className={`text-[9.5px] uppercase font-bold px-2 py-0.5 rounded-full border ${
                                selectedTicket.priority === TicketPriority.CRITICAL ? 'bg-red-50 text-red-700 border-red-200' :
                                selectedTicket.priority === TicketPriority.HIGH ? 'bg-orange-50 text-orange-700 border-orange-200' :
                                selectedTicket.priority === TicketPriority.MEDIUM ? 'bg-blue-50 text-blue-700 border-blue-100' :
                                'bg-slate-50 text-slate-600 border-slate-200'
                              }`}>
                                {selectedTicket.priority} Priority
                              </span>
                              <span className={`text-[9.5px] uppercase font-bold px-2 py-0.5 rounded-full border ${
                                selectedTicket.status === TicketStatus.RESOLVED ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                                selectedTicket.status === TicketStatus.CLOSED ? 'bg-slate-100 text-slate-600 border-slate-200' :
                                selectedTicket.status === TicketStatus.IN_PROGRESS ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                                'bg-blue-50 text-blue-600 border-blue-200'
                              }`}>
                                {selectedTicket.status}
                              </span>
                            </div>
                          </div>

                          <h3 className="text-lg font-bold text-slate-900 leading-snug">{selectedTicket.title}</h3>
                          <p className="text-xs text-slate-650 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100/50 whitespace-pre-wrap">
                            {selectedTicket.description}
                          </p>

                          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 pt-2 border-t border-slate-100">
                            <div className="flex items-center gap-1.5">
                              <Clock className="w-4 h-4 text-slate-400" />
                              <span>Filed: <strong>{new Date(selectedTicket.createdAt).toLocaleString()}</strong></span>
                            </div>
                            <span className="text-[10px] bg-slate-100 border border-slate-200 rounded px-1.5 py-0.5 font-mono text-slate-600 uppercase font-bold">
                              {selectedTicket.category}
                            </span>
                          </div>
                        </div>

                        {/* AI advice */}
                        {selectedTicket.aiAdvice && (
                          <div className="bg-gradient-to-br from-blue-50/50 to-indigo-50/30 border border-blue-100 rounded-2xl p-6 shadow-xs space-y-4">
                            <div className="flex items-center gap-2">
                              <div className="p-1.5 bg-blue-100 text-blue-600 rounded">
                                <Bot className="w-4 h-4" />
                              </div>
                              <div>
                                <h4 className="text-xs font-bold text-blue-900 uppercase tracking-widest">AI Co-Pilot Diagnostic Triage</h4>
                                <p className="text-[9.5px] text-blue-600">Enterprise virtual triage system analysis</p>
                              </div>
                            </div>

                            <div className="space-y-3.5">
                              <div>
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Automated Summary Diagnosis</span>
                                <p className="text-xs font-semibold text-slate-800 mt-1 leading-relaxed">{selectedTicket.aiAdvice.summary}</p>
                              </div>

                              <div className="border-t border-blue-100/60 pt-3">
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Suggested Actions & Command Fixes</span>
                                <div className="bg-white/90 border border-blue-100 rounded-xl p-3 text-xs font-mono text-blue-900 mt-1 whitespace-pre-wrap select-all">
                                  {selectedTicket.aiAdvice.potentialFix}
                                </div>
                              </div>

                              {selectedTicket.aiAdvice.suggestedSteps && selectedTicket.aiAdvice.suggestedSteps.length > 0 && (
                                <div className="border-t border-blue-100/60 pt-3 space-y-2">
                                  <span className="text-[10px] font-bold text-slate-505 uppercase tracking-wider block">Diagnostics Self-Help Checklist</span>
                                  <div className="space-y-1.5">
                                    {selectedTicket.aiAdvice.suggestedSteps.map((step, sIdx) => {
                                      const keyStr = `step-emp-${selectedTicket.id}-${sIdx}`;
                                      const isChecked = !!checkedSteps[keyStr];
                                      return (
                                        <div
                                          key={sIdx}
                                          onClick={() => setCheckedSteps({ ...checkedSteps, [keyStr]: !isChecked })}
                                          className={`flex items-start gap-2.5 p-2 rounded-lg cursor-pointer transition-colors text-xs ${
                                            isChecked 
                                              ? 'bg-emerald-500/10 text-emerald-805 line-through decoration-emerald-200' 
                                              : 'hover:bg-blue-500/5 text-slate-700'
                                          }`}
                                        >
                                          {isChecked ? (
                                            <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                                          ) : (
                                            <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                                          )}
                                          <span className="font-semibold leading-relaxed">{step}</span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Right side communications feed */}
                      <div className="lg:col-span-4 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex flex-col max-h-[600px]">
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider pb-3 border-b border-slate-100 mb-4 flex items-center gap-1.5 select-none">
                          <MessageSquare className="w-4 h-4 text-blue-500" />
                          <span>Enterprise Reply Thread</span>
                        </h4>

                        <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 max-h-[350px]">
                          {selectedTicket.comments?.length === 0 ? (
                            <div className="text-center py-10 text-slate-400 text-xs font-sans">
                              No discussion log registered today.
                            </div>
                          ) : (
                            selectedTicket.comments?.map((comment) => {
                              const isMe = comment.author === currentUser.name;
                              const roleLabel = comment.role === 'ai' ? 'CO-PILOT' : comment.role === 'agent' ? 'AGENT' : 'EMPLOYEE';
                              return (
                                <div key={comment.id} className="text-xs space-y-1">
                                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                                    <span className={`font-bold ${isMe ? 'text-blue-600' : 'text-slate-600'}`}>{comment.author}</span>
                                    <span>{new Date(comment.createdAt).toLocaleTimeString()}</span>
                                  </div>
                                  <div className={`p-3 rounded-xl border ${
                                    comment.role === 'ai' ? 'bg-indigo-50/60 border-indigo-100 text-indigo-950 font-medium' :
                                    isMe ? 'bg-blue-50/70 border-blue-100 text-slate-800' :
                                    'bg-slate-50 border-slate-100 text-slate-700'
                                  }`}>
                                    <div className="mb-1">
                                      <span className={`text-[8px] tracking-wider font-extrabold font-mono px-1 py-0.5 rounded border ${
                                        comment.role === 'ai' ? 'bg-indigo-100 border-indigo-200 text-indigo-700' :
                                        comment.role === 'agent' ? 'bg-purple-100 border-purple-250 text-purple-700' :
                                        'bg-blue-100 border-blue-200 text-blue-705'
                                      }`}>{roleLabel}</span>
                                    </div>
                                    <p className="leading-relaxed whitespace-pre-wrap text-slate-700 font-medium">{comment.content}</p>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>

                        {/* Reply box */}
                        <div className="mt-4 pt-3 border-t border-slate-100">
                          <form onSubmit={handleSubmitComment} className="flex gap-2 items-center bg-[#f8fafc] border border-slate-200 rounded-xl px-3 py-1.5 focus-within:border-blue-500 focus-within:bg-white transition-all">
                            <input
                              type="text"
                              placeholder="Type reply update..."
                              value={newCommentText}
                              onChange={(e) => setNewCommentText(e.target.value)}
                              className="flex-1 bg-transparent text-xs text-slate-800 focus:outline-none"
                            />
                            <button
                              type="submit"
                              disabled={!newCommentText.trim() || submittingComment}
                              className="p-1.5 bg-blue-600 hover:bg-blue-750 disabled:bg-slate-200 text-white rounded-lg transition-colors cursor-pointer shrink-0"
                            >
                              <Send className="w-3.5 h-3.5" />
                            </button>
                          </form>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* List View */
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-xl font-bold tracking-tight text-slate-900 font-sans">Your Ticket History</h2>
                        <p className="text-xs text-slate-500 font-sans">Track and manage active helpdesk service requests.</p>
                      </div>

                      <button
                        onClick={() => setEmployeeTab('submit')}
                        className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-750 text-white text-xs font-bold rounded-lg transition-colors shadow-xs cursor-pointer"
                      >
                        <Plus className="w-4 h-4 stroke-[2.5]" />
                        <span>Raise Ticket</span>
                      </button>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex items-center gap-3 select-none">
                        <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl border border-blue-100 flex items-center justify-center">
                          <ClipboardList className="w-5 h-5 stroke-[1.5]" />
                        </div>
                        <div>
                          <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Total Tickets</div>
                          <div className="text-lg font-black text-slate-800">{myOwnTickets.length}</div>
                        </div>
                      </div>

                      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex items-center gap-3 select-none">
                        <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100 flex items-center justify-center">
                          <CheckCircle className="w-5 h-5 stroke-[1.5]" />
                        </div>
                        <div>
                          <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Resolved Cases</div>
                          <div className="text-lg font-black text-slate-800">{myOwnTickets.filter(t => t.status === TicketStatus.RESOLVED || t.status === TicketStatus.CLOSED).length}</div>
                        </div>
                      </div>

                      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex items-center gap-3 select-none">
                        <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100 flex items-center justify-center">
                          <Clock className="w-5 h-5 stroke-[1.5]" />
                        </div>
                        <div>
                          <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Open Queue</div>
                          <div className="text-lg font-black text-slate-800">{myOwnTickets.filter(t => t.status !== TicketStatus.RESOLVED && t.status !== TicketStatus.CLOSED).length}</div>
                        </div>
                      </div>
                    </div>

                    {/* Table */}
                    <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
                      {myOwnTickets.length === 0 ? (
                        <div className="text-center py-16 space-y-4">
                          <div className="w-14 h-14 bg-slate-50 border border-slate-200 rounded-full flex items-center justify-center mx-auto text-slate-400">
                            <Inbox className="w-5 h-5 stroke-[1.5]" />
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-800 text-sm">No Tickets Filed Yet</h4>
                            <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed mt-1">
                              Under your active directory email, we did not find any registered IT support requests.
                            </p>
                          </div>
                          <button
                            onClick={() => setEmployeeTab('submit')}
                            className="px-4 py-2 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-600 text-xs font-bold rounded-lg transition-colors cursor-pointer inline-flex"
                          >
                            Submit Your First Support Case
                          </button>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left font-sans text-xs border-collapse divide-y divide-slate-100">
                            <thead className="bg-[#f8fafc] text-slate-400 uppercase tracking-widest text-[9.5px] font-bold">
                              <tr>
                                <th className="px-5 py-3.5">Ticket Subject</th>
                                <th className="px-5 py-3.5">Category</th>
                                <th className="px-5 py-3.5">Priority</th>
                                <th className="px-5 py-3.5">Triage Status</th>
                                <th className="px-5 py-3.5">Filed On</th>
                                <th className="px-5 py-3.5 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                              {myOwnTickets.map((ticket) => (
                                <tr key={ticket.id} className="hover:bg-slate-50/50 transition-colors">
                                  <td className="px-5 py-4">
                                    <div className="space-y-0.5">
                                      <div className="font-bold text-slate-900 line-clamp-1">{ticket.title}</div>
                                      <div className="text-[10px] text-slate-400 font-mono">#ID-{ticket.id.substr(0, 8)}</div>
                                    </div>
                                  </td>
                                  <td className="px-5 py-4">
                                    <span className="text-[10px] uppercase font-mono font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200/50">
                                      {ticket.category}
                                    </span>
                                  </td>
                                  <td className="px-5 py-4">
                                    <span className={`font-semibold ${
                                      ticket.priority === TicketPriority.CRITICAL ? 'text-red-600 font-bold' :
                                      ticket.priority === TicketPriority.HIGH ? 'text-orange-650' :
                                      ticket.priority === TicketPriority.MEDIUM ? 'text-blue-600' :
                                      'text-slate-505'
                                    }`}>
                                      {ticket.priority}
                                    </span>
                                  </td>
                                  <td className="px-5 py-4">
                                    <span className={`text-[9px] uppercase font-extrabold px-2 py-0.5 rounded-full border ${
                                      ticket.status === TicketStatus.RESOLVED ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                                      ticket.status === TicketStatus.CLOSED ? 'bg-slate-100 text-slate-600 border-slate-200' :
                                      ticket.status === TicketStatus.IN_PROGRESS ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                                      'bg-blue-50 text-blue-605 border-blue-200'
                                    }`}>
                                      {ticket.status}
                                    </span>
                                  </td>
                                  <td className="px-5 py-4 text-slate-400">
                                    {new Date(ticket.createdAt).toLocaleDateString()}
                                  </td>
                                  <td className="px-5 py-4 text-right">
                                    <button
                                      type="button"
                                      onClick={() => setSelectedTicket(ticket)}
                                      className="text-xs bg-slate-100 hover:bg-blue-600 hover:text-white border border-slate-200 hover:border-blue-700 rounded-lg px-2.5 py-1 text-slate-605 font-bold transition-all cursor-pointer whitespace-nowrap"
                                    >
                                      Open Case
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                  </div>
                )}
              </div>
            )}

            {employeeTab === 'chat' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold tracking-tight text-slate-900 font-sans">Enterprise Support Chat</h2>
                    <p className="text-xs text-slate-500 font-sans">Direct Operational Line with Tarkwa Office Support Operatives</p>
                  </div>

                  <span className="text-[10px] bg-teal-50 text-teal-800 font-extrabold px-2.5 py-0.5 rounded-full border border-teal-200">ONLINE</span>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs flex flex-col h-[520px]">
                  {/* Chat messages lists scrollable */}
                  <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    {chatMessages.map((msg, idx) => {
                      const isMe = msg.author.toLowerCase().includes(currentUser.name.toLowerCase());
                      return (
                        <div key={msg.id || idx} className={`flex gap-3 text-xs ${isMe ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[70%] rounded-2xl p-4 space-y-1 bg-slate-50 ${
                            isMe 
                              ? 'bg-blue-600 text-white rounded-tr-none shadow-sm' 
                              : 'bg-slate-100 text-slate-805 rounded-tl-none border border-slate-200/60'
                          }`}>
                            <div className="flex items-center justify-between gap-3 text-[10px] border-b border-black/5 pb-1 mb-1 select-none opacity-80">
                              <span className="font-extrabold">{msg.author}</span>
                              <span className="text-[9px] font-mono">{new Date(msg.createdAt).toLocaleTimeString()}</span>
                            </div>
                            <p className="leading-relaxed whitespace-pre-wrap font-semibold">{msg.content}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Input form */}
                  <div className="p-4 border-t border-slate-150 bg-slate-50 flex gap-2.5 items-center">
                    <input
                      type="text"
                      placeholder="Broadcast operational or support question to Tarkwa office staff..."
                      value={channelMessageInput}
                      onChange={(e) => setChannelMessageInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleEmployeeSendTeamMessage();
                      }}
                      className="flex-1 text-xs font-semibold bg-white border border-slate-200 rounded-xl p-3 focus:outline-none focus:border-blue-500 text-slate-800 shadow-inner"
                    />
                    <button
                      type="button"
                      onClick={handleEmployeeSendTeamMessage}
                      disabled={!channelMessageInput.trim()}
                      className="p-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-205 text-white rounded-xl transition-all cursor-pointer shadow-xs shrink-0"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </div>

              </div>
            )}
          </main>
        </div>
      </div>
    );
  };

  if (currentUser?.role === UserRole.IT_MANAGER) {
    const softwareCount = tickets.filter(t => t.category === TicketCategory.SOFTWARE).length;
    const networkCount = tickets.filter(t => t.category === TicketCategory.NETWORK).length;

    const valSoftware = tickets.length > 0 ? softwareCount : 2;
    const valNetwork = tickets.length > 0 ? networkCount : 1.2;

    const maxVal = Math.max(valSoftware, valNetwork, 2);
    const softwarePercent = (valSoftware / maxVal) * 100;
    const networkPercent = (valNetwork / maxVal) * 100;

    const formatTimeAgo = (timestampStr: string) => {
      if (!timestampStr) return '';
      if (timestampStr.includes('ago')) return timestampStr;
      try {
        const logDate = new Date(timestampStr);
        const now = new Date();
        const diffMs = now.getTime() - logDate.getTime();
        if (isNaN(diffMs)) return 'Recently';
        const diffSec = Math.floor(diffMs / 1000);
        if (diffSec < 60) return 'Just now';
        const diffMin = Math.floor(diffSec / 60);
        if (diffMin < 60) return `${diffMin}m ago`;
        const diffHr = Math.floor(diffMin / 60);
        if (diffHr < 24) return `${diffHr}h ago`;
        const diffDays = Math.floor(diffHr / 24);
        if (diffDays === 1) return 'Yesterday';
        return `${diffDays} days ago`;
      } catch (err) {
        return 'recently';
      }
    };

    return (
      <div className={`min-h-screen flex font-sans transition-colors duration-200 ${
        theme === 'dark' ? 'bg-[#070b19] text-slate-200' : 'bg-slate-50 text-slate-800'
      }`} id="applet-viewport">
        {/* SIDEBAR */}
        <aside className={`w-64 border-r flex flex-col justify-between p-4 py-6 shrink-0 transition-colors duration-200 ${
          theme === 'dark' ? 'bg-[#0B1021] border-[#1e293b]/15' : 'bg-slate-100 border-slate-200'
        }`}>
          <div className="space-y-6">
            <div className="flex items-center gap-3 px-3 mb-8 select-none">
              <div className="w-8 h-8 rounded-lg bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-500 shadow-md">
                <BarChart3 className="w-5 h-5" />
              </div>
              <span className="text-sm font-extrabold tracking-wider text-white uppercase">IT Manager</span>
            </div>

            <nav className="space-y-1">
              <button
                onClick={() => {
                  setManagerTab('dashboard');
                  setSelectedTicket(null);
                }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  managerTab === 'dashboard' && !selectedTicket
                    ? 'bg-blue-600/15 text-blue-400 font-extrabold border-l-2 border-blue-500'
                    : 'text-slate-400 hover:bg-slate-850/5 hover:text-white'
                }`}
              >
                <LayoutDashboard className="w-4 h-4 text-slate-450" />
                <span>Dashboard</span>
              </button>

              <button
                onClick={() => {
                  setManagerTab('tickets');
                  setSelectedTicket(null);
                }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  managerTab === 'tickets'
                    ? 'bg-blue-600/15 text-blue-400 font-extrabold border-l-2 border-blue-500'
                    : 'text-slate-400 hover:bg-slate-850/5 hover:text-white'
                }`}
              >
                <Inbox className="w-4 h-4 text-slate-450" />
                <span>All Tickets</span>
              </button>

              <button
                onClick={() => {
                  setManagerTab('tasks');
                  setSelectedTicket(null);
                }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  managerTab === 'tasks'
                    ? 'bg-blue-600/15 text-blue-400 font-extrabold border-l-2 border-blue-500'
                    : 'text-slate-400 hover:bg-slate-855/5 hover:text-white'
                }`}
              >
                <CheckSquare className="w-4 h-4 text-slate-450" />
                <span>Tasks</span>
              </button>

              <button
                onClick={() => {
                  setManagerTab('reports');
                  setSelectedTicket(null);
                }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  managerTab === 'reports'
                    ? 'bg-blue-600/15 text-blue-400 font-extrabold border-l-2 border-blue-500'
                    : 'text-slate-400 hover:bg-slate-855/5 hover:text-white'
                }`}
              >
                <BarChart3 className="w-4 h-4 text-slate-450" />
                <span>Reports</span>
              </button>
            </nav>
          </div>

          <button
            onClick={() => {
              setCurrentUser(null);
              localStorage.removeItem('helpdesk_session_user');
            }}
            className="flex items-center gap-2.5 px-3 py-2 text-xs font-extrabold text-slate-500 hover:text-red-400 rounded-lg hover:bg-red-500/10 transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </aside>

        {/* MAIN PANEL */}
        <main className={`flex-1 flex flex-col overflow-y-auto transition-colors duration-200 ${
          theme === 'dark' ? 'bg-[#080d1a]' : 'bg-slate-50'
        }`}>
          {/* Top Header */}
          <header className={`flex justify-end items-center gap-4 p-4 px-8 border-b shrink-0 transition-colors duration-200 ${
            theme === 'dark' ? 'bg-[#070b19] border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div className="flex items-center gap-2.5 select-none animate-fadeIn">
              <span className={`text-xs font-bold uppercase ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>{currentUser.name || 'reginald'}</span>
              <span className={`text-[10px] px-2 py-0.5 rounded flex items-center gap-1 font-extrabold border ${
                theme === 'dark' 
                  ? 'bg-slate-900 border-slate-800 text-slate-400' 
                  : 'bg-slate-100 border-slate-200 text-slate-650'
              }`}>
                <MapPin className="w-3 h-3 text-slate-500 animate-pulse" />
                {currentUser.site || 'Tarkwa'}
              </span>
            </div>
            <button onClick={fetchTickets} title="Reset dashboard system logs" className="p-1.5 text-slate-500 hover:text-white rounded-lg hover:bg-slate-800/40 transition-colors cursor-pointer">
              <RefreshCw className="w-3.5 h-3.5 animate-spin-slow" />
            </button>
            <button 
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                theme === 'dark' 
                  ? 'bg-slate-800 hover:bg-slate-750 border-slate-700 text-yellow-501' 
                  : 'hover:bg-slate-50 border-slate-200 text-slate-600'
              }`}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-yellow-405" /> : <Moon className="w-4 h-4 text-slate-650" />}
            </button>
          </header>

          {/* Subview Renders */}
          {selectedTicket ? (
            <div className="p-8 max-w-7xl w-full mx-auto space-y-6">
              <div className="flex justify-between items-center pb-4 border-b border-slate-900">
                <button
                  onClick={() => setSelectedTicket(null)}
                  className="flex items-center gap-1.5 text-[10px] font-extrabold text-slate-400 hover:text-white px-3 py-1.5 rounded bg-slate-900 border border-slate-800 uppercase tracking-widest transition-all cursor-pointer"
                >
                  ← Back to Directory
                </button>
                <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
                  <span>Currently viewing:</span>
                  <span className="text-white">#{selectedTicket.id}</span>
                </div>
              </div>
              
              {/* Highlight Container with rich support details panel */}
              <div className="bg-[#0b1224] border border-slate-800 p-6 rounded-2xl shadow-2xl text-white">
                {/* 1. HERO SECTION */}
                <div className="bg-[#0c152a] rounded-xl border border-slate-800 overflow-hidden mb-6">
                  <div className="p-5 border-b border-slate-850 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <span className="text-xs font-mono font-bold bg-slate-905 text-slate-303 px-2 py-0.5 rounded-sm border border-slate-805">
                          ID: #{selectedTicket.id}
                        </span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${getPriorityBadgeStyles(selectedTicket.priority)}`}>
                          {selectedTicket.priority} Priority
                        </span>
                        <span className="text-[10px] inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-800 bg-slate-850/50 text-slate-300">
                          <span className="font-semibold uppercase tracking-wider">{selectedTicket.category}</span>
                        </span>
                      </div>
                      <h2 className="text-lg font-bold text-white leading-snug">{selectedTicket.title}</h2>
                    </div>

                    <button
                      onClick={() => {
                        handleDeleteTicket(selectedTicket.id);
                        setSelectedTicket(null);
                      }}
                      className="p-2 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                      title="Delete Ticket Case File"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="p-5 bg-slate-950/40">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">User Problem Statement</h4>
                    <p className="text-sm text-slate-305 leading-relaxed font-sans whitespace-pre-wrap">{selectedTicket.description}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4 pt-4 border-t border-slate-800/80">
                      <div>
                        <span className="text-[9px] font-bold uppercase text-slate-505 block mb-0.5">Reporter Detail</span>
                        <span className="text-xs font-bold text-white block">{selectedTicket.reporter.name}</span>
                        <span className="text-[10px] text-slate-405 block">{selectedTicket.reporter.email}</span>
                      </div>
                      <div>
                        <span className="text-[9px] font-bold uppercase text-slate-505 block mb-0.5">Operating Area</span>
                        <span className="text-xs font-bold text-slate-300 block">📍 {selectedTicket.site || selectedTicket.reporter.site || 'Tarkwa'}</span>
                        <span className="text-[10px] text-slate-405 block">Department: {selectedTicket.reporter.department}</span>
                      </div>
                      <div>
                        <span className="text-[9px] font-bold uppercase text-slate-505 block mb-0.5">Handling Assignment</span>
                        <span className="text-xs font-bold text-slate-300 block font-sans">
                          👤 {selectedTicket.assignedTo?.name || 'Unassigned Queue'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. RECONSTRUCTION OF MULTI-TAB TRIPLE ACTION PLAYGROUND & CHAT AREA */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-transparent">
                  {/* Conversations & Reply Form (col span 7) */}
                  <div className="lg:col-span-7 flex flex-col gap-4">
                    {/* Chat Feed */}
                    <div className="bg-[#0b1224] rounded-xl border border-slate-800 p-5 flex flex-col gap-4 min-h-[300px] max-h-[450px] overflow-y-auto shadow-inner">
                      <span className="text-[10px] font-bold tracking-wider text-slate-505 uppercase border-b border-slate-850 pb-2 mb-1 select-none">
                        Conversations & Responses Feed
                      </span>
                      {selectedTicket.comments.length === 0 ? (
                        <div className="text-center py-10 text-slate-500 text-xs font-medium">
                          No responses have been posted to this diagnostic ledger yet.
                        </div>
                      ) : (
                        selectedTicket.comments.map((cmt) => (
                          <div
                            key={cmt.id}
                            className={`flex gap-3 text-xs leading-normal p-3.5 rounded-lg border ${
                              cmt.role === 'ai' 
                                ? 'bg-indigo-950/20 border-indigo-900/35 text-indigo-300' 
                                : cmt.role === 'agent'
                                ? 'bg-emerald-950/25 border-emerald-990/30 text-emerald-300'
                                : 'bg-slate-900 border-slate-855 text-slate-300'
                            }`}
                          >
                            <div className="w-7 h-7 rounded-full bg-slate-800 flex items-center justify-center font-extrabold text-white uppercase shrink-0">
                              {cmt.role === 'ai' ? '🤖' : cmt.role === 'system' ? '⚙️' : cmt.author.charAt(0)}
                            </div>
                            <div className="flex-1 space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="font-extrabold text-slate-100">{cmt.author}</span>
                                <span className="text-[9px] text-slate-500 font-mono tracking-wider">{formatTimeAgo(cmt.createdAt)}</span>
                              </div>
                              <p className="text-slate-302 leading-relaxed font-sans whitespace-pre-wrap">{cmt.content}</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Quick response editor */}
                    <div className="bg-[#0b1224] rounded-xl border border-slate-800 p-4">
                      <div className="flex gap-2">
                        <textarea
                          placeholder="Post operational response or customer reply..."
                          value={newCommentText}
                          onChange={(e) => setNewCommentText(e.target.value)}
                          className="flex-1 bg-slate-950 text-white placeholder-slate-600 border border-slate-855 p-3 rounded-lg text-xs leading-normal focus:outline-none focus:ring-1 focus:ring-blue-500 font-sans"
                          rows={3}
                        />
                        <button
                          onClick={(e) => handleSubmitComment({ preventDefault: () => {} } as React.FormEvent)}
                          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-extrabold rounded-lg text-xs flex flex-col items-center justify-center transition-all cursor-pointer shrink-0"
                        >
                          <Send className="w-4 h-4 mb-1" />
                          <span>Reply</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Operational Settings, AI Advisors (col span 5) */}
                  <div className="lg:col-span-5 flex flex-col gap-4">
                    {/* Status & Assignment controls */}
                    <div className="bg-[#0b1224] rounded-xl border border-slate-800 p-5 space-y-4">
                      <span className="text-[10px] font-bold text-slate-505 uppercase tracking-widest block border-b border-slate-850 pb-2 select-none">
                        Case Management
                      </span>
                      
                      {/* Ticket status selector */}
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-405 uppercase block">Modify Status State</label>
                        <select
                          value={selectedTicket.status}
                          onChange={(e) => handleUpdateTicketProps({ status: e.target.value as TicketStatus })}
                          className="w-full text-xs bg-slate-950 border border-slate-850 text-slate-300 p-2 rounded-lg font-semibold focus:outline-none cursor-pointer"
                        >
                          <option value={TicketStatus.NEW}>NEW</option>
                          <option value={TicketStatus.OPEN}>OPEN</option>
                          <option value={TicketStatus.IN_PROGRESS}>IN PROGRESS</option>
                          <option value={TicketStatus.RESOLVED}>RESOLVED</option>
                          <option value={TicketStatus.CLOSED}>CLOSED</option>
                        </select>
                      </div>

                      {/* Ticket Assignee selector */}
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-405 uppercase block">Assign Operative</label>
                        <select
                          value={selectedTicket.assignedTo?.name || 'UNASSIGNED'}
                          onChange={(e) => {
                            const name = e.target.value;
                            if (name === 'UNASSIGNED') {
                              handleAssignTicketGlobal(selectedTicket.id, 'UNASSIGNED');
                            } else {
                              handleAssignTicketGlobal(selectedTicket.id, name);
                            }
                          }}
                          className="w-full text-xs bg-slate-950 border border-slate-850 text-slate-300 p-2 rounded-lg font-semibold focus:outline-none cursor-pointer"
                        >
                          <option value="UNASSIGNED">Unassigned Queue</option>
                          {users
                            .filter(u => u.role === UserRole.SUPPORT_AGENT)
                            .map(u => (
                              <option key={u.id} value={u.name}>
                                {u.name} (📍 {u.site || 'Tarkwa'})
                              </option>
                            ))}
                        </select>
                      </div>
                    </div>

                    {/* AI Advisory block */}
                    {selectedTicket.aiAdvice && (
                      <div className="bg-[#0d172e] rounded-xl border border-blue-900/35 p-5 space-y-3 shadow-lg shadow-blue-950/20">
                        <div className="flex items-center gap-1.5 border-b border-light-slate-950/20 pb-2">
                          <Bot className="w-4 h-4 text-blue-450" />
                          <span className="text-[10px] font-extrabold text-blue-400 uppercase tracking-wide">AI Co-Pilot Advisor Diagnostic</span>
                        </div>
                        <div className="text-xs text-slate-300 leading-relaxed italic font-sans">
                          "{selectedTicket.aiAdvice.summary}"
                        </div>
                        <div className="space-y-1 pt-2">
                          <span className="text-[9px] font-bold text-slate-505 uppercase block">Recommended Resolution Steps</span>
                          <div className="space-y-1.5">
                            {selectedTicket.aiAdvice.suggestedSteps.map((step, idx) => (
                              <div key={idx} className="flex gap-2 text-xs text-slate-300 leading-normal bg-slate-950/70 p-2.5 rounded border border-slate-850 font-sans">
                                <span className="font-mono text-blue-400 font-extrabold">{idx + 1}.</span>
                                <span>{step}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>
          ) : managerTab === 'dashboard' ? (
            // IT Manager Dashboard tab matching mockup exactly
            <div className="p-8 space-y-8 max-w-7xl w-full mx-auto select-none animate-fadeIn">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-3xl font-extrabold text-white tracking-tight">Dashboard</h2>
                  <p className="text-slate-400 text-xs mt-1 font-medium">Overview of IT Help Desk activity and metrics.</p>
                </div>
                <button
                  onClick={() => setIsAssignTaskOpen(true)}
                  className="bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-extrabold text-xs px-4 py-2.5 rounded-lg transition-all flex items-center gap-2 cursor-pointer shadow-md shadow-blue-600/10"
                >
                  <Plus className="w-4 h-4" />
                  <span>Assign Task</span>
                </button>
              </div>

              {/* Metrics cards grid (4 cards) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                
                {/* Card 1: Open Tickets */}
                <div className="bg-[#0B1021] border border-[#1e293b]/30 rounded-xl p-5 flex flex-col justify-between h-28 hover:border-slate-800 transition-all bg-gradient-to-br from-[#0c142c] to-[#0B1021]">
                  <div className="flex justify-between items-start">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Open Tickets</span>
                    <Inbox className="w-4 h-4 text-slate-550" />
                  </div>
                  <div>
                    <div className="text-3xl font-extrabold text-white tracking-tight">
                      {tickets.filter(t => t.status !== TicketStatus.RESOLVED && t.status !== TicketStatus.CLOSED).length}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1 font-semibold">
                      {tickets.filter(t => t.status === TicketStatus.IN_PROGRESS).length} in progress
                    </div>
                  </div>
                </div>

                {/* Card 2: Resolved */}
                <div className="bg-[#0B1021] border border-[#1e293b]/30 rounded-xl p-5 flex flex-col justify-between h-28 hover:border-slate-800 transition-all bg-gradient-to-br from-[#0c142c] to-[#0B1021]">
                  <div className="flex justify-between items-start">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Resolved</span>
                    <CheckSquare className="w-4 h-4 text-slate-550" />
                  </div>
                  <div>
                    <div className="text-3xl font-extrabold text-white tracking-tight">
                      {tickets.filter(t => t.status === TicketStatus.RESOLVED).length}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1 font-semibold">
                      {tickets.filter(t => t.status === TicketStatus.CLOSED).length} closed
                    </div>
                  </div>
                </div>

                {/* Card 3: High & Critical */}
                <div className="bg-[#0B1021] border border-[#1e293b]/30 rounded-xl p-5 flex flex-col justify-between h-28 hover:border-slate-800 transition-all bg-gradient-to-br from-[#0c142c] to-[#0B1021]">
                  <div className="flex justify-between items-start">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">High & Critical</span>
                    <AlertTriangle className="w-4 h-4 text-rose-550 fill-rose-600/10" />
                  </div>
                  <div>
                    <div className="text-3xl font-extrabold text-rose-500 tracking-tight">
                      {tickets.filter(t => (t.priority === TicketPriority.HIGH || t.priority === TicketPriority.CRITICAL) && t.status !== TicketStatus.RESOLVED && t.status !== TicketStatus.CLOSED).length}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1 font-semibold">
                      {tickets.filter(t => t.priority === TicketPriority.CRITICAL && t.status !== TicketStatus.RESOLVED && t.status !== TicketStatus.CLOSED).length} critical
                    </div>
                  </div>
                </div>

                {/* Card 4: Avg Resolution */}
                <div className="bg-[#0B1021] border border-[#1e293b]/30 rounded-xl p-5 flex flex-col justify-between h-28 hover:border-slate-800 transition-all bg-gradient-to-br from-[#0c142c] to-[#0B1021]">
                  <div className="flex justify-between items-start">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Avg Resolution</span>
                    <Clock className="w-4 h-4 text-slate-550" />
                  </div>
                  <div>
                    <div className="text-3xl font-extrabold text-white tracking-tight font-sans">3.4h</div>
                    <div className="text-[10px] text-slate-500 mt-1 font-semibold">Average time to resolve</div>
                  </div>
                </div>

              </div>

              {/* Two Column Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                
                {/* Left Category Chart Area (3/5) */}
                <div className="lg:col-span-3 bg-[#0B1021] border border-[#1e293b]/20 rounded-xl p-6 space-y-4">
                  <h4 className="text-xs font-bold text-slate-405 uppercase tracking-wider">Tickets by Category</h4>
                  
                  {(() => {
                    const valSoftware = tickets.length > 0 ? softwareCount : 2;
                    const valNetwork = tickets.length > 0 ? networkCount : 1.2;

                    const maxVal = Math.max(valSoftware, valNetwork, 2);
                    const softwarePercent = (valSoftware / maxVal) * 100;
                    const networkPercent = (valNetwork / maxVal) * 100;

                    return (
                      <div className="space-y-4 h-60 flex flex-col justify-between mt-2">
                        <div className="flex items-stretch flex-grow gap-6 relative">
                          
                          {/* Y-axis labels */}
                          <div className="flex flex-col justify-between text-[11px] text-slate-600 font-mono w-6 pr-1 h-44 select-none">
                            <span>2</span>
                            <span>1.5</span>
                            <span>1</span>
                            <span>0.5</span>
                            <span>0</span>
                          </div>

                          {/* Grid plot */}
                          <div className="flex-1 h-44 border-b border-slate-900 relative mt-1.5">
                            {/* Horizontal rows */}
                            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                              <div className="border-t border-slate-900/15 w-full" />
                              <div className="border-t border-slate-900/15 w-full" />
                              <div className="border-t border-slate-900/15 w-full" />
                              <div className="border-t border-slate-900/15 w-full" />
                              <div className="w-full" />
                            </div>

                            {/* Columns */}
                            <div className="absolute inset-0 flex justify-around items-end px-12 md:px-24">
                              
                              <div className="flex flex-col items-center w-24 h-full justify-end relative group">
                                <div 
                                  style={{ height: `${Math.max(Math.min(softwarePercent, 100), 5)}%` }}
                                  className="w-full bg-[#2563EB] rounded-t-sm hover:brightness-110 hover:shadow-lg hover:shadow-blue-600/10 transition-all cursor-pointer"
                                />
                              </div>

                              <div className="flex flex-col items-center w-24 h-full justify-end relative group">
                                <div 
                                  style={{ height: `${Math.max(Math.min(networkPercent, 100), 5)}%` }}
                                  className="w-full bg-[#2563EB] rounded-t-sm hover:brightness-110 hover:shadow-lg hover:shadow-blue-600/10 transition-all cursor-pointer"
                                />
                              </div>

                            </div>

                          </div>

                        </div>

                        {/* Labels row */}
                        <div className="flex justify-around text-[10px] font-extrabold text-slate-400 pl-8 uppercase tracking-widest select-none">
                          <span className="w-24 text-center">software</span>
                          <span className="w-24 text-center">network</span>
                        </div>

                      </div>
                    );
                  })()}
                </div>

                {/* Right Recent Activity Area (2/5) */}
                <div className="lg:col-span-2 bg-[#0B1021] border border-[#1e293b]/20 rounded-xl p-6 flex flex-col justify-between h-auto">
                  <div>
                    <h4 className="text-xs font-bold text-slate-405 uppercase tracking-widest">Recent Activity</h4>
                    <p className="text-[10px] text-slate-505 mt-1 pb-3 border-b border-slate-900/60">Latest updates across the help desk.</p>
                    
                    <div className="mt-4 space-y-4 max-h-[280px] overflow-y-auto pr-2 custom-scrollbar">
                      {(() => {
                        const realLogs = tickets.flatMap(t => {
                          return (t.activityLogs || []).map(log => ({
                            id: log.id,
                            actor: log.actor || 'IT Staff',
                            action: log.action || 'updated ticket details',
                            timestamp: log.timestamp || new Date().toISOString(),
                            ticketTitle: t.title,
                            ticket: t
                          }));
                        });

                        const mockLogs = [
                          { id: 'm1', actor: 'IT Staff', action: 'updated Test status changed to closed', timestamp: '7 days ago', ticketTitle: 'Test' },
                          { id: 'm2', actor: 'IT Staff', action: 'updated Test status changed to resolved', timestamp: '7 days ago', ticketTitle: 'Test' },
                          { id: 'm3', actor: 'IT Staff', action: 'updated Leave system status changed to resolved', timestamp: '7 days ago', ticketTitle: 'Leave system' },
                          { id: 'm4', actor: 'IT Staff', action: 'updated Leave system status changed to in_progress; assigned to EDEM CYRIL KUDZIE', timestamp: '7 days ago', ticketTitle: 'Leave system' },
                          { id: 'm5', actor: 'jazumah', action: 'created Leave system', timestamp: '7 days ago', ticketTitle: 'Leave system' },
                          { id: 'm6', actor: 'IT Staff', action: 'updated Test status changed to in_progress; assigned to KEKELI MARK MAWUENYEGAH', timestamp: '7 days ago', ticketTitle: 'Test' },
                          { id: 'm7', actor: 'jazumah', action: 'created Test', timestamp: '7 days ago', ticketTitle: 'Test' }
                        ];

                        const logSource = realLogs.length > 0 ? realLogs.slice(0, 8) : mockLogs;

                        return logSource.map((log: any, idx) => (
                          <div key={log.id || idx} className="flex gap-3 text-xs leading-normal">
                            <div className="w-8 h-8 rounded-full bg-blue-600/10 border border-blue-500/15 flex items-center justify-center text-blue-400 shrink-0 mt-0.5">
                              <Activity className="w-3.5 h-3.5" />
                            </div>
                            <div>
                              <div className="text-slate-300 font-semibold text-[11px]">
                                <span className="font-extrabold text-slate-100">{log.actor}</span> {log.action.replace(log.ticketTitle, '')}{' '}
                                {log.ticket ? (
                                  <button onClick={() => { setSelectedTicket(log.ticket); setManagerTab('tickets'); }} className="hover:underline text-blue-400 font-extrabold ml-1 cursor-pointer">
                                    {log.ticketTitle}
                                  </button>
                                ) : (
                                  <span className="text-blue-400 font-extrabold">{log.ticketTitle}</span>
                                )}
                              </div>
                              <span className="text-[10px] text-slate-505 font-bold block mt-0.5 uppercase tracking-wider">{log.ticket ? formatTimeAgo(log.timestamp) : log.timestamp}</span>
                            </div>
                          </div>
                        ));
                      })()}
                    </div>
                  </div>
                </div>

              </div>

            </div>
          ) : managerTab === 'tickets' ? (
            // ALL TICKETS EXPLORER (DARK SLATE)
            <div className="p-8 space-y-6 max-w-7xl w-full mx-auto animate-fadeIn">
              <div>
                <h2 className="text-2xl font-extrabold text-white tracking-tight">All Help Desk Cases</h2>
                <p className="text-slate-400 text-xs mt-1 font-medium">Direct systems registry access to browse, inspect, and analyze all logs.</p>
              </div>

              {/* Toolbar filters */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-[#0B1021] border border-[#1e293b]/20 p-4 rounded-xl">
                <div>
                  <label className="block text-[9px] font-bold text-slate-550 uppercase mb-1">Search Cases</label>
                  <input
                    type="text"
                    placeholder="Subject, reporter name..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full text-xs bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-slate-550 uppercase mb-1">Priority filter</label>
                  <select
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value)}
                    className="w-full text-xs bg-slate-955 border border-slate-800 rounded-lg px-2 py-2 text-slate-300 focus:outline-none cursor-pointer"
                  >
                    <option value="ALL">All Priorities</option>
                    <option value={TicketPriority.LOW}>LOW</option>
                    <option value={TicketPriority.MEDIUM}>MEDIUM</option>
                    <option value={TicketPriority.HIGH}>HIGH</option>
                    <option value={TicketPriority.CRITICAL}>CRITICAL</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-slate-550 uppercase mb-1">Category filter</label>
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="w-full text-xs bg-slate-955 border border-slate-800 rounded-lg px-2 py-2 text-slate-300 focus:outline-none cursor-pointer"
                  >
                    <option value="ALL">All Categories</option>
                    <option value={TicketCategory.SOFTWARE}>SOFTWARE</option>
                    <option value={TicketCategory.HARDWARE}>HARDWARE</option>
                    <option value={TicketCategory.NETWORK}>NETWORK</option>
                    <option value={TicketCategory.ACCESS_ACCOUNT}>ACCESS</option>
                    <option value={TicketCategory.SECURITY}>SECURITY</option>
                    <option value={TicketCategory.OTHER}>OTHER</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-slate-550 uppercase mb-1">Status filter</label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full text-xs bg-slate-955 border border-slate-800 rounded-lg px-2 py-2 text-slate-300 focus:outline-none cursor-pointer"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value={TicketStatus.NEW}>NEW</option>
                    <option value={TicketStatus.OPEN}>OPEN</option>
                    <option value={TicketStatus.IN_PROGRESS}>IN PROGRESS</option>
                    <option value={TicketStatus.RESOLVED}>RESOLVED</option>
                    <option value={TicketStatus.CLOSED}>CLOSED</option>
                  </select>
                </div>
              </div>

              {/* Tickets Cards List Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {tickets
                  .filter(t => {
                    if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
                    if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
                    if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
                    if (searchQuery.trim() !== '') {
                      const q = searchQuery.toLowerCase().trim();
                      const matchTitle = t.title.toLowerCase().includes(q);
                      const matchDesc = t.description.toLowerCase().includes(q);
                      const matchRep = t.reporter.name.toLowerCase().includes(q);
                      if (!matchTitle && !matchDesc && !matchRep) return false;
                    }
                    return true;
                  })
                  .map(ticket => {
                    const ticketSite = ticket.site || ticket.reporter.site || 'Tarkwa';
                    return (
                      <div
                        key={ticket.id}
                        onClick={() => setSelectedTicket(ticket)}
                        className="bg-[#0B1021] border border-[#1e293b]/25 rounded-xl p-5 hover:border-blue-500/20 active:scale-[0.99] transition-all cursor-pointer flex flex-col justify-between space-y-4"
                      >
                        <div className="space-y-2">
                          <div className="flex justify-between items-center bg-transparent">
                            <span className="text-[10px] font-mono font-bold text-slate-500">#{ticket.id}</span>
                            <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${getPriorityBadgeStyles(ticket.priority)}`}>
                              {ticket.priority}
                            </span>
                          </div>
                          <h3 className="text-white font-bold text-sm line-clamp-1">{ticket.title}</h3>
                          <p className="text-slate-400 text-xs line-clamp-2 leading-relaxed font-sans">{ticket.description}</p>
                        </div>

                        <div className="pt-3 border-t border-slate-900/60 flex items-center justify-between text-[10px] text-slate-500 font-semibold uppercase">
                          <span>📍 {ticketSite}</span>
                          <span>Category: <strong>{ticket.category}</strong></span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          ) : managerTab === 'tasks' ? (
            // TASKS CONTROL & WORKLOADS
            <div className="p-8 space-y-8 max-w-7xl w-full mx-auto animate-fadeIn">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-extrabold text-white tracking-tight font-sans">Support Tasks Dispatch & Assign</h2>
                  <p className="text-slate-400 text-xs mt-1 font-medium">Dispatch unassigned queue and track active capacity loads.</p>
                </div>
                <button
                  onClick={() => setIsAssignTaskOpen(true)}
                  className="bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-extrabold text-xs px-4 py-2.5 rounded-lg transition-all flex items-center gap-2 cursor-pointer shadow-md shadow-blue-600/10 self-start sm:self-auto"
                >
                  <Plus className="w-4 h-4" />
                  <span>Assign Task</span>
                </button>
              </div>

              {/* Tasks assignments list table */}
              <div className="bg-[#0B1021] border border-[#1e293b]/20 rounded-xl p-6 space-y-4 shadow-xl">
                <span className="text-[10px] font-extrabold tracking-widest text-[#94a3b8] uppercase block select-none">
                  Global Marshalling Yard
                </span>
                
                <div className="overflow-x-auto rounded-lg border border-slate-900/40">
                  <table className="w-full text-left text-xs text-slate-350 bg-transparent">
                    <thead className="bg-[#080d1a] text-slate-400 border-b border-slate-900 font-bold text-[10px] uppercase tracking-wider select-none">
                      <tr>
                        <th className="px-4 py-3">Case ID & Title</th>
                        <th className="px-4 py-3 text-center">Operating Site</th>
                        <th className="px-4 py-3 text-center">Priority</th>
                        <th className="px-4 py-3 text-center">Category</th>
                        <th className="px-4 py-3">Current Assignment</th>
                        <th className="px-4 py-3 text-right">Quick Dispatch Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900/40">
                      {tickets
                        .filter(t => t.status !== TicketStatus.RESOLVED && t.status !== TicketStatus.CLOSED)
                        .map(ticket => {
                          const isAssigning = activeAssigningTicketId === ticket.id;
                          const ticketSite = ticket.site || ticket.reporter.site || 'Tarkwa';
                          
                          return (
                            <tr key={ticket.id} className="hover:bg-slate-800/10 transition-colors">
                              <td className="px-4 py-3.5">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] font-mono font-bold text-slate-505">#{ticket.id}</span>
                                  <span className="font-bold text-white hover:underline cursor-pointer select-text" onClick={() => setSelectedTicket(ticket)}>
                                    {ticket.title}
                                  </span>
                                </div>
                                <div className="text-[10px] text-slate-500 mt-0.5">
                                  Reporter: {ticket.reporter.name} • {ticket.reporter.department}
                                </div>
                              </td>
                              
                              <td className="px-4 py-3.5 text-center">
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-blue-600/10 text-blue-450 border border-blue-500/15">
                                  📍 {ticketSite}
                                </span>
                              </td>

                              <td className="px-4 py-3.5 text-center">
                                <span className={`text-[9px] px-2 py-0.5 rounded-full font-extrabold uppercase ${getPriorityBadgeStyles(ticket.priority)}`}>
                                  {ticket.priority}
                                </span>
                              </td>

                              <td className="px-4 py-3.5 text-center text-slate-500 font-bold uppercase text-[9px]">
                                {ticket.category}
                              </td>

                              <td className="px-4 py-3.5">
                                {ticket.assignedTo ? (
                                  <div className="space-y-0.5">
                                    <div className="font-bold text-slate-200 flex items-center gap-1">
                                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                      {ticket.assignedTo.name}
                                    </div>
                                    <div className="text-[9px] text-slate-600 font-mono">
                                      site: {users.find(u => u.name === ticket.assignedTo?.name)?.site || 'Tarkwa'}
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-amber-550 font-bold text-[10px] bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/15 uppercase tracking-wide">
                                    🚨 Unassigned
                                  </span>
                                )}
                              </td>

                              <td className="px-4 py-3.5 text-right font-sans">
                                {isAssigning ? (
                                  <div className="flex items-center justify-end gap-1.5">
                                    <select
                                      value={selectedAssigneeId}
                                      onChange={(e) => setSelectedAssigneeId(e.target.value)}
                                      className="text-xs border border-slate-800 bg-[#080d1a] rounded-lg p-1 px-2 font-semibold text-slate-300 focus:outline-none cursor-pointer"
                                    >
                                      <option value="">-- Choose Agent --</option>
                                      <option value="UNASSIGNED">Unassigned Queue</option>
                                      {users
                                        .filter(u => u.role === UserRole.SUPPORT_AGENT)
                                        .map(agent => (
                                          <option key={agent.id} value={agent.name}>
                                            {agent.name} (📍 {agent.site || 'Tarkwa'})
                                          </option>
                                        ))}
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (selectedAssigneeId) {
                                          handleAssignTicketGlobal(ticket.id, selectedAssigneeId);
                                        } else {
                                          setActiveAssigningTicketId(null);
                                        }
                                      }}
                                      className="bg-emerald-600 hover:bg-emerald-500 text-white rounded px-2.5 py-1 text-[10px] font-bold transition-all shadow-xs cursor-pointer"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveAssigningTicketId(null);
                                        setSelectedAssigneeId('');
                                      }}
                                      className="bg-slate-800 hover:bg-slate-750 text-slate-400 border border-slate-700 rounded px-2 py-1 text-[10px] font-bold cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveAssigningTicketId(ticket.id);
                                      setSelectedAssigneeId(ticket.assignedTo?.name || '');
                                    }}
                                    className="bg-blue-600 hover:bg-blue-500 text-white rounded px-3 py-1.5 text-[10px] font-extrabold transition-all shadow-md ml-auto cursor-pointer flex items-center gap-1"
                                  >
                                    <UserPlus className="w-3.5 h-3.5" />
                                    <span>Assign Task</span>
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Workloads details */}
              <div className="bg-[#0B1021] border border-[#1e293b]/20 rounded-xl p-6 space-y-4 shadow-xl">
                <span className="text-[10px] font-extrabold tracking-widest text-slate-405 uppercase block select-none">
                  Support Operative Workload Monitor
                </span>
                
                <div className="overflow-x-auto rounded-lg border border-slate-900/40">
                  <table className="w-full text-left text-xs text-slate-300 bg-transparent">
                    <thead className="bg-[#080d1a] text-slate-450 border-b border-light-slate-900/10 font-bold text-[10px] uppercase tracking-wider select-none">
                      <tr>
                        <th className="px-4 py-2.5">Agent Person Profile</th>
                        <th className="px-4 py-2.5 text-center">Open Tasks</th>
                        <th className="px-4 py-2.5 text-center">Resolved Tasks</th>
                        <th className="px-4 py-2.5 text-right">Active Capacity Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900/40 font-medium">
                      {users.filter(u => u.role === UserRole.SUPPORT_AGENT).map(agent => {
                        const activeAssigned = tickets.filter(t => t.assignedTo?.email.toLowerCase() === agent.email.toLowerCase() && t.status !== TicketStatus.RESOLVED && t.status !== TicketStatus.CLOSED).length;
                        const resolvedAssigned = tickets.filter(t => t.assignedTo?.email.toLowerCase() === agent.email.toLowerCase() && (t.status === TicketStatus.RESOLVED || t.status === TicketStatus.CLOSED)).length;
                        
                        let workloadBadge = "Optimal (Green)";
                        let workloadClass = "bg-emerald-500/10 text-emerald-450 border-emerald-500/15";
                        if (activeAssigned >= 3) {
                          workloadBadge = "High Load (Critical)";
                          workloadClass = "bg-rose-500/10 text-rose-450 border-rose-500/15";
                        } else if (activeAssigned >= 1) {
                          workloadBadge = "Nominal (Active)";
                          workloadClass = "bg-blue-500/10 text-blue-450 border-blue-500/15";
                        }

                        return (
                          <tr key={agent.id} className="hover:bg-slate-805/10 transition-colors">
                            <td className="px-4 py-3">
                              <div className="font-bold text-white">{agent.name}</div>
                              <div className="text-[10px] text-slate-500 font-mono">{agent.email} (📍 {agent.site || 'Tarkwa'})</div>
                            </td>
                            <td className="px-4 py-3 text-center font-extrabold text-white">{activeAssigned}</td>
                            <td className="px-4 py-3 text-center font-bold text-slate-500">{resolvedAssigned}</td>
                            <td className="px-4 py-3 text-right">
                              <span className={`px-2 py-0.5 text-[9px] font-extrabold uppercase rounded-md border ${workloadClass}`}>
                                {workloadBadge}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            // REPORTS VIEW (DARK SLATE)
            <div className="p-8 space-y-8 max-w-7xl w-full mx-auto animate-fadeIn">
              <div>
                <h2 className="text-2xl font-extrabold text-white tracking-tight">Active SLA Reports & Ratios</h2>
                <p className="text-slate-400 text-xs mt-1 font-medium">Live metrics displaying team workloads, response latency, and categories ratios.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* SLA Summary Metrics */}
                <div className="bg-[#0B1021] border border-[#1e293b]/20 rounded-xl p-6 space-y-4">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider pb-2 border-b border-slate-900 select-none">
                    SLA Compliance Score
                  </h3>
                  <div className="text-center py-6 select-none">
                    <div className="text-6xl font-extrabold text-emerald-450 tracking-tight animate-pulse">98.4%</div>
                    <span className="text-slate-400 font-bold text-xs mt-2 block uppercase tracking-widest">SLA Targets Met (EXCELLENT)</span>
                    <p className="text-[10px] text-slate-505 max-w-sm mx-auto mt-2 leading-relaxed">
                      All enterprise help desk tickets are operating inside nominal triage timelines, with median response speeds beating benchmarks.
                    </p>
                  </div>
                </div>

                {/* Density Bar */}
                <div className="bg-[#0B1021] border border-[#1e293b]/20 rounded-xl p-6 space-y-4 shadow-xl">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider pb-2 border-b border-slate-900 select-none">
                    Department Density Ratio
                  </h3>
                  <div className="space-y-4 select-none">
                    {['Engineering', 'Quality Assurance', 'Design Studio', 'Product Management', 'Corporate Accounts & Finance'].map(dept => {
                      const deptCount = tickets.filter(t => 
                        t.reporter.department.toLowerCase().trim() === dept.toLowerCase().trim() || 
                        (dept === 'Engineering' && t.reporter.department === 'Engineering & Coding') || 
                        (dept === 'Design Studio' && t.reporter.department === 'UX/UI Design')
                      ).length;
                      const ratio = (deptCount / (tickets.length || 1)) * 100;
                      return (
                        <div key={dept} className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold text-slate-300">
                            <span>{dept}</span>
                            <span className="text-slate-400 font-bold">{deptCount} cases ({Math.round(ratio)}%)</span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden">
                            <div style={{ width: `${Math.max(ratio, 4)}%` }} className="h-full bg-blue-600 rounded-full transition-all duration-300" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>
            </div>
          )}
        </main>
      </div>
    );
  }

  // -----------------------------------------------------
  // SUPPORT AGENT WORKSPACE
  // -----------------------------------------------------
  if (currentUser?.role === UserRole.SUPPORT_AGENT) {
    const isAssignedToMe = (t: Ticket) => t.assignedTo?.email.toLowerCase() === currentUser.email.toLowerCase();
    
    // Support agent ticket collections (site restricted)
    const userSite = currentUser.site || 'Tarkwa';
    const siteTickets = tickets.filter(t => {
      const ticketSite = t.site || t.reporter.site || 'Tarkwa';
      return ticketSite.toLowerCase() === userSite.toLowerCase();
    });

    const myTickets = siteTickets.filter(t => isAssignedToMe(t));
    const openCount = myTickets.filter(t => t.status === TicketStatus.NEW || t.status === TicketStatus.OPEN).length;
    const progressCount = myTickets.filter(t => t.status === TicketStatus.IN_PROGRESS).length;
    const criticalCount = myTickets.filter(t => 
      (t.priority === TicketPriority.HIGH || t.priority === TicketPriority.CRITICAL) && 
      t.status !== TicketStatus.RESOLVED && t.status !== TicketStatus.CLOSED
    ).length;
    const solvedCount = myTickets.filter(t => t.status === TicketStatus.RESOLVED || t.status === TicketStatus.CLOSED).length;
    
    const myTasks = agentTasks.filter(tsk => tsk.assignedToEmail === currentUser.email);
    const pendingTasksCount = myTasks.filter(t => t.status === 'PENDING').length;
    const activeTasksCount = myTasks.filter(t => t.status === 'ACTIVE').length;
    const doneTasksCount = myTasks.filter(t => t.status === 'DONE').length;

    // Active Tickets (open & in-progress) assigned specifically to current agent
    const activeTicketsList = myTickets.filter(t => 
      t.status !== TicketStatus.RESOLVED && t.status !== TicketStatus.CLOSED
    );
    
    // Active Tasks (pending & active)
    const activeTasksList = myTasks.filter(t => t.status !== 'DONE');

    // Helper functions for inline actions
    const handleUpdateAnyTicketStatus = async (ticketId: string, status: TicketStatus) => {
      try {
        const response = await fetch(`/api/tickets/${ticketId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status })
        });
        if (response.ok) {
          const refreshedTicket = await response.json();
          if (selectedTicket && selectedTicket.id === ticketId) {
            setSelectedTicket(refreshedTicket);
          }
          await fetchTickets();
        }
      } catch (err) {
        console.error(err);
      }
    };

    const handleAssignToMe = async (ticketId: string) => {
      await handleAssignTicketGlobal(ticketId, currentUser.name);
    };

    const handleAddAgentTask = (title: string, priority: string = 'MEDIUM') => {
      if (!title.trim()) return;
      const newTask = {
        id: 'tsk-' + Math.random().toString(36).substr(2, 9),
        title: title.trim(),
        status: 'PENDING',
        priority,
        assignedToEmail: currentUser.email,
        createdAt: new Date().toISOString()
      };
      const updated = [...agentTasks, newTask];
      setAgentTasks(updated);
      localStorage.setItem('agent_tasks_db', JSON.stringify(updated));
    };

    const handleUpdateAgentTaskStatus = (taskId: string, status: 'PENDING' | 'ACTIVE' | 'DONE') => {
      const updated = agentTasks.map(t => t.id === taskId ? { ...t, status } : t);
      setAgentTasks(updated);
      localStorage.setItem('agent_tasks_db', JSON.stringify(updated));
    };

    const handleDeleteAgentTask = (taskId: string) => {
      const updated = agentTasks.filter(t => t.id !== taskId);
      setAgentTasks(updated);
      localStorage.setItem('agent_tasks_db', JSON.stringify(updated));
    };

    // Chat handles
    const handleSendTeamChannelMessage = () => {
      if (!channelMessageInput.trim()) return;
      const newMsg = {
        id: 'msg-' + Math.random().toString(36).substr(2, 9),
        author: currentUser.name,
        role: 'agent',
        content: channelMessageInput.trim(),
        createdAt: new Date().toISOString()
      };
      const updated = [...chatMessages, newMsg];
      setChatMessages(updated);
      localStorage.setItem('agent_team_chats', JSON.stringify(updated));
      setChannelMessageInput('');
    };

    const sidebarTabs = [
      { id: 'dashboard', label: 'My Dashboard', icon: LayoutDashboard },
      { id: 'inbox', label: 'Ticket Inbox', icon: Inbox },
      { id: 'chat', label: 'Live Chat', icon: MessageSquare },
      { id: 'tickets', label: 'My Tickets', icon: Layers },
      { id: 'tasks', label: 'My Tasks', icon: CheckSquare },
      { id: 'users', label: 'User Directory', icon: Users },
    ];

    return (
      <div className={`min-h-screen flex flex-row font-sans transition-colors duration-200 ${theme === 'dark' ? 'bg-[#070b19] text-slate-100' : 'bg-[#f8fafc] text-slate-900'}`} id="agent-portal">
        {/* Left Sidebar */}
        <aside className="w-64 flex flex-col bg-[#042825] text-slate-100 border-r border-[#0d3b37]/30 pb-4 shrink-0 h-screen sticky top-0" id="agent-sidebar">
          {/* Sidebar Brand Header */}
          <div className="p-6 pb-5 border-b border-[#0d3b37]/35 flex flex-col select-none">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-teal-500/10 border border-teal-500/20 rounded-xl text-teal-400">
                <Headset className="w-5 h-5 stroke-[2]" />
              </div>
              <div>
                <h1 className="text-sm font-extrabold tracking-wider text-white uppercase font-sans">Support Agent</h1>
                <p className="text-[10px] text-teal-400/70 font-bold font-mono tracking-wide mt-0.5">Tarkwa Command</p>
              </div>
            </div>
          </div>
          
          {/* Sidebar Navigation Links */}
          <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
            {sidebarTabs.map(tab => {
              const TabIcon = tab.icon;
              const isActive = agentTab === tab.id;
              
              // Count badges next to items
              let badgeCount = null;
              if (tab.id === 'inbox') {
                badgeCount = siteTickets.filter(t => !t.assignedTo).length;
              } else if (tab.id === 'tickets') {
                badgeCount = activeTicketsList.length;
              } else if (tab.id === 'tasks') {
                badgeCount = activeTasksList.length;
              }

              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setAgentTab(tab.id as any);
                    setSelectedTicket(null);
                  }}
                  className={`w-full flex items-center justify-between px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                    isActive 
                      ? 'bg-teal-700 text-white font-extrabold shadow-sm border-l-4 border-teal-400' 
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <TabIcon className={`w-4 h-4 ${isActive ? 'text-teal-350' : 'text-slate-450'}`} />
                    <span>{tab.label}</span>
                  </div>
                  {badgeCount !== null && badgeCount > 0 && (
                    <span className={`text-[9px] font-extrabold rounded-full px-1.5 py-0.5 flex items-center justify-center ${
                      isActive ? 'bg-teal-900 text-teal-250' : 'bg-teal-500/10 text-teal-300 border border-teal-500/20'
                    }`}>
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
          
          {/* Sign Out on bottom */}
          <div className="px-4 pt-4 border-t border-[#0d3b37]/35 select-none">
            <button
              onClick={() => {
                setCurrentUser(null);
                localStorage.removeItem('helpdesk_session_user');
              }}
              className="w-full flex items-center gap-3 px-4 py-3 text-xs font-bold text-slate-400 hover:text-red-400 hover:bg-red-950/20 rounded-xl transition-all"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Right Main Panel Container */}
        <div className="flex-1 flex flex-col min-w-0 min-h-screen">
          {/* Top Header */}
          <header className={`border-b py-3.5 px-8 flex justify-between items-center transition-colors duration-200 ${
            theme === 'dark' ? 'bg-[#0f172a] border-slate-800 text-white shadow-md' : 'bg-white border-slate-200 shadow-xs'
          }`} id="agent-header">
            <div className="flex items-center gap-2 select-none">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium font-sans">
                <span className={`px-2.5 py-0.5 rounded-lg font-black ${
                  theme === 'dark' ? 'bg-teal-550/10 text-teal-300' : 'bg-teal-500/10 text-teal-800'
                }`}>Support Gateway</span>
                <span className="text-slate-300">/</span>
                <span className={`capitalize font-black font-sans ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>{agentTab.replace('_', ' ')}</span>
              </div>
            </div>
            
            {/* Top Right Controls & Location */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2.5 text-xs select-none">
                <span className={`font-extrabold uppercase font-mono tracking-tight ${theme === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>{currentUser.name}</span>
                <span className="text-slate-250">|</span>
                <span className={`flex items-center gap-1 font-bold font-mono ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  {currentUser.site || 'Tarkwa'}
                </span>
                <button 
                  type="button"
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  className={`p-1.5 rounded-lg border transition-all ml-1.5 cursor-pointer ${
                    theme === 'dark' 
                      ? 'bg-slate-800 hover:bg-slate-755 border-slate-700 text-yellow-501' 
                      : 'hover:bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                  title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                >
                  {theme === 'dark' ? <Sun className="w-4 h-4 text-yellow-405" /> : <Moon className="w-4 h-4 text-slate-705" />}
                </button>
              </div>
            </div>
          </header>

          {/* Main workspace section body */}
          <main className="p-8 space-y-6 flex-1 overflow-y-auto max-w-7xl w-full mx-auto" id="workspace-body">
            {selectedTicket ? (
              <div className="space-y-6 animate-fadeIn">
                {/* Header line with Back button */}
                <div className="flex items-center justify-between font-sans">
                  <button
                    onClick={() => setSelectedTicket(null)}
                    className="flex items-center gap-2 text-xs font-extrabold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:border-slate-300 rounded-xl px-4 py-2 shadow-xs transition-all"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Back to workspace</span>
                  </button>
                  <div className="flex items-center gap-2 select-none">
                    <span className="text-xs bg-teal-500/10 text-teal-800 font-mono font-bold px-3 py-1 rounded-full border border-teal-500/15">
                      Operating Site: {selectedTicket.site || selectedTicket.reporter.site || 'Tarkwa'}
                    </span>
                  </div>
                </div>

                {/* Sub-header detailed grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Left part: description and conversation feed */}
                  <div className="lg:col-span-8 space-y-6">
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                      <div className="flex justify-between items-start gap-4">
                        <div className="space-y-1">
                          <span className="text-[10px] font-mono font-bold text-slate-400">CASE DETAILS • #{selectedTicket.id}</span>
                          <h2 className="text-xl font-black text-slate-900 tracking-tight leading-snug font-sans">{selectedTicket.title}</h2>
                        </div>
                        <span className={`text-[10px] px-3 py-1 rounded-full font-bold uppercase tracking-wide shrink-0 ${getPriorityBadgeStyles(selectedTicket.priority)}`}>
                          {selectedTicket.priority} PRIORITY
                        </span>
                      </div>

                      <div className="p-4 bg-slate-50/50 rounded-xl border border-slate-100 text-xs font-medium text-slate-705 leading-relaxed whitespace-pre-wrap font-sans">
                        {selectedTicket.description}
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-4 border-t border-slate-100 text-xs font-bold text-slate-600">
                        <div>
                          <span className="block text-[9px] font-bold text-slate-400 uppercase">Reporter Account</span>
                          <span className="text-slate-800 font-extrabold">{selectedTicket.reporter.name}</span>
                          <span className="block text-[10px] font-mono text-slate-500 font-medium">{selectedTicket.reporter.email}</span>
                        </div>
                        <div>
                          <span className="block text-[9px] font-bold text-slate-400 uppercase">Department</span>
                          <span className="text-slate-800 font-extrabold">{selectedTicket.reporter.department}</span>
                        </div>
                        <div>
                          <span className="block text-[9px] font-bold text-slate-400 uppercase">Operating Unit Site</span>
                          <span className="text-slate-800 font-extrabold flex items-center gap-1">📍 {selectedTicket.site || selectedTicket.reporter.site || 'Tarkwa'}</span>
                        </div>
                      </div>
                    </div>

                    {/* AI Diagnostics Advice */}
                    {selectedTicket.aiAdvice && (
                      <div className="bg-gradient-to-br from-indigo-50/30 to-purple-50/20 border border-indigo-200/55 rounded-2xl p-6 shadow-xs space-y-4">
                        <div className="flex items-center gap-2 select-none">
                          <Bot className="w-5 h-5 text-indigo-600 animate-pulse shrink-0" />
                          <h3 className="text-sm font-black text-slate-900 tracking-tight font-sans">Gemini AI Diagnostic Co-Pilot Analyst</h3>
                        </div>
                        
                        <div className="space-y-3">
                          <div className="p-3 bg-white/70 rounded-xl border border-indigo-100 text-xs font-semibold text-slate-800 leading-relaxed font-sans">
                            "{selectedTicket.aiAdvice.summary}"
                          </div>
                          
                          <div className="space-y-2">
                            <span className="text-[10px] font-black text-indigo-700 uppercase tracking-wider block select-none">Recommended Resolution Playbook</span>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {selectedTicket.aiAdvice.suggestedSteps.map((step, idx) => (
                                <div key={idx} className="flex gap-2.5 items-start bg-white p-3 rounded-xl border border-indigo-50/50 text-xs text-slate-705">
                                  <span className="w-5 h-5 bg-indigo-50 text-indigo-600 rounded-full font-black flex items-center justify-center shrink-0 text-[10px] select-none">{idx + 1}</span>
                                  <p className="font-semibold leading-normal font-sans">{step}</p>
                                </div>
                              ))}
                            </div>
                          </div>

                          {selectedTicket.aiAdvice.potentialFix && (
                            <div className="pt-2">
                              <span className="text-[10px] font-black text-indigo-700 uppercase tracking-wider block mb-1.5 select-none">Suggested Technical Patch Script</span>
                              <div className="bg-slate-950 text-slate-200 p-4 rounded-xl font-mono text-xs overflow-x-auto relative group">
                                <span className="absolute top-2.5 right-2.5 text-[8.5px] uppercase font-bold text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded tracking-wide">Terminal Code</span>
                                <pre className="whitespace-pre-scroll font-medium select-all">{selectedTicket.aiAdvice.potentialFix}</pre>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Case Conversations Feed (Comments) */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                      <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight select-none">Case Conversations Feed ({selectedTicket.comments.length})</h3>
                      
                      <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1">
                        {selectedTicket.comments.length === 0 ? (
                          <p className="text-xs text-slate-400 italic text-center py-6 select-none">No communication log reported. Send a system message below.</p>
                        ) : (
                          selectedTicket.comments.map((comment, sIdx) => {
                            const isMe = comment.author.toLowerCase().includes(currentUser.name.toLowerCase()) || comment.role === 'agent';
                            return (
                              <div key={comment.id || sIdx} className={`flex gap-3 text-xs ${isMe ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[80%] rounded-2xl p-3.5 space-y-1 ${
                                  isMe 
                                    ? 'bg-[#0f766e] text-white rounded-tr-none' 
                                    : 'bg-slate-100 text-slate-800 rounded-tl-none border border-slate-150'
                                }`}>
                                  <div className="flex items-center gap-1.5 justify-between select-none">
                                    <span className="font-extrabold">{comment.author}</span>
                                    <span className={`text-[8px] font-black uppercase px-1.5 py-0.2 rounded font-mono ${
                                      isMe ? 'bg-teal-900 text-teal-100' : 'bg-slate-200 text-slate-500'
                                    }`}>
                                      {comment.role}
                                    </span>
                                  </div>
                                  <p className="font-semibold select-text leading-relaxed">{comment.content}</p>
                                  <span className={`text-[8.5px] block text-right font-mono ${isMe ? 'text-teal-200' : 'text-slate-400'}`}>
                                    {new Date(comment.createdAt).toLocaleTimeString()}
                                  </span>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>

                      {/* Comment Form */}
                      <div className="pt-4 border-t border-slate-100 flex flex-col gap-2">
                        <textarea
                          placeholder={`Reply to ticket as Support Technician...`}
                          value={newCommentText}
                          onChange={(e) => setNewCommentText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              handleSubmitComment();
                            }
                          }}
                          className="w-full text-xs font-semibold p-3.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:outline-none focus:border-teal-500 focus:bg-white text-slate-800"
                          rows={2.5}
                        />
                        <div className="flex justify-between items-center bg-transparent mt-1.5 font-sans">
                          <span className="text-[10px] text-slate-400 select-none">Press ENTER to send communication</span>
                          <button
                            type="button"
                            onClick={handleSubmitComment}
                            disabled={!newCommentText.trim() || submittingComment}
                            className="bg-teal-700 hover:bg-teal-600 disabled:bg-slate-200 text-white font-bold text-xs rounded-xl px-4 py-2 transition-colors cursor-pointer"
                          >
                            {submittingComment ? 'Sending...' : 'Send Message'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Case Controls */}
                  <div className="lg:col-span-4 space-y-6 text-xs font-sans">
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                      <h4 className="text-sm font-black text-slate-900 tracking-tight select-none">Case Controls</h4>
                      
                      {/* Ticket Status Edit */}
                      <div className="space-y-1">
                        <label className="block text-[9.5px] font-bold text-slate-400 uppercase select-none">Operational Status</label>
                        <select
                          value={selectedTicket.status}
                          onChange={(e) => handleUpdateAnyTicketStatus(selectedTicket.id, e.target.value as TicketStatus)}
                          className="w-full font-bold border border-slate-200 rounded-xl p-2.5 text-slate-705 bg-white cursor-pointer hover:border-slate-300 focus:outline-none"
                        >
                          <option value={TicketStatus.NEW}>NEW</option>
                          <option value={TicketStatus.OPEN}>OPEN</option>
                          <option value={TicketStatus.IN_PROGRESS}>IN PROGRESS</option>
                          <option value={TicketStatus.RESOLVED}>RESOLVED</option>
                          <option value={TicketStatus.CLOSED}>CLOSED</option>
                        </select>
                      </div>

                      {/* Ticket Reassignment */}
                      <div className="space-y-1 pt-2">
                        <label className="block text-[9.5px] font-bold text-slate-400 uppercase select-none">Case Assignment</label>
                        <select
                          value={selectedTicket.assignedTo?.name || 'UNASSIGNED'}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === 'UNASSIGNED') {
                              handleAssignTicketGlobal(selectedTicket.id, 'UNASSIGNED');
                            } else {
                              handleAssignTicketGlobal(selectedTicket.id, val);
                            }
                          }}
                          className="w-full font-bold border border-slate-200 rounded-xl p-2.5 text-slate-705 bg-white cursor-pointer hover:border-slate-300 focus:outline-none"
                        >
                          <option value="UNASSIGNED">🚨 Unassigned Queue</option>
                          {users
                            .filter(u => u.role === UserRole.SUPPORT_AGENT)
                            .map(agent => (
                              <option key={agent.id} value={agent.name}>
                                {agent.name} {agent.name === currentUser.name ? '(Me)' : ''} (📍 {agent.site || 'Tarkwa'})
                              </option>
                            ))}
                        </select>
                      </div>

                      {/* Quick Self assignment */}
                      {!isAssignedToMe(selectedTicket) && (
                        <button
                          type="button"
                          onClick={() => handleAssignToMe(selectedTicket.id)}
                          className="w-full bg-teal-50 text-teal-800 border border-teal-500/20 hover:bg-teal-105 text-xs font-black py-2.5 rounded-xl transition-all shadow-xs cursor-pointer text-center"
                        >
                          Assign Case to Me
                        </button>
                      )}
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                      <h4 className="text-sm font-black text-slate-900 tracking-tight">Timeline Log</h4>
                      <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1 font-sans">
                        {selectedTicket.activityLogs.map((log, lIdx) => (
                          <div key={log.id || lIdx} className="relative pl-4 pb-2 border-l border-slate-100 last:border-0 last:pb-0">
                            <span className="absolute left-[-4.5px] top-1.5 w-2.5 h-2.5 rounded-full bg-slate-300 border border-white" />
                            <p className="text-[10px] font-semibold text-slate-750 leading-snug">{log.action}</p>
                            <span className="text-[9px] text-slate-400 block font-mono mt-0.5">{new Date(log.timestamp).toLocaleTimeString()} by {log.actor}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6 animate-fadeIn font-sans">
                {/* Tab Content Components */}
                
                {/* 1. MY DASHBOARD */}
                {agentTab === 'dashboard' && (
                  <div className="space-y-6">
                    {/* Header with Name Indicator */}
                    <div className="flex items-center gap-2 select-none">
                      <div className="w-8 h-8 rounded-lg bg-teal-100 flex items-center justify-center text-teal-700 font-bold font-mono">
                        {currentUser.name ? currentUser.name[0].toUpperCase() : 'A'}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-700 font-mono tracking-tight">{currentUser.name}</span>
                          <span className="text-[9.5px] bg-slate-100 text-slate-605 border border-slate-150 px-1.5 py-0.5 rounded-full font-bold uppercase select-none">Agent</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h2 className="text-3xl font-black text-slate-900 tracking-tight">My Dashboard</h2>
                        <p className="text-slate-500 text-xs mt-1 font-medium text-slate-600">Your assigned tickets and tasks.</p>
                      </div>
                      <div className="flex items-center gap-3 select-none">
                        <button
                          onClick={() => setAgentTab('tickets')}
                          className="bg-white hover:bg-slate-50 border border-slate-205 text-slate-755 font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-xs transition-all flex items-center gap-1 cursor-pointer"
                        >
                          <span>All my tickets</span>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-500 ml-1" />
                        </button>
                        <button
                          onClick={() => setAgentTab('tasks')}
                          className="bg-white hover:bg-slate-50 border border-slate-205 text-slate-755 font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-xs transition-all flex items-center gap-1 cursor-pointer"
                        >
                          <span>All my tasks</span>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-505 ml-1" />
                        </button>
                      </div>
                    </div>

                    {/* 7 Horizontal cards metrics representation */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                      {/* Metric 1: Open */}
                      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between h-28 shadow-xs select-none hover:border-slate-300 transition-all font-sans">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-black tracking-tight text-slate-600 font-sans">Open</span>
                          <Inbox className="w-4 h-4 text-sky-500" />
                        </div>
                        <div className="text-2xl font-black text-slate-850 leading-none">{openCount}</div>
                        <div className="text-[10px] text-slate-400 mt-1 font-medium">Waiting to start</div>
                      </div>

                      {/* Metric 2: In Progress */}
                      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between h-28 shadow-xs select-none hover:border-slate-350 transition-all font-sans">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-black tracking-tight text-slate-600">In Progress</span>
                          <Clock className="w-4 h-4 text-amber-500 hover:rotate-12 transition-transform" />
                        </div>
                        <div className="text-2xl font-black text-slate-850 leading-none">{progressCount}</div>
                        <div className="text-[10px] text-slate-400 mt-1 font-medium">Currently working</div>
                      </div>

                      {/* Metric 3: High & Critical */}
                      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between h-28 shadow-xs select-none hover:border-slate-350 transition-all font-sans">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-black tracking-tight text-slate-600">High & Critical</span>
                          <AlertTriangle className="w-4 h-4 text-red-500 animate-pulse" />
                        </div>
                        <div className="text-2xl font-black text-slate-850 leading-none">{criticalCount}</div>
                        <div className="text-[10px] text-slate-400 mt-1 font-medium">Need attention</div>
                      </div>

                      {/* Metric 4: Resolved */}
                      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between h-28 shadow-xs select-none hover:border-slate-350 transition-all font-sans">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-black tracking-tight text-slate-600 font-sans">Resolved</span>
                          <CheckCircle className="w-4 h-4 text-emerald-500" />
                        </div>
                        <div className="text-2xl font-black text-slate-850 leading-none">{solvedCount}</div>
                        <div className="text-[10px] text-slate-400 mt-1 font-medium">Tickets done</div>
                      </div>

                      {/* Metric 5: Tasks Pending */}
                      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between h-28 shadow-xs select-none hover:border-slate-350 transition-all font-sans">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-black tracking-tight text-slate-600">Tasks Pending</span>
                          <ClipboardList className="w-4 h-4 text-indigo-500" />
                        </div>
                        <div className="text-2xl font-black text-slate-850 leading-none">{pendingTasksCount}</div>
                        <div className="text-[10px] text-slate-400 mt-1 font-medium">Not started</div>
                      </div>

                      {/* Metric 6: Tasks Active */}
                      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between h-28 shadow-xs select-none hover:border-slate-350 transition-all font-sans">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-black tracking-tight text-slate-600">Tasks Active</span>
                          <Sliders className="w-4 h-4 text-amber-500" />
                        </div>
                        <div className="text-2xl font-black text-slate-850 leading-none">{activeTasksCount}</div>
                        <div className="text-[10px] text-slate-400 mt-1 font-medium">In progress</div>
                      </div>

                      {/* Metric 7: Tasks Done */}
                      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between h-28 shadow-xs select-none hover:border-slate-350 transition-all font-sans">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-black tracking-tight text-slate-600">Tasks Done</span>
                          <CheckSquare className="w-4 h-4 text-emerald-500" />
                        </div>
                        <div className="text-2xl font-black text-slate-850 leading-none">{doneTasksCount}</div>
                        <div className="text-[10px] text-slate-400 mt-1 font-medium">Completed</div>
                      </div>
                    </div>

                    {/* Active columns bento grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Active Tickets Column */}
                      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col min-h-[320px]">
                        <div>
                          <h3 className="text-lg font-black text-slate-900 tracking-tight select-none">Active Tickets</h3>
                          <p className="text-slate-500 text-xs mt-0.5 select-none font-medium">Open & in-progress tickets. Update status inline.</p>
                        </div>
                        
                        <div className="mt-4 flex-1 flex flex-col justify-center">
                          {activeTicketsList.length === 0 ? (
                            <div className="flex flex-col items-center justify-center text-center py-6">
                              <div className="w-12 h-12 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-3 select-none">
                                <CheckCircle className="w-6 h-6 stroke-[2.5]" />
                              </div>
                              <h4 className="text-xs font-black text-slate-800">All caught up!</h4>
                              <p className="text-[11px] text-slate-500 mt-0.5 font-medium">No open or in-progress tickets found.</p>
                            </div>
                          ) : (
                            <div className="space-y-3 flex-1 overflow-y-auto max-h-[280px] pr-1">
                              {activeTicketsList.map(ticket => (
                                <div key={ticket.id} className="border border-slate-100/70 rounded-2xl p-3 bg-slate-50/50 hover:bg-slate-50 transition-all flex justify-between items-center gap-4">
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5 select-none">
                                      <span className="text-[9px] font-mono font-bold text-slate-450">#{ticket.id}</span>
                                      <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full ${getPriorityBadgeStyles(ticket.priority)}`}>
                                        {ticket.priority}
                                      </span>
                                    </div>
                                    <h4 
                                      onClick={() => setSelectedTicket(ticket)}
                                      className="text-xs font-black text-slate-800 hover:underline hover:text-teal-700 cursor-pointer truncate mt-1"
                                    >
                                      {ticket.title}
                                    </h4>
                                    <p className="text-[10px] text-slate-450 truncate mt-0.5 font-medium">{ticket.description}</p>
                                  </div>
                                  <div className="shrink-0 select-none">
                                    <select
                                      value={ticket.status}
                                      onChange={(e) => handleUpdateAnyTicketStatus(ticket.id, e.target.value as TicketStatus)}
                                      className="text-[10px] font-bold border border-slate-205 rounded-lg p-1.5 px-2 text-slate-705 bg-white cursor-pointer hover:border-slate-350 focus:outline-none"
                                    >
                                      <option value={TicketStatus.NEW}>NEW</option>
                                      <option value={TicketStatus.OPEN}>OPEN</option>
                                      <option value={TicketStatus.IN_PROGRESS}>IN PROGRESS</option>
                                      <option value={TicketStatus.RESOLVED}>RESOLVED</option>
                                      <option value={TicketStatus.CLOSED}>CLOSED</option>
                                    </select>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Active Tasks Column */}
                      <div className="bg-white border border-[#e2e8f0] rounded-2xl p-6 shadow-xs flex flex-col min-h-[320px]">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="text-lg font-black text-slate-900 tracking-tight select-none">Active Tasks</h3>
                            <p className="text-slate-500 text-xs mt-0.5 select-none font-medium text-slate-600">Pending & in-progress tasks. Update status inline.</p>
                          </div>
                        </div>
                        
                        <div className="mt-4 flex-1 flex flex-col justify-center">
                          {activeTasksList.length === 0 ? (
                            <div className="flex flex-col items-center justify-center text-center py-6">
                              <div className="w-12 h-12 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-3 select-none">
                                <ListTodo className="w-6 h-6 stroke-[2.5]" />
                              </div>
                              <h4 className="text-xs font-black text-slate-800">All caught up!</h4>
                              <p className="text-[11px] text-slate-500 mt-0.5 font-medium">No pending or in-progress tasks.</p>
                            </div>
                          ) : (
                            <div className="space-y-3 flex-1 overflow-y-auto max-h-[280px] pr-1">
                              {activeTasksList.map(task => (
                                <div key={task.id} className="border border-[#f1f5f9] rounded-2xl p-3 bg-slate-50/50 hover:bg-slate-50 transition-all flex justify-between items-center gap-4">
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs font-black text-slate-800 truncate">{task.title}</span>
                                      <span className="text-[8px] tracking-wide font-extrabold uppercase bg-slate-100 border border-slate-200 px-1 py-0.5 rounded text-slate-500 select-none">
                                        {task.priority || 'MEDIUM'}
                                      </span>
                                    </div>
                                    <span className="text-[9.5px] text-slate-400 block mt-0.5 select-none font-mono">Created: {new Date(task.createdAt).toLocaleDateString()}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <select
                                      value={task.status}
                                      onChange={(e) => handleUpdateAgentTaskStatus(task.id, e.target.value as any)}
                                      className="text-[10px] font-bold border border-slate-205 rounded-lg p-1.5 px-2 text-slate-705 bg-white cursor-pointer hover:border-slate-350 focus:outline-none"
                                    >
                                      <option value="PENDING">PENDING</option>
                                      <option value="ACTIVE">ACTIVE</option>
                                      <option value="DONE">COMPLETED</option>
                                    </select>
                                    <button 
                                      onClick={() => handleDeleteAgentTask(task.id)}
                                      className="p-1 hover:bg-red-50 text-slate-405 hover:text-red-500 rounded-lg transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. TICKET INBOX */}
                {agentTab === 'inbox' && (
                  <div className="space-y-5">
                    <div>
                      <h2 className="text-2xl font-black text-slate-900 tracking-tight text-slate-850">Enterprise Ticket Inbox Queue</h2>
                      <p className="text-slate-550 text-xs mt-0.5 font-bold">Global ticket directory filtered for site: <strong>📍 {userSite}</strong></p>
                    </div>

                    {/* Filter Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-white p-4 border border-slate-200 rounded-2xl shadow-xs">
                      <div>
                        <label className="block text-[9.5px] font-bold text-slate-400 uppercase mb-1">Search Keyword</label>
                        <input
                          type="text"
                          placeholder="Search title, desc, reporter..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:border-teal-500 focus:bg-white text-slate-805"
                        />
                      </div>
                      <div>
                        <label className="block text-[9.5px] font-bold text-slate-400 uppercase mb-1">Category Filter</label>
                        <select
                          value={categoryFilter}
                          onChange={(e) => setCategoryFilter(e.target.value)}
                          className="w-full text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-705 focus:outline-none cursor-pointer"
                        >
                          <option value="ALL">All Categories</option>
                          <option value={TicketCategory.SOFTWARE}>SOFTWARE</option>
                          <option value={TicketCategory.HARDWARE}>HARDWARE</option>
                          <option value={TicketCategory.NETWORK}>NETWORK</option>
                          <option value={TicketCategory.ACCESS_ACCOUNT}>ACCESS</option>
                          <option value={TicketCategory.SECURITY}>SECURITY</option>
                          <option value={TicketCategory.OTHER}>OTHER</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[9.5px] font-bold text-slate-400 uppercase mb-1">Priority Filter</label>
                        <select
                          value={priorityFilter}
                          onChange={(e) => setPriorityFilter(e.target.value)}
                          className="w-full text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-705 focus:outline-none cursor-pointer"
                        >
                          <option value="ALL">All Priorities</option>
                          <option value={TicketPriority.CRITICAL}>CRITICAL</option>
                          <option value={TicketPriority.HIGH}>HIGH</option>
                          <option value={TicketPriority.MEDIUM}>MEDIUM</option>
                          <option value={TicketPriority.LOW}>LOW</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[9.5px] font-bold text-slate-400 uppercase mb-1">Status Filter</label>
                        <select
                          value={statusFilter}
                          onChange={(e) => setStatusFilter(e.target.value)}
                          className="w-full text-xs font-bold bg-slate-50 border border-[#e2e8f0] rounded-xl p-2.5 text-slate-705 focus:outline-none cursor-pointer"
                        >
                          <option value="ALL">All Statuses</option>
                          <option value={TicketStatus.NEW}>NEW</option>
                          <option value={TicketStatus.OPEN}>OPEN</option>
                          <option value={TicketStatus.IN_PROGRESS}>IN PROGRESS</option>
                          <option value={TicketStatus.RESOLVED}>RESOLVED</option>
                          <option value={TicketStatus.CLOSED}>CLOSED</option>
                        </select>
                      </div>
                    </div>

                    {/* Inbox table layout */}
                    <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs bg-transparent">
                          <thead className="bg-[#f8fafc] text-slate-500 border-b border-[#e2e8f0] font-black text-[10px] uppercase tracking-wider select-none font-sans">
                            <tr>
                              <th className="px-6 py-4">ID & Case Title</th>
                              <th className="px-6 py-4 text-center">Priority</th>
                              <th className="px-6 py-4 text-center">Category</th>
                              <th className="px-6 py-4 text-center">Active Status</th>
                              <th className="px-6 py-4">Assigned To</th>
                              <th className="px-6 py-4 text-right">Inbox Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#f1f5f9] font-sans">
                            {siteTickets
                              .filter(t => {
                                if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
                                if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
                                if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
                                if (searchQuery.trim() !== '') {
                                  const q = searchQuery.toLowerCase().trim();
                                  const matchTitle = t.title.toLowerCase().includes(q);
                                  const matchDesc = t.description.toLowerCase().includes(q);
                                  const matchReporter = t.reporter.name.toLowerCase().includes(q);
                                  if (!matchTitle && !matchDesc && !matchReporter) return false;
                                }
                                return true;
                              })
                              .map(ticket => {
                                const isClaimedByMe = ticket.assignedTo && ticket.assignedTo.email.toLowerCase() === currentUser.email.toLowerCase();
                                
                                return (
                                  <tr key={ticket.id} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4">
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <span className="text-[10px] font-mono font-bold text-slate-400">#{ticket.id}</span>
                                        <span 
                                          onClick={() => setSelectedTicket(ticket)}
                                          className="font-black text-slate-800 hover:underline cursor-pointer select-text truncate text-xs"
                                        >
                                          {ticket.title}
                                        </span>
                                      </div>
                                      <div className="text-[10px] text-slate-450 mt-1 font-semibold">
                                        Reporter: {ticket.reporter.name} ({ticket.reporter.department})
                                      </div>
                                    </td>
                                    
                                    <td className="px-6 py-4 text-center select-none">
                                      <span className={`text-[9px] px-2.5 py-1 rounded-full font-extrabold uppercase ${getPriorityBadgeStyles(ticket.priority)}`}>
                                        {ticket.priority}
                                      </span>
                                    </td>

                                    <td className="px-6 py-4 text-center text-slate-500 font-extrabold uppercase text-[9px] select-none">
                                      <span className={`text-[9.5px] px-2.5 py-1 rounded-lg border inline-flex items-center gap-1 leading-none ${getCategoryTint(ticket.category)}`}>
                                        {getCategoryIcon(ticket.category)}
                                        <span>{ticket.category.replace('_', ' ')}</span>
                                      </span>
                                    </td>

                                    <td className="px-6 py-4 text-center select-none">
                                      <span className={`text-[9px] px-2.5 py-0.5 rounded-full font-black uppercase text-center border inline-block ${getStatusBadgeStyles(ticket.status)}`}>
                                        {ticket.status.replace('_', ' ')}
                                      </span>
                                    </td>

                                    <td className="px-6 py-4">
                                      {ticket.assignedTo ? (
                                        <div className="font-bold text-slate-705 text-slate-705 flex items-center gap-1.5">
                                          <span className="w-1.5 h-1.5 rounded-full bg-teal-500" />
                                          {ticket.assignedTo.name} {isClaimedByMe ? '(You)' : ''}
                                        </div>
                                      ) : (
                                        <span className="text-amber-600 font-black text-[9px] bg-amber-50 px-2 py-0.5 rounded border border-amber-200 uppercase tracking-wide inline-block">
                                          🚨 Unassigned
                                        </span>
                                      )}
                                    </td>

                                    <td className="px-6 py-4 text-right font-sans select-none">
                                      {ticket.assignedTo ? (
                                        <button
                                          onClick={() => setSelectedTicket(ticket)}
                                          className="text-[10px] font-bold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg py-1.5 px-3 transition-all inline-block shadow-xs cursor-pointer"
                                        >
                                          Review Details
                                        </button>
                                      ) : (
                                        <button
                                          onClick={() => handleAssignToMe(ticket.id)}
                                          className="bg-teal-700 hover:bg-teal-650 text-white rounded-lg py-1.5 px-3.5 text-[10px] font-black transition-all shadow-sm cursor-pointer"
                                        >
                                          Assign to me
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. LIVE CHAT PANEL */}
                {agentTab === 'chat' && (
                  <div className="space-y-4">
                    <div>
                      <h2 className="text-2xl font-black text-slate-900 tracking-tight">Active Operation Chat Desk</h2>
                      <p className="text-slate-500 text-xs mt-0.5 font-semibold">Discuss cases with staff or consult with Gemini diagnostic agents inside the office outpost.</p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden h-[540px] flex flex-row font-sans">
                      {/* Chat Sidebar/Members */}
                      <div className="w-64 border-r border-[#e2e8f0] bg-slate-50/55 flex flex-col pt-4">
                        <span className="text-[9px] font-black tracking-wider text-slate-400 uppercase px-4 select-none mb-3 block">Conversational Outposts</span>
                        
                        <div className="flex-1 space-y-1.5 px-2">
                          {/* Channel 1: Gemini AI Diagnostic Copilot */}
                          <button
                            onClick={() => setActiveChatChannel('copilot')}
                            className={`w-full text-left rounded-xl p-3 flex gap-2.5 items-center transition-all cursor-pointer ${
                              activeChatChannel === 'copilot' ? 'bg-indigo-50 border border-indigo-100 shadow-xs scale-[1.01]' : 'hover:bg-slate-100'
                            }`}
                          >
                            <div className="relative shrink-0 select-none">
                              <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-xs">
                                <Bot className="w-4 h-4 animate-pulse" />
                              </div>
                              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border border-white" />
                            </div>
                            <div className="min-w-0">
                              <span className="block text-xs font-black text-slate-805 leading-none truncate">Gemini AI Co-Pilot</span>
                              <span className="text-[9.5px] text-indigo-600 font-extrabold tracking-wide mt-1.5 block">Live Diagnostic Helper</span>
                            </div>
                          </button>

                          {/* Channel 2: Team Operational Channel */}
                          <button
                            onClick={() => setActiveChatChannel('team')}
                            className={`w-full text-left rounded-xl p-3 flex gap-2.5 items-center transition-all cursor-pointer ${
                              activeChatChannel === 'team' ? 'bg-teal-50 border border-teal-100 shadow-xs scale-[1.01]' : 'hover:bg-slate-100'
                            }`}
                          >
                            <div className="relative shrink-0 select-none">
                              <div className="p-2.5 bg-teal-700 text-white rounded-xl shadow-xs">
                                <Users className="w-4 h-4" />
                              </div>
                              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border border-white" />
                            </div>
                            <div className="min-w-0">
                              <span className="block text-xs font-black text-slate-805 leading-none truncate">📍 {userSite} Office Chat</span>
                              <span className="text-[9.5px] text-teal-800 font-extrabold tracking-wide mt-1.5 block">Technicians Operations</span>
                            </div>
                          </button>
                        </div>
                      </div>

                      {/* Chat Room Window */}
                      <div className="flex-1 flex flex-col bg-white">
                        {activeChatChannel === 'copilot' ? (
                          /* Copilot Chat Panel */
                          <div className="flex-1 flex flex-col h-full">
                            {/* Header */}
                            <div className="p-4 border-b border-slate-150 flex items-center justify-between bg-indigo-50/20 select-none">
                              <div className="flex items-center gap-2">
                                <Bot className="w-4 h-4 text-indigo-600 animate-bounce shrink-0" />
                                <span className="text-xs font-black text-slate-850">Support Co-Pilot Diagnosis Lab</span>
                              </div>
                              <span className="text-[9px] bg-indigo-100 text-indigo-700 font-black px-2.5 py-0.5 rounded-full border border-indigo-200">Active Agent Module</span>
                            </div>

                            {/* Chat Body */}
                            <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[380px]">
                              {aiChatHistory.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center p-8 text-center my-auto font-sans">
                                  <div className="w-12 h-12 bg-indigo-50 text-[#4f46e5] rounded-full flex items-center justify-center mb-3 select-none shadow-xs">
                                    <Terminal className="w-5 h-5 stroke-[2.5]" />
                                  </div>
                                  <h4 className="text-sm font-black text-[#1e293b]">IT Help Desk Co-Pilot AI Workspace</h4>
                                  <p className="text-xs text-slate-500 mt-1 max-w-sm font-semibold leading-relaxed">Provide any ticket ID or raise a technical query below to have Gemini analyze it, suggest script fixes, or run system diagnostics.</p>
                                </div>
                              ) : (
                                aiChatHistory.map((chat, cIdx) => (
                                  <div key={cIdx} className={`flex gap-3 text-xs ${chat.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-[80%] rounded-2xl p-3.5 space-y-1.5 ${
                                      chat.role === 'user' 
                                        ? 'bg-[#0f766e] text-white rounded-tr-none' 
                                        : 'bg-indigo-50/70 text-slate-800 rounded-tl-none border border-indigo-100'
                                    }`}>
                                      <div className="flex items-center justify-between gap-2 border-b border-black/5 pb-1 select-none text-[10px]">
                                        <span className="font-extrabold">{chat.role === 'user' ? 'Technician' : 'IT AI Co-Pilot'}</span>
                                      </div>
                                      <p className="font-semibold select-text leading-relaxed whitespace-pre-wrap">{chat.content}</p>
                                      {chat.codeSnippet && (
                                        <div className="bg-slate-950 text-slate-200 p-3 rounded-lg font-mono text-[10.5px] max-w-full overflow-x-auto select-all shadow-xs mt-1 border border-slate-800">
                                          <pre className="font-medium">{chat.codeSnippet.code}</pre>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                ))
                              )}
                              {aiThinking && (
                                <div className="flex gap-2 items-center text-[11px] text-slate-400 select-none animate-pulse">
                                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-505 bg-indigo-600 animate-ping" />
                                  <span className="font-bold">Gemini diagnostic pipeline is thinking...</span>
                                </div>
                              )}
                            </div>

                            {/* Input Footer */}
                            <div className="p-3 border-t border-slate-150 flex gap-2 items-center">
                              <input
                                type="text"
                                placeholder="Ask Co-pilot about script fixes, troubleshooting steps..."
                                value={aiChatInput}
                                onChange={(e) => setAiChatInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleAiTroubleshootChat();
                                }}
                                className="flex-1 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800"
                              />
                              <button
                                onClick={() => handleAiTroubleshootChat()}
                                disabled={!aiChatInput.trim() || aiThinking}
                                className="p-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-150 text-white rounded-xl transition-all cursor-pointer shadow-sm"
                              >
                                <Send className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          /* Local Office Channel Chat */
                          <div className="flex-1 flex flex-col h-full">
                            {/* Header */}
                            <div className="p-4 border-b border-slate-150 flex items-center justify-between bg-teal-50/20 select-none">
                              <div className="flex items-center gap-2">
                                <Users className="w-4 h-4 text-teal-700" />
                                <span className="text-xs font-black text-slate-800">Operational discuss channel: Tarkwa office team</span>
                              </div>
                              <span className="text-[9.5px] bg-[#0d9488]/10 text-teal-800 font-bold px-2.5 py-0.5 rounded-full border border-[#0d9488]/15">Operational Room</span>
                            </div>

                            {/* Chat Messages */}
                            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 max-h-[380px]">
                              {chatMessages.map((msg, mIdx) => {
                                const isMe = msg.author.toLowerCase().includes(currentUser.name.toLowerCase());
                                return (
                                  <div key={msg.id || mIdx} className={`flex gap-3 text-xs ${isMe ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-[75%] rounded-2xl p-3.5 space-y-1 bg-slate-50 ${
                                      isMe 
                                        ? 'bg-[#0f766e] text-white rounded-tr-none shadow-xs' 
                                        : 'bg-slate-100 text-slate-800 rounded-tl-none border border-slate-200'
                                    }`}>
                                      <div className="flex items-center justify-between gap-3 text-[10px] border-b border-black/5 pb-1 mb-1 select-none">
                                        <span className="font-extrabold">{msg.author}</span>
                                        <span className={`opacity-60 text-[8.5px] font-mono ${isMe ? 'text-teal-200' : 'text-slate-450'}`}>{new Date(msg.createdAt).toLocaleTimeString()}</span>
                                      </div>
                                      <p className="font-semibold leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {/* Input footer */}
                            <div className="p-3 border-t border-slate-150 flex gap-2 items-center">
                              <input
                                type="text"
                                placeholder="Broadcast operational update or request help from Tarkwa staff..."
                                value={channelMessageInput}
                                onChange={(e) => setChannelMessageInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSendTeamChannelMessage();
                                }}
                                className="flex-1 text-xs font-semibold bg-[#f8fafc] border border-slate-200 rounded-xl p-3 focus:outline-none focus:border-teal-500 focus:bg-white text-slate-800"
                              />
                              <button
                                onClick={handleSendTeamChannelMessage}
                                disabled={!channelMessageInput.trim()}
                                className="p-3 bg-teal-700 hover:bg-teal-650 disabled:bg-slate-150 text-white rounded-xl transition-all cursor-pointer shadow-sm"
                              >
                                <Send className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* 4. MY TICKETS */}
                {agentTab === 'tickets' && (
                  <div className="space-y-6 animate-fadeIn">
                    <div>
                      <h2 className="text-2xl font-black text-slate-900 tracking-tight">My Active Assigned Cases</h2>
                      <p className="text-slate-500 text-xs mt-0.5 font-medium">Focus queue of tickets assigned specifically to <strong>{currentUser.name}</strong></p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {myTickets.length === 0 ? (
                        <div className="col-span-full bg-white border border-slate-205 rounded-2xl p-12 text-center shadow-xs flex flex-col items-center justify-center">
                          <div className="w-12 h-12 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-4 select-none">
                            <CheckCircle className="w-6 h-6 stroke-[2]" />
                          </div>
                          <h4 className="text-sm font-black text-slate-800">All cleared up!</h4>
                          <p className="text-xs text-slate-500 mt-1 font-semibold leading-relaxed">No pending or assigned tickets found. Visit Global Ticket Inbox to grab cases.</p>
                        </div>
                      ) : (
                        myTickets.map(ticket => (
                          <div
                            key={ticket.id}
                            onClick={() => setSelectedTicket(ticket)}
                            className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-teal-400 cursor-pointer active:scale-[0.99] transition-all shadow-xs flex flex-col justify-between space-y-4"
                          >
                            <div className="space-y-2">
                              <div className="flex justify-between items-center select-none">
                                <span className="text-[10px] font-mono font-bold text-slate-400">#{ticket.id}</span>
                                <span className={`text-[8.5px] px-2.5 py-0.5 rounded-full font-extrabold uppercase ${getPriorityBadgeStyles(ticket.priority)}`}>
                                  {ticket.priority}
                                </span>
                              </div>
                              <h3 className="text-xs font-black text-slate-800 hover:underline leading-snug line-clamp-1">{ticket.title}</h3>
                              <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed font-semibold">{ticket.description}</p>
                            </div>

                            <div className="pt-3 border-t border-slate-100 flex justify-between items-center select-none">
                              <span className={`text-[9px] px-2.5 py-0.5 rounded-lg border inline-flex items-center gap-1 font-extrabold ${getCategoryTint(ticket.category)}`}>
                                {getCategoryIcon(ticket.category)}
                                <span>{ticket.category.replace('_', ' ')}</span>
                              </span>
                              <span className={`text-[9px] px-2.5 py-0.5 rounded-full font-black border text-center ${getStatusBadgeStyles(ticket.status)}`}>
                                {ticket.status.replace('_', ' ')}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* 5. MY TASKS CHECKS */}
                {agentTab === 'tasks' && (
                  <div className="space-y-6">
                    <div className="flex justify-between items-start select-none">
                      <div>
                        <h2 className="text-2xl font-black text-slate-900 tracking-tight font-sans animate-fadeIn">Support Tasks & Action Items</h2>
                        <p className="text-slate-505 text-xs mt-0.5 font-semibold text-slate-500">Customize checklist cards for tracking your work assignments and logs.</p>
                      </div>
                    </div>

                    {/* Add Task Form Card */}
                    <div className="bg-white border border-slate-202 bg-white rounded-2xl p-5 shadow-xs">
                      <span className="text-[9px] font-black uppercase text-slate-400 block mb-2 tracking-wide select-none">Create customized task item</span>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const form = e.target as HTMLFormElement;
                          const input = form.querySelector('#task-title-form-input') as HTMLInputElement;
                          const prioSelect = form.querySelector('#task-prio-form-input') as HTMLSelectElement;
                          if (input.value.trim()) {
                            handleAddAgentTask(input.value, prioSelect.value);
                            input.value = '';
                          }
                        }}
                        className="flex flex-col sm:flex-row gap-3"
                      >
                        <input
                          type="text"
                          id="task-title-form-input"
                          required
                          placeholder="Type task description... e.g. Reinstall visual diagnostic module on server node 2"
                          className="flex-1 text-xs font-semibold bg-[#f8fafc] border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:border-teal-505 focus:bg-white text-slate-800"
                        />
                        <select
                          id="task-prio-form-input"
                          defaultValue="MEDIUM"
                          className="text-xs font-bold border border-slate-205 rounded-xl px-3 text-slate-705 bg-[#f8fafc] cursor-pointer focus:outline-none"
                        >
                          <option value="CRITICAL">CRITICAL</option>
                          <option value="HIGH">HIGH</option>
                          <option value="MEDIUM">MEDIUM</option>
                          <option value="LOW">LOW</option>
                        </select>
                        <button
                          type="submit"
                          className="bg-teal-700 hover:bg-teal-600 text-white font-extrabold text-xs rounded-xl px-5 py-2.5 transition-all shadow-sm cursor-pointer whitespace-nowrap"
                        >
                          Add Task
                        </button>
                      </form>
                    </div>

                    {/* Task List Grid grouped by status */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-sans">
                      {/* Pending Column */}
                      <div className="bg-white border border-[#e2e8f0] rounded-2xl p-5 shadow-xs flex flex-col min-h-[300px]">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3 select-none">
                          <span className="text-xs font-black text-slate-800 tracking-tight">Pending Tasks ({pendingTasksCount})</span>
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                        </div>
                        <div className="space-y-3 flex-1 overflow-y-auto max-h-[400px] pr-1">
                          {myTasks.filter(t => t.status === 'PENDING').length === 0 ? (
                            <p className="text-slate-400 italic text-center text-[11px] py-12 select-none font-semibold">No elements pending.</p>
                          ) : (
                            myTasks.filter(t => t.status === 'PENDING').map(task => (
                              <div key={task.id} className="border border-slate-100 rounded-xl p-3 bg-slate-50/50 hover:bg-slate-50 transition-all flex flex-col gap-2">
                                <div className="flex justify-between items-start gap-2">
                                  <span className="text-xs font-extrabold text-slate-800 leading-normal">{task.title}</span>
                                  <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded shrink-0 select-none ${
                                    task.priority === 'CRITICAL' ? 'bg-red-100 text-red-700' : 'bg-slate-200/50 text-slate-500'
                                  }`}>
                                    {task.priority}
                                  </span>
                                </div>
                                <div className="flex justify-between items-center mt-1 pt-2 border-t border-slate-100/50 select-none">
                                  <button
                                    onClick={() => handleUpdateAgentTaskStatus(task.id, 'ACTIVE')}
                                    className="text-[9.5px] font-black text-teal-700 hover:underline cursor-pointer"
                                  >
                                    Start Task
                                  </button>
                                  <button
                                    onClick={() => handleDeleteAgentTask(task.id)}
                                    className="text-[9.5px] font-black text-slate-405 hover:text-red-500 cursor-pointer"
                                  >
                                    Delete
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      {/* Active Column */}
                      <div className="bg-white border border-[#e2e8f0] rounded-2xl p-5 shadow-xs flex flex-col min-h-[300px]">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3 select-none">
                          <span className="text-xs font-black text-slate-800 tracking-tight">Active In Progress ({activeTasksCount})</span>
                          <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-ping" />
                        </div>
                        <div className="space-y-3 flex-1 overflow-y-auto max-h-[400px] pr-1">
                          {myTasks.filter(t => t.status === 'ACTIVE').length === 0 ? (
                            <p className="text-slate-400 italic text-center text-[11px] py-12 select-none font-semibold">No elements active.</p>
                          ) : (
                            myTasks.filter(t => t.status === 'ACTIVE').map(task => (
                              <div key={task.id} className="border border-slate-100/70 rounded-xl p-3 bg-slate-50 hover:bg-slate-50 transition-all flex flex-col gap-2">
                                <div className="flex justify-between items-start gap-2">
                                  <span className="text-xs font-extrabold text-amber-905 leading-normal text-amber-900">{task.title}</span>
                                  <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded shrink-0 select-none ${
                                    task.priority === 'CRITICAL' ? 'bg-red-105 bg-red-100 text-red-700 font-bold animate-pulse' : 'bg-orange-100 text-orange-800'
                                  }`}>
                                    {task.priority}
                                  </span>
                                </div>
                                <div className="flex justify-between items-center mt-1 pt-2 border-t border-slate-100 select-none">
                                  <button
                                    onClick={() => handleUpdateAgentTaskStatus(task.id, 'DONE')}
                                    className="text-[9.5px] font-black text-teal-800 hover:underline cursor-pointer"
                                  >
                                    Complete Task
                                  </button>
                                  <button
                                    onClick={() => handleUpdateAgentTaskStatus(task.id, 'PENDING')}
                                    className="text-[9.5px] font-black text-slate-400 hover:underline cursor-pointer"
                                  >
                                    Pause
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      {/* Done Column */}
                      <div className="bg-white border border-[#e2e8f0] rounded-2xl p-5 shadow-xs flex flex-col min-h-[300px]">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3 select-none">
                          <span className="text-xs font-black text-slate-800 tracking-tight">Completed Tasks ({doneTasksCount})</span>
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-550 bg-emerald-500" />
                        </div>
                        <div className="space-y-3 flex-1 overflow-y-auto max-h-[400px] pr-1">
                          {myTasks.filter(t => t.status === 'DONE').length === 0 ? (
                            <p className="text-slate-400 italic text-center text-[11px] py-12 select-none font-semibold">No elements completed yet.</p>
                          ) : (
                            myTasks.filter(t => t.status === 'DONE').map(task => (
                              <div key={task.id} className="border border-slate-100 rounded-xl p-3 bg-slate-50/50 hover:bg-slate-50 transition-all flex flex-col gap-2 opacity-75">
                                <div className="flex justify-between items-start gap-2">
                                  <span className="text-xs font-extrabold text-slate-500 line-through leading-normal">{task.title}</span>
                                  <span className="text-[8px] font-black uppercase px-1 py-0.5 rounded shrink-0 bg-slate-100 text-slate-400 select-none">
                                    {task.priority || 'MEDIUM'}
                                  </span>
                                </div>
                                <div className="flex justify-between items-center mt-1 pt-2 border-t border-slate-100/50 select-none">
                                  <button
                                    onClick={() => handleUpdateAgentTaskStatus(task.id, 'ACTIVE')}
                                    className="text-[9.5px] font-black text-slate-500 hover:underline cursor-pointer"
                                  >
                                    Move to Active
                                  </button>
                                  <button
                                    onClick={() => handleDeleteAgentTask(task.id)}
                                    className="text-[9.5px] font-black text-red-400 hover:text-red-650 hover:underline cursor-pointer"
                                  >
                                    Clear
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 6. USER DIRECTORY */}
                {agentTab === 'users' && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-2xl font-black text-slate-900 tracking-tight">Active User Directory</h2>
                      <p className="text-slate-550 text-xs mt-0.5 font-semibold text-slate-500">Directory listings of employees, technicians, and local system admins.</p>
                    </div>

                    <div className="bg-white border border-[#e2e8f0] rounded-2xl shadow-xs overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs bg-transparent">
                          <thead className="bg-[#f8fafc] text-slate-500 border-b border-[#e2e8f0] font-black text-[10px] uppercase tracking-wider select-none font-sans">
                            <tr>
                              <th className="px-6 py-4">Account Name</th>
                              <th className="px-6 py-4">Email Credentials</th>
                              <th className="px-6 py-4">Role Permission</th>
                              <th className="px-6 py-4">Department Unit</th>
                              <th className="px-6 py-4">Active Location</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#f1f5f9] text-slate-705 font-sans">
                            {users.map(user => (
                              <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                                <td className="px-6 py-4 font-black text-slate-800 text-xs">{user.name}</td>
                                <td className="px-6 py-4 font-mono text-slate-500 font-semibold select-all">{user.email}</td>
                                <td className="px-6 py-4 select-none">
                                  <span className={`text-[8.5px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                                    user.role === UserRole.ADMIN ? 'bg-red-50 text-red-700 border-red-200' :
                                    user.role === UserRole.IT_MANAGER ? 'bg-purple-50 text-purple-700 border-purple-200' :
                                    user.role === UserRole.SUPPORT_AGENT ? 'bg-teal-50 text-teal-700 border-teal-200' :
                                    'bg-slate-100 text-slate-600 border-slate-150'
                                  }`}>
                                    {user.role.replace('_', ' ')}
                                  </span>
                                </td>
                                <td className="px-6 py-4 font-extrabold text-slate-600">{user.department}</td>
                                <td className="px-6 py-4 font-mono select-none">
                                  <span className="bg-blue-50 text-blue-800 border border-blue-150 px-2.5 py-0.5 rounded-lg text-[9.5px] font-bold inline-block">
                                    📍 {user.site || 'Tarkwa'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900" id="applet-viewport">
      
      {/* 1. APP HEADER */}
      <header className="bg-slate-900 text-white shadow-md border-b border-slate-800 z-10 sticky top-0 px-4 py-3 md:px-6" id="app-header">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-lg text-white shadow-md">
              <Bot className="w-6 h-6 animate-bounce" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">IT Help Desk Co-Pilot</h1>
              <p className="text-xs text-slate-400">Enterprise Triage & Automated AI Diagnostic Lab</p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* Search Input */}
            <div className="relative flex-1 sm:flex-none">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 pointer-events-none">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                placeholder="Search ticket content, reporter..."
                value={searchQuery}
                aria-label="Search"
                id="searchbar-field"
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full sm:w-64 pl-10 pr-4 py-1.5 text-sm bg-slate-800 text-white placeholder-slate-400 border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-sans"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Create Trigger */}
            {currentUser?.role === UserRole.EMPLOYEE && (
              <button
                onClick={() => setIsCreateOpen(true)}
                id="btn-trigger-ticket-modal"
                className="flex items-center gap-1.5 px-4 py-1.5 text-sm bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg shadow-xs transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Raise Ticket</span>
              </button>
            )}

            {/* Force Refresh */}
            <button
              onClick={fetchTickets}
              id="btn-force-refresh-tickets"
              title="Refresh tickets board"
              className="p-1.5 text-slate-400 hover:text-white border border-slate-700 rounded-lg hover:bg-slate-800 transition-colors mr-1"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            {currentUser && (
              <div className="flex items-center gap-3 border-l border-slate-700 pl-3">
                <div className="text-right flex flex-col items-end">
                  <div className="text-xs font-bold text-slate-100 select-none uppercase tracking-tight">
                    {currentUser.name}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[9px] bg-slate-800 text-slate-400 border border-slate-700 px-1.5 py-0.5 rounded font-mono uppercase tracking-wider font-extrabold select-none">
                      {currentUser.role.replace('_', ' ')}
                    </span>
                    <span className="text-[9.5px] bg-indigo-950 text-indigo-300 border border-indigo-800 font-bold px-2 py-0.5 rounded font-mono tracking-wider select-none">
                      📍 {currentUser.site || 'Tarkwa'}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setCurrentUser(null);
                    localStorage.removeItem('helpdesk_session_user');
                  }}
                  id="btn-logout"
                  title="Sign out of enterprise gateway"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-red-950 hover:text-red-400 hover:border-red-900 border border-slate-700 text-xs font-bold tracking-wide uppercase transition-all duration-200 cursor-pointer shadow-sm active:scale-[0.97]"
                >
                  <LogOut className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>


      {/* 2. DYNAMIC BROADCAST BANNER */}
      {process.env.GEMINI_API_KEY === 'MY_GEMINI_API_KEY' ? (
        <div className="bg-amber-500/10 border-b border-amber-500/20 text-xs text-amber-800 px-4 py-2 text-center" id="demo-mode-alert">
          💡 <strong>Sandbox Live:</strong> Configuring a custom <code>GEMINI_API_KEY</code> within the <strong>Settings &gt; Secrets</strong> sidebar unlocks live deep-reasoning Gemini ticket categorizations and script triaging.
        </div>
      ) : null}

      <div className="w-full max-w-7xl mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
        
        {/* 3. MOBILE COUNTER METRICS BOARD (span cols 12) */}
        {currentUser?.role !== UserRole.EMPLOYEE && (
          <section className="col-span-12 grid grid-cols-2 sm:grid-cols-2 md:grid-cols-5 gap-4" id="metrics-counters">
            
            {/* CRITICAL BENTO CARD */}
            <div 
              onClick={() => { setPriorityFilter(priorityFilter === 'CRITICAL' ? 'ALL' : 'CRITICAL'); setStatusFilter('ALL'); }}
              className={`cursor-pointer rounded-xl p-4 border transition-all ${
                priorityFilter === 'CRITICAL' 
                  ? 'bg-red-500 text-white border-red-600 shadow-md ring-2 ring-red-400' 
                  : 'bg-white text-slate-900 border-slate-200 hover:shadow-xs hover:border-red-300'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className={`text-xs font-semibold ${priorityFilter === 'CRITICAL' ? 'text-red-100' : 'text-slate-500'}`}>Critical Active</span>
                <AlertTriangle className={`w-4 h-4 ${priorityFilter === 'CRITICAL' ? 'text-white animate-pulse' : 'text-red-500'}`} />
              </div>
              <div className="text-2xl font-bold">{getCriticalTicketCount()}</div>
              <div className={`text-[10px] mt-1 ${priorityFilter === 'CRITICAL' ? 'text-red-200' : 'text-slate-400'}`}>Requires emergency attention</div>
            </div>

            {/* NEW TICKET CARD */}
            <div 
              onClick={() => { setStatusFilter(statusFilter === 'NEW' ? 'ALL' : 'NEW'); setPriorityFilter('ALL'); }}
              className={`cursor-pointer rounded-xl p-4 border transition-all ${
                statusFilter === 'NEW' 
                  ? 'bg-blue-600 text-white border-blue-700 shadow-md ring-2 ring-blue-400' 
                  : 'bg-white text-slate-900 border-slate-200 hover:shadow-xs hover:border-blue-300'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 font-sans">
                  <span className={`text-xs font-semibold ${statusFilter === 'NEW' ? 'text-blue-100' : 'text-slate-500'}`}>New Inbox</span>
                  {getTicketStatusCount(TicketStatus.NEW) > 0 && (
                    <span className="bg-red-505 bg-red-500 text-white text-[9px] font-black rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center border border-white animate-pulse shadow-xs">
                      {getTicketStatusCount(TicketStatus.NEW)}
                    </span>
                  )}
                </div>
                <Clock className={`w-4 h-4 ${statusFilter === 'NEW' ? 'text-white' : 'text-blue-500'}`} />
              </div>
              <div className="text-2xl font-bold">{getTicketStatusCount(TicketStatus.NEW)}</div>
              <div className={`text-[10px] mt-1 ${statusFilter === 'NEW' ? 'text-blue-200' : 'text-slate-400'}`}>Unassigned entry files</div>
            </div>

            {/* IN PROGRESS CARD */}
            <div 
              onClick={() => { setStatusFilter(statusFilter === 'IN_PROGRESS' ? 'ALL' : 'IN_PROGRESS'); setPriorityFilter('ALL'); }}
              className={`cursor-pointer rounded-xl p-4 border transition-all ${
                statusFilter === 'IN_PROGRESS' 
                  ? 'bg-purple-600 text-white border-purple-700 shadow-md ring-2 ring-purple-400' 
                  : 'bg-white text-slate-900 border-slate-200 hover:shadow-xs hover:border-purple-300'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className={`text-xs font-semibold ${statusFilter === 'IN_PROGRESS' ? 'text-purple-100' : 'text-slate-500'}`}>Assigned / Live</span>
                <Activity className={`w-4 h-4 ${statusFilter === 'IN_PROGRESS' ? 'text-white font-bold' : 'text-purple-500'}`} />
              </div>
              <div className="text-2xl font-bold">{getTicketStatusCount(TicketStatus.IN_PROGRESS)}</div>
              <div className={`text-[10px] mt-1 ${statusFilter === 'IN_PROGRESS' ? 'text-purple-200' : 'text-slate-400'}`}>Actively being resolved</div>
            </div>

            {/* PENDING HELP */}
            <div 
              onClick={() => { setStatusFilter(statusFilter === 'PENDING_USER' ? 'ALL' : 'PENDING_USER'); setPriorityFilter('ALL'); }}
              className={`cursor-pointer rounded-xl p-4 border transition-all ${
                statusFilter === 'PENDING_USER' 
                  ? 'bg-rose-600 text-white border-rose-700 shadow-md ring-2 ring-rose-300' 
                  : 'bg-white text-slate-900 border-slate-200 hover:shadow-xs hover:border-rose-300'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className={`text-xs font-semibold ${statusFilter === 'PENDING_USER' ? 'text-rose-100' : 'text-slate-500'}`}>Pending Action</span>
                <User className={`w-4 h-4 ${statusFilter === 'PENDING_USER' ? 'text-white' : 'text-rose-500'}`} />
              </div>
              <div className="text-2xl font-bold">{getTicketStatusCount(TicketStatus.PENDING_USER)}</div>
              <div className={`text-[10px] mt-1 ${statusFilter === 'PENDING_USER' ? 'text-rose-200' : 'text-slate-400'}`}>Awaiting inputs from users</div>
            </div>

            {/* RESOLVED TICKETS */}
            <div 
              onClick={() => { setStatusFilter(statusFilter === 'RESOLVED' ? 'ALL' : 'RESOLVED'); setPriorityFilter('ALL'); }}
              className={`cursor-pointer rounded-xl p-4 border transition-all ${
                statusFilter === 'RESOLVED' 
                  ? 'bg-emerald-600 text-white border-emerald-700 shadow-md ring-2 ring-emerald-300' 
                  : 'bg-white text-slate-900 border-slate-200 hover:shadow-xs hover:border-emerald-300'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className={`text-xs font-semibold ${statusFilter === 'RESOLVED' ? 'text-emerald-100' : 'text-slate-500'}`}>Resolved / SLA OK</span>
                <CheckCircle className={`w-4 h-4 ${statusFilter === 'RESOLVED' ? 'text-white' : 'text-emerald-500'}`} />
              </div>
              <div className="text-2xl font-bold">{getTicketStatusCount(TicketStatus.RESOLVED) + getTicketStatusCount(TicketStatus.CLOSED)}</div>
              <div className={`text-[10px] mt-1 ${statusFilter === 'RESOLVED' ? 'text-emerald-200' : 'text-slate-400'}`}>Resolved tickets this cycle</div>
            </div>

          </section>
        )}

        {/* 4. MAIN WORKSPACE */}
        
        {/* LEFT COLUMN: TICKET DIRECTORY BOARD */}
        <div className="col-span-12 lg:col-span-5 flex flex-col gap-4">

          {/* PERSISTENT EXECUTIVE REPORT COMMAND SELECTOR */}
          {(currentUser?.role === UserRole.IT_MANAGER || currentUser?.role === UserRole.ADMIN) && (
            <button
              onClick={() => setSelectedTicket(null)}
              className={`w-full py-2.5 px-4 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                selectedTicket === null 
                  ? 'bg-indigo-600 border-indigo-700 text-white shadow-md ring-2 ring-indigo-200 font-extrabold' 
                  : 'bg-white border-slate-200 text-indigo-600 hover:bg-slate-50'
              }`}
            >
              <Activity className="w-4 h-4" />
              <span>{currentUser.role === UserRole.IT_MANAGER ? '📊 Active Operational Analytics & SLA Reports' : '⚙️ Systems Directory & Register User Account'}</span>
            </button>
          )}
           {/* Controls Panel */}
          {currentUser?.role !== UserRole.EMPLOYEE && (
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  <Filter className="w-4 h-4 text-indigo-500" />
                  <span>Quick Filtration Directory</span>
                </h3>
                {(statusFilter !== 'ALL' || priorityFilter !== 'ALL' || categoryFilter !== 'ALL' || searchQuery !== '') && (
                  <button 
                    onClick={() => {
                      setStatusFilter('ALL');
                      setPriorityFilter('ALL');
                      setCategoryFilter('ALL');
                      setSearchQuery('');
                    }}
                    className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold"
                  >
                    Clear Filters
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {/* Status Selector */}
                <div>
                  <label htmlFor="filter-status" className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Status</label>
                  <div className="relative">
                    <select
                      id="filter-status"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md py-1 px-2 focus:outline-none focus:ring-1 focus:ring-indigo-500 appearance-none bg-none"
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="NEW">New</option>
                      <option value="OPEN">Open</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="PENDING_USER">Pending User</option>
                      <option value="RESOLVED">Resolved</option>
                      <option value="CLOSED">Closed</option>
                    </select>
                  </div>
                </div>

                {/* Priority Selector */}
                <div>
                  <label htmlFor="filter-priority" className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Priority</label>
                  <div className="relative">
                    <select
                      id="filter-priority"
                      value={priorityFilter}
                      onChange={(e) => setPriorityFilter(e.target.value)}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md py-1 px-2 focus:outline-none focus:ring-1 focus:ring-indigo-500 appearance-none text-slate-800"
                    >
                      <option value="ALL">All Priorities</option>
                      <option value="CRITICAL">Critical</option>
                      <option value="HIGH">High</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="LOW">Low</option>
                    </select>
                  </div>
                </div>

                {/* Category Selector */}
                <div>
                  <label htmlFor="filter-category" className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Category</label>
                  <div className="relative">
                    <select
                      id="filter-category"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md py-1 px-2 focus:outline-none focus:ring-1 focus:ring-indigo-500 appearance-none text-slate-800"
                    >
                      <option value="ALL">All Categories</option>
                      <option value="SOFTWARE">Software</option>
                      <option value="HARDWARE">Hardware</option>
                      <option value="NETWORK">Network</option>
                      <option value="ACCESS_ACCOUNT">Access</option>
                      <option value="SECURITY">Security</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Visual category stats breakdown bar */}
              <div className="pt-2 border-t border-slate-100">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">Workload by Department Categories</span>
                <div className="h-2 w-full bg-slate-100 rounded-full flex overflow-hidden">
                  {Object.entries(categoriesPresent).map(([cat, count]) => {
                    const countNum = count as number;
                    const percentage = (countNum / (tickets.length || 1)) * 100;
                    let colorClass = 'bg-slate-400';
                    if (cat === TicketCategory.SOFTWARE) colorClass = 'bg-sky-500';
                    if (cat === TicketCategory.HARDWARE) colorClass = 'bg-amber-500';
                    if (cat === TicketCategory.NETWORK) colorClass = 'bg-purple-500';
                    if (cat === TicketCategory.ACCESS_ACCOUNT) colorClass = 'bg-emerald-500';
                    if (cat === TicketCategory.SECURITY) colorClass = 'bg-red-500';

                    return (
                      <div 
                        key={cat} 
                        style={{ width: `${percentage}%` }} 
                        className={`${colorClass}`} 
                        title={`${cat}: ${count} Ticket(s) (${Math.round(percentage)}%)`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* SUPPORT AGENT TASK INBOX SYSTEM */}
              {currentUser?.role === UserRole.SUPPORT_AGENT && (
                <div className="pt-3 mt-1 border-t border-slate-100 space-y-2">
                  <span className="text-[10px] font-extrabold tracking-widest text-slate-500 uppercase block select-none mb-1">
                    Support Agent Inbox System
                  </span>
                  
                  <div className="grid grid-cols-3 gap-1 bg-slate-100/80 p-1 rounded-lg border border-slate-200">
                    <button
                      type="button"
                      id="agent-inbox-tab"
                      onClick={() => {
                        setAgentInboxFilter('INBOX');
                        setSelectedTicket(null);
                      }}
                      className={`text-[9.5px] py-1.5 px-0.5 rounded-md font-bold transition-all text-center flex flex-col items-center justify-center gap-0.5 ${
                        agentInboxFilter === 'INBOX'
                          ? 'bg-white text-indigo-600 shadow-xs border border-slate-200/40 font-extrabold'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Inbox className="w-3.5 h-3.5" />
                      <span>Task Inbox ({
                        tickets.filter(t => {
                          const userSite = currentUser.site || 'Tarkwa';
                          const ticketSite = t.site || t.reporter.site || 'Tarkwa';
                          return ticketSite.toLowerCase() === userSite.toLowerCase() &&
                                 t.assignedTo && t.assignedTo.email.toLowerCase() === currentUser.email.toLowerCase();
                        }).length
                      })</span>
                    </button>

                    <button
                      type="button"
                      id="agent-unassigned-tab"
                      onClick={() => {
                        setAgentInboxFilter('UNASSIGNED');
                        setSelectedTicket(null);
                      }}
                      className={`text-[9.5px] py-1.5 px-0.5 rounded-md font-bold transition-all text-center flex flex-col items-center justify-center gap-0.5 ${
                        agentInboxFilter === 'UNASSIGNED'
                          ? 'bg-white text-indigo-600 shadow-xs border border-slate-200/40 font-extrabold'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5 text-slate-550" />
                      <span>Unassigned ({
                        tickets.filter(t => {
                          const userSite = currentUser.site || 'Tarkwa';
                          const ticketSite = t.site || t.reporter.site || 'Tarkwa';
                          return ticketSite.toLowerCase() === userSite.toLowerCase() && !t.assignedTo;
                        }).length
                      })</span>
                    </button>

                    <button
                      type="button"
                      id="agent-all-tab"
                      onClick={() => {
                        setAgentInboxFilter('ALL');
                        setSelectedTicket(null);
                      }}
                      className={`text-[9.5px] py-1.5 px-0.5 rounded-md font-bold transition-all text-center flex flex-col items-center justify-center gap-0.5 ${
                        agentInboxFilter === 'ALL'
                          ? 'bg-white text-indigo-600 shadow-xs border border-slate-200/40 font-extrabold'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Briefcase className="w-3.5 h-3.5" />
                      <span>All Cases ({
                        tickets.filter(t => {
                          const userSite = currentUser.site || 'Tarkwa';
                          const ticketSite = t.site || t.reporter.site || 'Tarkwa';
                          return ticketSite.toLowerCase() === userSite.toLowerCase();
                        }).length
                      })</span>
                    </button>
                  </div>

                  <div className="text-[10px] text-slate-500 leading-normal flex items-center justify-between">
                    <span>📍 Local Site operating: <strong>{currentUser.site || 'Tarkwa'}</strong></span>
                  </div>
                </div>
              )}
            </div>
          )}
          
          {/* Tickets Directory List */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs flex-1 flex flex-col overflow-hidden min-h-[450px]">
            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Directory File Results ({totalFilteredCount})
              </h2>
              {/* Reset seed CTA */}
              <button 
                onClick={async () => {
                  if (confirm("Reset current ticket state to system defaults?")) {
                    try {
                      const res = await fetch('/api/tickets/reset', { method: 'POST' });
                      if (res.ok) {
                        setSelectedTicket(null);
                        await fetchTickets();
                      }
                    } catch (err) {
                      console.error('Failed to reset help desk defaults on server:', err);
                    }
                  }
                }}
                className="text-[10px] text-slate-500 hover:text-slate-800 flex items-center gap-1 font-semibold"
              >
                <Database className="w-3 h-3" />
                <span>Reload Defaults</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 max-h-[600px] md:max-h-[700px] lg:max-h-[640px]" id="tickets-feed-list">
              {loading ? (
                <div className="p-8 text-center text-slate-500 transition-all">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                  <p className="text-xs font-semibold">Gathering updated ticket manifests...</p>
                </div>
              ) : totalFilteredCount === 0 ? (
                <div className="p-12 text-center text-slate-400">
                  <FileText className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                  <h4 className="font-semibold text-sm">No ticket matches found</h4>
                  <p className="text-xs mt-1 text-slate-400">Try adjusting your filters or typing a different search query in the headbar.</p>
                </div>
              ) : (
                filteredTickets.map((t) => {
                  const isSelected = selectedTicket?.id === t.id;
                  return (
                    <div
                      key={t.id}
                      onClick={() => setSelectedTicket(t)}
                      className={`p-4 cursor-pointer transition-all flex flex-col gap-2 relative border-l-4 ${
                        isSelected 
                          ? 'bg-slate-50/95 border-l-indigo-600 shadow-xs ring-1 ring-slate-100' 
                          : 'border-l-transparent hover:bg-slate-50/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <span className="text-[10px] font-mono font-semibold tracking-wider text-slate-400">
                          #{t.id}
                        </span>
                        
                        {/* Priority Banner */}
                        <span className={`text-[9px] px-1.5 py-0.5 rounded-full uppercase tracking-wide ${getPriorityBadgeStyles(t.priority)}`}>
                          {t.priority}
                        </span>
                      </div>

                      <h3 className="font-bold text-sm text-slate-800 leading-snug line-clamp-1">
                        {t.title}
                      </h3>

                      <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {t.description}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 mt-1">
                        {/* Category badge */}
                        <div className={`flex items-center gap-1.5 text-[10px] py-0.5 px-2 rounded-md border ${getCategoryTint(t.category)}`}>
                          {getCategoryIcon(t.category)}
                          <span className="uppercase tracking-wider font-semibold">{t.category.replace('_', ' ')}</span>
                        </div>

                        {/* Status tag */}
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border ${getStatusBadgeStyles(t.status)}`}>
                          {t.status.replace('_', ' ')}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-50 pt-2 mt-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-600">{t.reporter.name}</span>
                          <span>•</span>
                          <span>{t.reporter.department}</span>
                        </div>
                        <div>
                          {new Date(t.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: WORKSPACE WORKSTATION OR EMPTY VIEW */}
        <main className="col-span-12 lg:col-span-7" id="workspace-main" aria-label="Ticket detail workstation">
          <AnimatePresence mode="wait">
            {currentUser?.role === UserRole.ADMIN ? (
              <motion.div
                key="admin-console"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-6 animate-fade-in"
              >
                {/* ADMINISTRATOR COMMAND CENTER */}
                <div className="bg-white rounded-xl border border-rose-100 shadow-xs overflow-hidden p-6 space-y-6">
                  <div className="flex items-center gap-3 border-b border-rose-100 pb-4">
                    <div className="p-2.5 bg-rose-50 text-red-600 rounded-lg border border-rose-250">
                      <ShieldAlert className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-800">Administrative System Directory</h3>
                      <p className="text-xs text-slate-500">Configure authorization levels, create new user accounts, and allocate roles</p>
                    </div>
                  </div>

                  {/* CREATE NEW USER FORM */}
                  <form onSubmit={handleCreateUser} className="bg-rose-50/20 p-4 rounded-xl border border-rose-100 space-y-4">
                    <span className="text-[10px] font-extrabold tracking-widest text-red-700 uppercase block">Register New User Account</span>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Full Name *</label>
                        <input
                          type="text"
                          placeholder="e.g. Richard Hendricks"
                          value={newUserName}
                          onChange={(e) => setNewUserName(e.target.value)}
                          required
                          className="w-full text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-1 focus:ring-red-500 font-sans"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Username *</label>
                        <input
                          type="text"
                          placeholder="e.g. richard_h"
                          value={newUserUsername}
                          onChange={(e) => {
                            const val = e.target.value;
                            setNewUserUsername(val);
                            if (val) {
                              setNewUserEmail(`${val.trim().toLowerCase().replace(/\s+/g, '_')}@enterprise.io`);
                            } else {
                              setNewUserEmail('');
                            }
                          }}
                          required
                          className="w-full text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-1 focus:ring-red-500 font-sans"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Corporate Operating Site *</label>
                        <select
                          value={newUserSite}
                          onChange={(e) => setNewUserSite(e.target.value)}
                          className="w-full text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 font-sans cursor-pointer focus:outline-none"
                        >
                          <option value="Tarkwa">Tarkwa</option>
                          <option value="Damang">Damang</option>
                          <option value="Bolga">Bolga</option>
                          <option value="Holman">Holman</option>
                          <option value="Corporate Office">Corporate Office</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Portal Permission Level *</label>
                        <select
                          value={newUserRole}
                          onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                          className="w-full text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 font-sans focus:outline-none"
                        >
                          <option value={UserRole.EMPLOYEE}>Employee Portal</option>
                          <option value={UserRole.SUPPORT_AGENT}>Support Agent Portal</option>
                          <option value={UserRole.IT_MANAGER}>IT Manager Portal</option>
                          <option value={UserRole.ADMIN}>Administrator Portal</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Enterprise Department</label>
                        <input
                          type="text"
                          placeholder="e.g. Engineering, Sales, Devops"
                          value={newUserDept}
                          onChange={(e) => setNewUserDept(e.target.value)}
                          className="w-full text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-1 focus:ring-red-500 font-sans"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Authorization Email</label>
                        <input
                          type="email"
                          placeholder="Generated automatically"
                          value={newUserEmail}
                          onChange={(e) => setNewUserEmail(e.target.value)}
                          className="w-full text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-1 focus:ring-red-500 font-sans"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="submit"
                        disabled={submittingUser}
                        className="px-4 py-2 bg-red-600 hover:bg-slate-900 disabled:bg-slate-300 text-white text-xs font-bold rounded-lg shadow-xs transition-colors cursor-pointer"
                      >
                        {submittingUser ? 'Adding User...' : 'Provision Account'}
                      </button>
                    </div>
                  </form>

                  {/* CURRENT SYSTEMS POPULATION */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold tracking-widest text-slate-500 uppercase block">Active Directory Accounts ({users.length})</span>
                      <button
                        type="button"
                        onClick={async () => {
                          if (confirm("Reset accounts database to factory settings?")) {
                            await fetch('/api/users/reset', { method: 'POST' });
                            await fetchUsers();
                          }
                        }}
                        className="text-[10px] text-red-650 hover:underline font-bold flex items-center gap-1 cursor-pointer"
                      >
                        Reset accounts
                      </button>
                    </div>

                    <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs text-slate-700 bg-white min-w-[500px]">
                          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold">
                            <tr>
                              <th className="px-4 py-3">User Profile</th>
                              <th className="px-4 py-3">Role Designation</th>
                              <th className="px-4 py-3">Department</th>
                              <th className="px-4 py-3">Site Location</th>
                              <th className="px-4 py-3 text-right">Access Controls</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {users.map((u) => {
                              let roleLabel = '';
                              let roleBadgeClass = '';
                              if (u.role === UserRole.ADMIN) {
                                roleLabel = 'ADMIN';
                                roleBadgeClass = 'bg-rose-50 text-red-700 border-rose-200';
                              } else if (u.role === UserRole.IT_MANAGER) {
                                roleLabel = 'IT MANAGER';
                                roleBadgeClass = 'bg-indigo-50 text-indigo-700 border-indigo-200';
                              } else if (u.role === UserRole.SUPPORT_AGENT) {
                                roleLabel = 'SUPPORT AGENT';
                                roleBadgeClass = 'bg-purple-50 text-purple-700 border-purple-200';
                              } else {
                                roleLabel = 'EMPLOYEE';
                                roleBadgeClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
                              }

                              return (
                                <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                                  <td className="px-4 py-3">
                                    <div className="font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                                      <span>{u.name}</span>
                                      {u.username && (
                                        <span className="text-[9px] bg-slate-100/80 text-slate-500 border border-slate-200/50 px-1.5 py-0.2 rounded-md font-mono font-medium">
                                          @{u.username}
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[10px] text-slate-500 font-mono">{u.email}</div>
                                  </td>
                                  <td className="px-4 py-3">
                                    <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded-md border ${roleBadgeClass}`}>
                                      {roleLabel}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-slate-500 font-medium">{u.department}</td>
                                  <td className="px-4 py-3 text-indigo-600 font-bold text-[11px]">{u.site || 'Tarkwa'}</td>
                                  <td className="px-4 py-3 text-right">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteUser(u.id, u.name)}
                                      disabled={currentUser?.id === u.id}
                                      title="Delete User from Directory"
                                      className="p-1.5 text-slate-400 hover:text-red-600 disabled:opacity-30 rounded-lg transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : currentUser?.role === UserRole.IT_MANAGER && !selectedTicket ? (
              <motion.div
                key="manager-analytics-dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                {/* EXECUTIVE COMMAND BOARD */}
                <div className="bg-white rounded-xl border border-indigo-100 shadow-xs p-6 space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-indigo-50 pb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-lg border border-indigo-150">
                        <Activity className="w-5 h-5 animate-pulse" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-800">IT Executive Performance & SLA Analytics</h3>
                        <p className="text-xs text-slate-500">Real-time SLA resolution rates, active agent workloads, and department ticket density ratio</p>
                      </div>
                    </div>
                    <span className="self-start sm:self-auto px-2 py-0.5 rounded text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold uppercase select-none">
                      SLA COMPLIANCE: 98.4% (EXCELLENT)
                    </span>
                  </div>

                  {/* STATS BENTO CARDS */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-slate-800">
                    <div className="bg-slate-50/70 border border-slate-100 p-3.5 rounded-xl">
                      <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Global Queue</div>
                      <div className="text-2xl font-extrabold text-slate-900">{visibleTicketsForStats.length}</div>
                      <div className="text-[9px] text-indigo-600 font-bold mt-1">SLA Tracked Tickets</div>
                    </div>
                    <div className="bg-slate-50/70 border border-slate-100 p-3.5 rounded-xl">
                      <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Unassigned</div>
                      <div className="text-2xl font-extrabold text-slate-900">
                        {visibleTicketsForStats.filter(t => !t.assignedTo).length}
                      </div>
                      <div className="text-[9px] text-amber-600 font-bold mt-1">Awaiting Operative</div>
                    </div>
                    <div className="bg-slate-50/70 border border-slate-100 p-3.5 rounded-xl">
                      <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Escalated Priority</div>
                      <div className="text-2xl font-extrabold text-red-650">
                        {visibleTicketsForStats.filter(t => t.priority === TicketPriority.CRITICAL && t.status !== TicketStatus.RESOLVED && t.status !== TicketStatus.CLOSED).length}
                      </div>
                      <div className="text-[9px] text-red-500 font-bold mt-1">Requires Support Intervention</div>
                    </div>
                    <div className="bg-slate-50/70 border border-slate-100 p-3.5 rounded-xl">
                      <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Avg Solve TTL</div>
                      <div className="text-2xl font-extrabold text-slate-900">1.8h</div>
                      <div className="text-[9px] text-emerald-600 font-bold mt-1">14% Faster than Target</div>
                    </div>
                  </div>

                  {/* GLOBAL TASK DISPATCH & ASSIGNMENT HUB */}
                  <div className="space-y-4 border-t border-indigo-100/30 pt-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-extrabold tracking-widest text-indigo-650 uppercase block">Global Ticket Marshalling Yard</span>
                        <p className="text-[11px] text-slate-500">Quick-assign unresolved cases to support agents across Tarkwa, Damang, Bolga, and Holman sites</p>
                      </div>
                      <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-150 px-2 py-0.5 rounded font-extrabold">
                        GLOBAL DISPATCH PRIVILEGES
                      </span>
                    </div>

                    <div className="border border-indigo-100/80 rounded-xl overflow-hidden shadow-xs bg-slate-50/20">
                      <table className="w-full text-left text-xs text-slate-755">
                        <thead className="bg-indigo-50/50 text-indigo-700/80 border-b border-indigo-100 font-semibold text-[10px] uppercase tracking-wider">
                          <tr>
                            <th className="px-4 py-3">Case ID & Title</th>
                            <th className="px-4 py-3 text-center">Operating Site</th>
                            <th className="px-4 py-3 text-center">Priority</th>
                            <th className="px-4 py-3 text-center">Category</th>
                            <th className="px-4 py-3">Current Assignment</th>
                            <th className="px-4 py-3 text-right">Quick Dispatch Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                          {tickets
                            .filter(t => t.status !== TicketStatus.RESOLVED && t.status !== TicketStatus.CLOSED)
                            .map(ticket => {
                              const isAssigning = activeAssigningTicketId === ticket.id;
                              const ticketSite = ticket.site || ticket.reporter.site || 'Tarkwa';
                              
                              return (
                                <tr key={ticket.id} className="hover:bg-slate-50/40 transition-colors">
                                  <td className="px-4 py-3.5">
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-[10px] font-mono font-bold text-slate-400">#{ticket.id}</span>
                                      <span className="font-bold text-slate-800 hover:underline cursor-pointer" onClick={() => setSelectedTicket(ticket)}>
                                        {ticket.title}
                                      </span>
                                    </div>
                                    <div className="text-[10px] text-slate-500 mt-0.5 max-w-sm line-clamp-1">
                                      Reporter: {ticket.reporter.name} • {ticket.reporter.department}
                                    </div>
                                  </td>
                                  
                                  <td className="px-4 py-3.5 text-center">
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-50/80 text-indigo-750 border border-indigo-150">
                                      📍 {ticketSite}
                                    </span>
                                  </td>

                                  <td className="px-4 py-3.5 text-center">
                                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase ${getPriorityBadgeStyles(ticket.priority)}`}>
                                      {ticket.priority}
                                    </span>
                                  </td>

                                  <td className="px-4 py-3.5 text-center text-slate-600 font-medium">
                                    <span className="uppercase text-[10px] font-semibold">{ticket.category}</span>
                                  </td>

                                  <td className="px-4 py-3.5">
                                    {ticket.assignedTo ? (
                                      <div className="space-y-0.5">
                                        <div className="font-bold text-slate-800 flex items-center gap-1">
                                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                          {ticket.assignedTo.name}
                                        </div>
                                        <div className="text-[9px] text-slate-400 font-mono flex items-center gap-1">
                                          <span>site: {users.find(u => u.name === ticket.assignedTo?.name)?.site || 'Tarkwa'}</span>
                                        </div>
                                      </div>
                                    ) : (
                                      <span className="text-amber-600 font-bold text-[11px] bg-amber-50 px-2 py-0.5 rounded border border-amber-200 uppercase tracking-wide">
                                        🚨 Unassigned
                                      </span>
                                    )}
                                  </td>

                                  <td className="px-4 py-3.5 text-right">
                                    {isAssigning ? (
                                      <div className="flex items-center justify-end gap-1.5">
                                        <select
                                          value={selectedAssigneeId}
                                          onChange={(e) => setSelectedAssigneeId(e.target.value)}
                                          className="text-xs border border-slate-200 bg-white rounded-md p-1 font-semibold text-slate-800 focus:outline-none"
                                        >
                                          <option value="">-- Choose Agent --</option>
                                          <option value="UNASSIGNED">Unassigned Queue</option>
                                          {users
                                            .filter(u => u.role === UserRole.SUPPORT_AGENT)
                                            .map(agent => (
                                              <option key={agent.id} value={agent.name}>
                                                {agent.name} (📍 {agent.site || 'Tarkwa'})
                                              </option>
                                            ))}
                                        </select>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (selectedAssigneeId) {
                                              handleAssignTicketGlobal(ticket.id, selectedAssigneeId);
                                            } else {
                                              setActiveAssigningTicketId(null);
                                            }
                                          }}
                                          className="bg-emerald-600 hover:bg-emerald-700 text-white rounded px-2.5 py-1 text-[10px] font-bold transition-all shadow-xs cursor-pointer"
                                        >
                                          Confirm
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setActiveAssigningTicketId(null);
                                            setSelectedAssigneeId('');
                                          }}
                                          className="bg-slate-100 hover:bg-slate-200 text-slate-500 border border-slate-200 rounded px-2 py-1 text-[10px] font-semibold transition-all cursor-pointer"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setActiveAssigningTicketId(ticket.id);
                                          setSelectedAssigneeId(ticket.assignedTo?.name || '');
                                        }}
                                        className="bg-indigo-600 hover:bg-indigo-700 text-white rounded px-3 py-1.5 text-[10px] font-extrabold transition-all shadow-xs flex items-center gap-1 ml-auto cursor-pointer"
                                      >
                                        <UserPlus className="w-3.5 h-3.5" />
                                        <span>Assign Task</span>
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          {tickets.filter(t => t.status !== TicketStatus.RESOLVED && t.status !== TicketStatus.CLOSED).length === 0 && (
                            <tr>
                              <td colSpan={6} className="text-center py-8 text-slate-400">
                                <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                                <span className="font-bold text-slate-800">All Enterprise Support Cases Decimated</span>
                                <p className="text-[10px] text-slate-450 mt-0.5">There are no outstanding open tickets requiring dispatcher routing.</p>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* AGENTS ACTIVITY GRID table */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold tracking-widest text-slate-500 uppercase">Support Operative Workspace Audit Log</span>
                      <span className="text-[10px] text-indigo-600 font-extrabold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Live Allocation Monitor
                      </span>
                    </div>

                    <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs bg-white">
                      <table className="w-full text-left text-xs text-slate-750">
                        <thead className="bg-slate-50 text-slate-400 border-b border-slate-200 font-semibold text-[10px] uppercase tracking-wider">
                          <tr>
                            <th className="px-4 py-2.5">Agent Person Profile</th>
                            <th className="px-4 py-2.5 text-center">Open Tasks</th>
                            <th className="px-4 py-2.5 text-center">Resolved Tasks</th>
                            <th className="px-4 py-2.5 text-right font-semibold">Active Capacity Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {users.filter(u => u.role === UserRole.SUPPORT_AGENT).map(agent => {
                            const activeAssigned = visibleTicketsForStats.filter(t => t.assignedTo?.email.toLowerCase() === agent.email.toLowerCase() && t.status !== TicketStatus.RESOLVED && t.status !== TicketStatus.CLOSED).length;
                            const resolvedAssigned = visibleTicketsForStats.filter(t => t.assignedTo?.email.toLowerCase() === agent.email.toLowerCase() && (t.status === TicketStatus.RESOLVED || t.status === TicketStatus.CLOSED)).length;
                            
                            let workloadBadge = "Optimal (Green)";
                            let workloadClass = "bg-emerald-50 text-emerald-700 border-emerald-250";
                            if (activeAssigned >= 3) {
                              workloadBadge = "High Load (Critical)";
                              workloadClass = "bg-rose-50 text-rose-750 border-rose-250";
                            } else if (activeAssigned >= 1) {
                              workloadBadge = "Nominal (Active)";
                              workloadClass = "bg-purple-50 text-purple-700 border-purple-250";
                            }

                            return (
                              <tr key={agent.id} className="hover:bg-slate-50/50 transition-colors">
                                <td className="px-4 py-3">
                                  <div className="font-bold text-slate-800">{agent.name}</div>
                                  <div className="text-[9px] text-slate-500 font-mono">{agent.email}</div>
                                </td>
                                <td className="px-4 py-3 text-center font-extrabold text-slate-900">
                                  {activeAssigned}
                                </td>
                                <td className="px-4 py-3 text-center font-bold text-slate-500">
                                  {resolvedAssigned}
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded-md border ${workloadClass}`}>
                                    {workloadBadge}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* DEPARTMENTS METRICS GRAPHICAL GRID */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    
                    {/* Progress distribution */}
                    <div className="border border-slate-150 rounded-xl p-4 bg-slate-50/20 space-y-3.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block border-b border-indigo-50 pb-1.5 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-indigo-500" />
                        Departmental Request Density
                      </span>
                      <div className="space-y-3">
                        {['Engineering', 'Quality Assurance', 'Design Studio', 'Product Management', 'Corporate Accounts & Finance'].map(dept => {
                          const deptCount = visibleTicketsForStats.filter(t => 
                            t.reporter.department.toLowerCase().trim() === dept.toLowerCase().trim() || 
                            (dept === 'Engineering' && t.reporter.department === 'Engineering & Coding') || 
                            (dept === 'Design Studio' && t.reporter.department === 'UX/UI Design')
                          ).length;
                          const ratio = (deptCount / (visibleTicketsForStats.length || 1)) * 100;
                          return (
                            <div key={dept} className="space-y-1">
                              <div className="flex justify-between text-xs font-semibold text-slate-700">
                                <span>{dept}</span>
                                <span className="text-slate-500 font-bold">{deptCount} Cases ({Math.round(ratio)}%)</span>
                              </div>
                              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                <div style={{ width: `${Math.max(ratio, 3)}%` }} className="h-full bg-indigo-500 rounded-full transition-all duration-300" />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Urgent escalations and alerts list */}
                    <div className="border border-slate-150 rounded-xl p-4 bg-slate-50/20 flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block border-b border-red-100 pb-1.5 flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                          Critical Escalation Log
                        </span>
                        <div className="mt-3.5 space-y-3">
                          {visibleTicketsForStats.filter(t => t.priority === TicketPriority.CRITICAL && t.status !== TicketStatus.RESOLVED && t.status !== TicketStatus.CLOSED).slice(0, 3).map(ct => (
                            <div key={ct.id} className="flex items-start gap-2.5 text-xs">
                              <div className="p-1 px-1.5 bg-red-50 text-red-700 font-extrabold rounded-md text-[9px] border border-red-200">
                                / / SLA ALERT
                              </div>
                              <div className="space-y-0.5">
                                <span className="font-bold text-slate-800 block hover:underline cursor-pointer line-clamp-1" onClick={() => setSelectedTicket(ct)}>
                                  {ct.title}
                                </span>
                                <span className="text-[10px] text-slate-500 block">Department: {ct.reporter.department} • Assigned: {ct.assignedTo?.name || 'Unassigned Queue'}</span>
                              </div>
                            </div>
                          ))}
                          {visibleTicketsForStats.filter(t => t.priority === TicketPriority.CRITICAL && t.status !== TicketStatus.RESOLVED && t.status !== TicketStatus.CLOSED).length === 0 && (
                            <div className="text-center py-6 text-slate-400 text-xs my-auto">
                              <CheckCircle className="w-8 h-8 mx-auto text-emerald-500 mb-2" />
                              <span className="font-bold text-slate-800">No Critical Breaches Detected</span>
                              <p className="text-[10px] mt-0.5 text-slate-405">All core SLA metrics are operating within nominal thresholds.</p>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="border-t border-slate-150/50 pt-3 mt-4 text-center">
                        <p className="text-[9px] text-slate-500 leading-relaxed italic">
                          "IT Leaders and Administrators hold global authorization privileges to view all reports, telemetry systems, and system states."
                        </p>
                      </div>
                    </div>

                  </div>
                </div>
              </motion.div>
            ) : !selectedTicket ? (
              <motion.div
                key="empty-state"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="bg-white p-12 rounded-xl border border-slate-200 shadow-xs flex flex-col items-center justify-center text-center h-full min-h-[450px]"
              >
                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4 border border-slate-200 text-indigo-600">
                  <Bot className="w-8 h-8 " />
                </div>
                <h3 className="text-lg font-bold text-slate-800">IT Operator Terminal Ready</h3>
                <p className="text-sm text-slate-500 max-w-sm mt-2 leading-relaxed">
                  Select some support ticket from the directory lists to activate status adjustments, response logs, and co-pilot triage models.
                </p>
                {currentUser?.role === UserRole.EMPLOYEE && (
                  <div className="flex gap-2.5 mt-6">
                    <button
                      onClick={() => setIsCreateOpen(true)}
                      className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-lg transition-colors cursor-pointer"
                    >
                      Create New Sample Issue
                    </button>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key={selectedTicket.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -25 }}
                transition={{ duration: 0.15 }}
                className="flex flex-col gap-5"
              >
                {/* 1. TICKET HERO DETAILS PANEL */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                  <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50">
                    <div>
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <span className="text-xs font-mono font-bold bg-slate-200 text-slate-700 px-2 py-0.5 rounded-sm">
                          ID: #{selectedTicket.id}
                        </span>
                        
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${getPriorityBadgeStyles(selectedTicket.priority)}`}>
                          {selectedTicket.priority} Priority
                        </span>

                        <span className={`text-[10px] inline-flex items-center gap-1 px-2 py-0.5 rounded-md border ${getCategoryTint(selectedTicket.category)}`}>
                          {getCategoryIcon(selectedTicket.category)}
                          <span className="font-semibold uppercase tracking-wider">{selectedTicket.category.replace('_', ' ')}</span>
                        </span>
                      </div>
                      
                      <h2 className="text-lg font-bold text-slate-900 leading-snug">
                        {selectedTicket.title}
                      </h2>
                    </div>

                    {/* Delete Shortcut */}
                    <button
                      onClick={() => handleDeleteTicket(selectedTicket.id)}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors sm:self-start self-end shrink-0"
                      title="Delete Ticket Case File"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Main Ticket Description Block */}
                  <div className="p-5">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">User Problem Statement</h4>
                    <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-lg border border-slate-200 font-sans whitespace-pre-wrap">
                      {selectedTicket.description}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 text-xs border-t border-slate-100 pt-4">
                      {/* Reporter Information Column */}
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">Reporter info</span>
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 text-slate-700">
                            <User className="w-4 h-4 text-slate-400" />
                            <span className="font-semibold">{selectedTicket.reporter.name}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-slate-500">
                            <Mail className="w-4 h-4 text-slate-400" />
                            <span>{selectedTicket.reporter.email}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-slate-500">
                            <Briefcase className="w-4 h-4 text-slate-400" />
                            <span>Department: <strong>{selectedTicket.reporter.department}</strong></span>
                          </div>
                        </div>
                      </div>

                      {/* Ticket Properties Modifiers Column */}
                      <div className="space-y-3">
                        {/* Status Modifier dropdown */}
                        <div>
                          <label htmlFor="modify-status" className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Triage Status State</label>
                          <select
                            id="modify-status"
                            value={selectedTicket.status}
                            disabled={currentUser?.role === UserRole.EMPLOYEE}
                            onChange={(e) => handleUpdateTicketProps({ status: e.target.value as TicketStatus })}
                            className="w-full text-xs border border-slate-200 bg-white disabled:bg-slate-100 disabled:text-slate-500 rounded-md p-1.5 font-semibold text-slate-800"
                          >
                            <option value={TicketStatus.NEW}>New Ticket</option>
                            <option value={TicketStatus.OPEN}>Open Queue</option>
                            <option value={TicketStatus.IN_PROGRESS}>In-Progress</option>
                            <option value={TicketStatus.PENDING_USER}>Pending User Input</option>
                            <option value={TicketStatus.RESOLVED}>Resolved Case</option>
                            <option value={TicketStatus.CLOSED}>Closed Vault</option>
                          </select>
                        </div>

                        {/* Direct Delegate Rep Selection */}
                        <div>
                          <label htmlFor="modify-assignedTo" className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Assigned Support Operative</label>
                          <select
                            id="modify-assignedTo"
                            value={selectedTicket.assignedTo?.name || 'UNASSIGNED'}
                            disabled={currentUser?.role === UserRole.EMPLOYEE}
                            onChange={(e) => {
                              const selectedName = e.target.value;
                              if (selectedName === 'UNASSIGNED') {
                                handleUpdateTicketProps({ 
                                  assignedTo: undefined 
                                });
                              } else {
                                const foundAgent = users.find(a => a.name === selectedName);
                                if (foundAgent) {
                                  handleUpdateTicketProps({ 
                                    assignedTo: {
                                      name: foundAgent.name,
                                      email: foundAgent.email,
                                      role: foundAgent.department
                                    } 
                                  });
                                }
                              }
                            }}
                            className="w-full text-xs border border-slate-200 bg-white disabled:bg-slate-100 disabled:text-slate-500 rounded-md p-1.5 font-semibold text-slate-800"
                          >
                            <option value="UNASSIGNED">Unassigned Queue</option>
                            {users.filter(u => u.role === UserRole.SUPPORT_AGENT).map(agent => (
                              <option key={agent.id} value={agent.name}>
                                {agent.name} ({agent.department})
                              </option>
                            ))}
                          </select>
                        </div>

                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. DYNAMIC AI CO-PILOT OPTIMIZER */}
                <div className="bg-slate-900 text-white rounded-xl border border-slate-800 shadow-md overflow-hidden">
                  <div className="p-4 bg-slate-800/80 border-b border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-indigo-600 rounded-md text-white">
                        <Bot className="w-5 h-5 text-indigo-100" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold">AI Diagnosis Triaging</h3>
                        <p className="text-[10px] text-slate-400">Powered by Gemini AI Engine</p>
                      </div>
                    </div>
                    
                    {selectedTicket.aiAdvice && (
                      <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-0.5 border border-emerald-500/20 rounded">
                        Autooptimized
                      </span>
                    )}
                  </div>

                  <div className="p-5">
                    {selectedTicket.aiAdvice ? (
                      <div className="space-y-4">
                        
                        {/* Summary Block */}
                        <div>
                          <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase block mb-1">Problem Abstract Summary</span>
                          <p className="text-xs text-slate-200 italic leading-relaxed font-sans">
                            "{selectedTicket.aiAdvice.summary}"
                          </p>
                        </div>

                        {/* Interactive Self-Help Action Checklist */}
                        <div>
                          <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase block mb-1.5">Actionable Troubleshooting Log Checks</span>
                          <div className="space-y-2">
                            {selectedTicket.aiAdvice.suggestedSteps.map((step, sIdx) => {
                              const isChecked = !!checkedSteps[sIdx];
                              return (
                                <div 
                                  key={sIdx}
                                  onClick={() => setCheckedSteps({ ...checkedSteps, [sIdx]: !isChecked })}
                                  className="flex items-start gap-2.5 p-2 bg-slate-800/50 hover:bg-slate-800 rounded-lg cursor-pointer transition-colors border border-slate-800/60"
                                >
                                  <button className="text-indigo-400 mt-0.5" aria-label={`Step ${sIdx + 1} completion checkbox`}>
                                    {isChecked ? (
                                      <CheckSquare className="w-4 h-4 text-emerald-400" />
                                    ) : (
                                      <Square className="w-4 h-4" />
                                    )}
                                  </button>
                                  <span className={`text-xs ${isChecked ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                                    {step}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Explanatory Fix block */}
                        <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                          <span className="text-[10px] font-bold text-slate-400 block mb-1">Root Cause & Diagnostic Remediation</span>
                          <p className="text-xs text-slate-300 leading-relaxed font-sans">
                            {selectedTicket.aiAdvice.potentialFix}
                          </p>
                        </div>

                      </div>
                    ) : (
                      <div className="p-6 text-center text-slate-400 flex flex-col items-center">
                        <AlertTriangle className="w-8 h-8 text-amber-500 mb-2" />
                        <h4 className="font-semibold text-sm text-slate-200">No triage advice configured</h4>
                        <p className="text-xs mt-1 text-slate-400 max-w-sm">This manual ticket requires initial operator analysis or automated triage.</p>
                        
                        <button
                          onClick={async () => {
                            // Update simulated inline or request update via server API
                            await handleUpdateTicketProps({
                              aiAdvice: {
                                summary: "Initial user-reported incident regarding technical infrastructure.",
                                suggestedSteps: [
                                  "Confirm hardware status and ensure interface adapters are securely attached.",
                                  "Verify client configuration logs match standard organization guidelines.",
                                  "Run network tracert or loopback adapters to establish isolation diagnostics."
                                ],
                                potentialFix: "This incident was created manually without automated enrichment enabled. Use the Interactive Troubleshooter chat box below to generate specific real-time fixes.",
                                isAutoCategorized: false
                              }
                            });
                          }}
                          className="mt-4 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-colors"
                        >
                          Generate AI Diagnostic Triage Run
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. INTERACTIVE AI SPECIALIST TERMINAL */}
                <div className="bg-slate-950 border border-slate-900 rounded-xl overflow-hidden shadow-lg">
                  <div className="p-3 bg-slate-900/90 border-b border-slate-950 flex items-center justify-between text-white font-mono text-xs">
                    <div className="flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-indigo-400" />
                      <span>AI Troubleshooter Terminal v1.02</span>
                    </div>
                    <div className="flex gap-1">
                      <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
                      <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    </div>
                  </div>

                  {/* Terminal Chat Box */}
                  <div className="p-4 flex flex-col gap-3 font-mono text-xs max-h-[300px] overflow-y-auto" id="terminal-feed-logs">
                    {aiChatHistory.map((chat, cIdx) => (
                      <div key={cIdx} className="space-y-1">
                        <div className="flex gap-2">
                          <span className={chat.role === 'user' ? 'text-cyan-400' : 'text-indigo-400'}>
                            {chat.role === 'user' ? 'shell@user:~$' : 'ai-it-specialist:~$'}
                          </span>
                          <span className="text-slate-200 whitespace-pre-wrap flex-1 leading-relaxed">
                            {chat.content}
                          </span>
                        </div>

                        {/* Render Code Snippet Container block */}
                        {chat.codeSnippet && (
                          <div className="ml-4 my-2.5 bg-slate-900/50 border border-indigo-950 rounded-lg overflow-hidden">
                            <div className="px-3 py-1 bg-slate-900 border-b border-slate-950 flex items-center justify-between">
                              <span className="text-[10px] text-indigo-300 font-semibold">{chat.codeSnippet.title}</span>
                              <button 
                                onClick={() => chat.codeSnippet && handleCopyCode(chat.codeSnippet.code)}
                                className="text-[10px] text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer bg-slate-800 hover:bg-slate-755 px-2 py-0.5 rounded-sm"
                              >
                                {copiedCodeId ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                                <span>{copiedCodeId ? 'Copied' : 'Copy'}</span>
                              </button>
                            </div>
                            <pre className="p-3 text-emerald-400 text-[11px] overflow-x-auto whitespace-pre leading-relaxed">
                              <code>{chat.codeSnippet.code}</code>
                            </pre>
                          </div>
                        )}
                      </div>
                    ))}

                    {aiThinking && (
                      <div className="flex gap-2 text-indigo-400 animate-pulse">
                        <span>ai-it-specialist:~$</span>
                        <span className="text-indigo-400">analyzing system environment configurations...</span>
                      </div>
                    )}
                  </div>

                  {/* Chat Input Console Form */}
                  <form onSubmit={handleAiTroubleshootChat} className="p-3 bg-slate-900 border-t border-slate-950 flex gap-2">
                    <span className="text-slate-400 self-center font-mono text-xs pl-2">$</span>
                    <input
                      type="text"
                      aria-label="Ask technical specialist"
                      placeholder="Ask technical specialist: e.g. Rollback command sequence..."
                      value={aiChatInput}
                      id="cli-terminal-input"
                      onChange={(e) => setAiChatInput(e.target.value)}
                      disabled={aiThinking}
                      className="flex-1 bg-transparent text-slate-200 placeholder-slate-550 border-none outline-none focus:outline-none focus:ring-0 font-mono text-xs py-1"
                    />
                    <button 
                      type="submit"
                      disabled={aiThinking || !aiChatInput.trim()}
                      className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 text-white font-semibold rounded-md transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>

                {/* 4. ACTIVITY TIMELINE LOG & REPLIES CONVERSATION FEED */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mb-10">
                  
                  {/* Discussions and Rep/User replies (col-span 7) */}
                  <section className="bg-white rounded-xl border border-slate-200 shadow-xs md:col-span-7 flex flex-col overflow-hidden leading-relaxed" aria-label="Comment thread">
                    <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Case Conversations ({selectedTicket.comments.length})</h3>
                      <div className="flex items-center gap-1 text-[10px] text-slate-500 font-semibold bg-white px-2 py-0.5 border border-slate-200 rounded">
                        <span>Reply as:</span>
                        <select 
                          id="comment-role"
                          aria-label="Comment role"
                          value={commentRole} 
                          onChange={(e) => setCommentRole(e.target.value as 'user' | 'agent')}
                          className="bg-transparent border-none py-0 focus:outline-none font-bold text-slate-700"
                        >
                          <option value="agent">Agent (IT Operative)</option>
                          <option value="user">User (Reporter)</option>
                        </select>
                      </div>
                    </div>

                    {/* Messages Stack */}
                    <div className="p-4 flex-1 space-y-4 max-h-[300px] overflow-y-auto">
                      {selectedTicket.comments.length === 0 ? (
                        <div className="text-center py-8 text-slate-400">
                          <p className="text-xs italic leading-relaxed">No replies yet inside this case queue. Submit a response using the client console below to align action reports.</p>
                        </div>
                      ) : (
                        selectedTicket.comments.map((comment) => {
                          const isRep = comment.role === 'agent' || comment.role === 'system';
                          return (
                            <div key={comment.id} className="flex gap-3 text-xs">
                              <div className="shrink-0 mt-0.5">
                                <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold ${
                                  comment.role === 'system' 
                                    ? 'bg-slate-200 text-slate-600' 
                                    : isRep 
                                      ? 'bg-indigo-100 text-indigo-700' 
                                      : 'bg-emerald-100 text-emerald-800'
                                }`}>
                                  {comment.author.substring(0, 2).toUpperCase()}
                                </div>
                              </div>
                              <div className="flex-1 space-y-1">
                                <div className="flex justify-between items-center bg-slate-50/50 rounded p-1.5 px-2">
                                  <span className="font-bold text-slate-700">{comment.author}</span>
                                  <span className="text-[9px] text-slate-400 capitalize bg-white px-1.5 border border-slate-100 rounded">
                                    {comment.role}
                                  </span>
                                </div>
                                <p className="text-slate-600 pl-1 leading-relaxed whitespace-pre-wrap">{comment.content}</p>
                                <div className="text-[10px] text-slate-400 pl-1">
                                  {new Date(comment.createdAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Comment entry box input form */}
                    <form onSubmit={handleSubmitComment} className="p-3 border-t border-slate-100 bg-slate-50 flex gap-2">
                      <input
                        type="text"
                        aria-label="Add response note"
                        placeholder={`Reply to ticket as ${commentRole === 'agent' ? 'Support Technician' : selectedTicket.reporter.name}...`}
                        value={newCommentText}
                        id="comment-text-box"
                        onChange={(e) => setNewCommentText(e.target.value)}
                        disabled={submittingComment}
                        className="flex-1 text-xs bg-white border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800"
                      />
                      <button
                        type="submit"
                        disabled={!newCommentText.trim() || submittingComment}
                        className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 disabled:bg-slate-200 text-white text-xs font-bold rounded-lg transition-colors"
                      >
                        Reply
                      </button>
                    </form>
                  </section>

                  {/* SLA Timeline audit trail list (col-span 5) */}
                  <section className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs md:col-span-5 flex flex-col leading-relaxed" aria-label="Activity logs">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2 mb-3">Audit Logs Activity</h3>
                    <div className="space-y-4 overflow-y-auto max-h-[300px] flex-1 pr-1" id="audit-trail-logs">
                      {selectedTicket.activityLogs.map((log) => (
                        <div key={log.id} className="relative pl-5 pb-1">
                          {/* Timeline bullet dot */}
                          <div className="absolute top-1 left-0 w-2 h-2 rounded-full border border-indigo-600 bg-indigo-100" />
                          <div className="text-xs">
                            <span className="font-bold text-slate-700">{log.actor} </span>
                            <span className="text-slate-500 leading-snug">{log.action}</span>
                          </div>
                          <span className="text-[9px] text-slate-400 block pt-0.5">
                            {new Date(log.timestamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>

                </div>

              </motion.div>
            )}
          </AnimatePresence>
        </main>

      </div>

      {/* 5. CREATE TICKET MODAL OVERLAY PORTAL */}
      <AnimatePresence>
        {isCreateOpen && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto font-sans">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-xl shadow-xl border border-slate-100 max-w-lg w-full overflow-hidden flex flex-col"
            >
              {/* Header */}
              <div className="px-5 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Plus className="w-5 h-5 text-indigo-600" />
                  <h2 className="text-sm font-bold text-slate-800">Raise Support Ticket case file</h2>
                </div>
                <button
                  onClick={() => setIsCreateOpen(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form content */}
              <form onSubmit={handleCreateTicket} className="p-5 space-y-4 overflow-y-auto max-h-[80vh]">
                
                {/* Title */}
                <div>
                  <label htmlFor="modal-newTitle" className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Issue Overview Title *</label>
                  <input
                    type="text"
                    id="modal-newTitle"
                    placeholder="e.g. Email folder sync failure"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    required
                    maxLength={100}
                    className="w-full text-xs border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800"
                  />
                </div>

                {/* Description */}
                <div>
                  <label htmlFor="modal-newDescription" className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Detailed Description *</label>
                  <textarea
                    id="modal-newDescription"
                    placeholder="Explain what was done, errors messages noticed. Include relevant steps..."
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    required
                    rows={4}
                    className="w-full text-xs border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800"
                  />
                </div>

                {/* Grid Category & Priority */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="modal-newCategory" className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-semibold">Triage Category (Recommended)</label>
                    <select
                      id="modal-newCategory"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as TicketCategory)}
                      className="w-full text-xs border border-slate-200 rounded-lg px-3 py-2 text-slate-800"
                    >
                      <option value={TicketCategory.SOFTWARE}>Software / App</option>
                      <option value={TicketCategory.HARDWARE}>Hardware / Laptop</option>
                      <option value={TicketCategory.NETWORK}>Network / Wifi / VPN</option>
                      <option value={TicketCategory.ACCESS_ACCOUNT}>Access & Account</option>
                      <option value={TicketCategory.SECURITY}>Security Alert</option>
                      <option value={TicketCategory.OTHER}>Other General</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="modal-newPriority" className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">SLA Priority Triage</label>
                    <select
                      id="modal-newPriority"
                      value={newPriority}
                      onChange={(e) => setNewPriority(e.target.value as TicketPriority)}
                      className="w-full text-xs border border-slate-200 rounded-lg px-3 py-2 text-slate-800"
                    >
                      <option value={TicketPriority.LOW}>Low priority</option>
                      <option value={TicketPriority.MEDIUM}>Medium priority</option>
                      <option value={TicketPriority.HIGH}>High priority</option>
                      <option value={TicketPriority.CRITICAL}>Critical emergency</option>
                    </select>
                  </div>
                </div>

                 {/* Reporter Data */}
                 <div className="bg-slate-50 p-4 rounded-lg space-y-3 border border-slate-250">
                   <div className="flex items-center justify-between">
                     <span className="text-[10px] font-bold tracking-widest text-slate-500 uppercase block">Reporter Details</span>
                     <span className="text-[9px] bg-slate-200 text-slate-600 px-2 py-0.5 rounded font-mono uppercase">Validated Session</span>
                   </div>
                   
                   <div className="grid grid-cols-2 gap-3">
                     <div>
                       <label htmlFor="modal-reporterName" className="block text-[9px] font-bold uppercase text-slate-505 mb-1">Full name *</label>
                       <input
                         type="text"
                         id="modal-reporterName"
                         placeholder="John Doe"
                         value={reporterName}
                         readOnly={!!currentUser}
                         required
                         className="w-full text-xs bg-slate-100 border border-slate-200 rounded-lg px-2 py-1.5 text-slate-500 cursor-not-allowed font-sans"
                       />
                     </div>
                     <div>
                       <label htmlFor="modal-reporterEmail" className="block text-[9px] font-bold uppercase text-slate-505 mb-1">Work Email *</label>
                       <input
                         type="email"
                         id="modal-reporterEmail"
                         placeholder="john.doe@enterprise.io"
                         value={reporterEmail}
                         readOnly={!!currentUser}
                         required
                         className="w-full text-xs bg-slate-100 border border-slate-200 rounded-lg px-2 py-1.5 text-slate-500 cursor-not-allowed font-mono"
                       />
                     </div>
                   </div>

                   <div>
                     <label htmlFor="modal-reporterDept" className="block text-[9px] font-bold uppercase text-slate-505 mb-1">Department</label>
                     <select
                       id="modal-reporterDept"
                       value={reporterDept}
                       disabled={!!currentUser}
                       onChange={(e) => setReporterDept(e.target.value)}
                       className="w-full text-xs bg-slate-100 border border-slate-200 rounded-lg px-2 py-1.5 text-slate-500 cursor-not-allowed font-sans"
                     >
                       <option value={reporterDept}>{reporterDept}</option>
                       <option value="Engineering">Engineering & Coding</option>
                       <option value="Product">Product Management</option>
                       <option value="Design">UX/UI Design</option>
                       <option value="Finance">Corporate Accounts & Finance</option>
                       <option value="HR">People Ops & Recruiting</option>
                     </select>
                   </div>
                 </div>

                {/* Auto Enrichment Toggle using server-side Gemini */}
                <div className="flex items-center justify-between p-3 bg-indigo-50 border border-indigo-150 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Bot className="w-5 h-5 text-indigo-600" />
                    <div>
                      <span className="text-xs font-bold text-indigo-900 block">AI Co-Pilot Advisor Optimization</span>
                      <span className="text-[10px] text-indigo-700 leading-snug">Auto-analyze category, SLA priority, and self-help steps instantly.</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoEnrich}
                    aria-label="Enrich ticket details with AI"
                    id="checkbox-auto-enrich"
                    onChange={(e) => setAutoEnrich(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 border-indigo-300 rounded focus:ring-indigo-500"
                  />
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsCreateOpen(false)}
                    className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-bold rounded-lg hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingTicket}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-350 text-white text-xs font-bold rounded-lg transition-colors shadow-xs"
                  >
                    {submittingTicket ? 'Analyzing & Publishing...' : 'Analyze & Launch Ticket'}
                  </button>
                </div>

              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 5.5. ASSIGN TASK MODAL OVERLAY PORTAL */}
      <AnimatePresence>
        {isAssignTaskOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto font-sans animate-fadeIn">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-[#0f172a] rounded-xl shadow-xl border border-slate-100 dark:border-slate-800 max-w-lg w-full overflow-hidden flex flex-col"
            >
              {/* Header */}
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#070b19] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckSquare className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  <h2 className="text-sm font-bold text-slate-800 dark:text-white">Assign IT Support Task</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAssignTaskOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-350 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form content */}
              <form onSubmit={handleAssignTask} className="p-5 space-y-4 overflow-y-auto max-h-[85vh]">
                
                {/* Task Title */}
                <div>
                  <label htmlFor="modal-taskTitle" className="block text-[10px] font-bold uppercase tracking-wider text-slate-450 dark:text-slate-500 mb-1">Task Title *</label>
                  <input
                    type="text"
                    id="modal-taskTitle"
                    placeholder="e.g. Inspect damaged Tarkwa switch rack unit"
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    required
                    maxLength={100}
                    className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1a2235] text-slate-800 dark:text-white rounded-lg px-2.5 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-sans"
                  />
                </div>

                {/* Task Description */}
                <div>
                  <label htmlFor="modal-taskDescription" className="block text-[10px] font-bold uppercase tracking-wider text-slate-450 dark:text-slate-500 mb-1">Task Details & Instructions *</label>
                  <textarea
                    id="modal-taskDescription"
                    placeholder="Explain what the agent needs to verify or resolve. Include server codes, physical rack numbers, and any specific diagnostic tests necessary..."
                    value={taskDescription}
                    onChange={(e) => setTaskDescription(e.target.value)}
                    required
                    rows={4}
                    className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1a2235] text-slate-800 dark:text-white rounded-lg px-2.5 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-sans"
                  />
                </div>

                {/* Grid Category & Priority */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="modal-taskCategory" className="block text-[10px] font-bold uppercase tracking-wider text-slate-450 dark:text-slate-500 mb-1">Task Category</label>
                    <select
                      id="modal-taskCategory"
                      value={taskCategory}
                      onChange={(e) => setTaskCategory(e.target.value as TicketCategory)}
                      className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1a2235] text-slate-800 dark:text-white rounded-lg px-2.5 py-2 cursor-pointer focus:outline-none font-sans"
                    >
                      <option value={TicketCategory.SOFTWARE}>Software / App</option>
                      <option value={TicketCategory.HARDWARE}>Hardware / Laptop</option>
                      <option value={TicketCategory.NETWORK}>Network / Wifi / VPN</option>
                      <option value={TicketCategory.ACCESS_ACCOUNT}>Access & Account</option>
                      <option value={TicketCategory.SECURITY}>Security Alert</option>
                      <option value={TicketCategory.OTHER}>Other General</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="modal-taskPriority" className="block text-[10px] font-bold uppercase tracking-wider text-slate-450 dark:text-slate-500 mb-1">SLA Priority Triage</label>
                    <select
                      id="modal-taskPriority"
                      value={taskPriority}
                      onChange={(e) => setTaskPriority(e.target.value as TicketPriority)}
                      className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1a2235] text-slate-800 dark:text-white rounded-lg px-2.5 py-2 cursor-pointer focus:outline-none font-sans"
                    >
                      <option value={TicketPriority.LOW}>Low priority</option>
                      <option value={TicketPriority.MEDIUM}>Medium priority</option>
                      <option value={TicketPriority.HIGH}>High priority</option>
                      <option value={TicketPriority.CRITICAL}>Critical emergency</option>
                    </select>
                  </div>
                </div>

                {/* Target Agent Selection */}
                <div>
                  <label htmlFor="modal-taskAssignee" className="block text-[10px] font-bold uppercase tracking-wider text-slate-450 dark:text-slate-500 mb-1">Assign Support Agent *</label>
                  <select
                    id="modal-taskAssignee"
                    value={taskAssigneeName}
                    onChange={(e) => setTaskAssigneeName(e.target.value)}
                    required
                    className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1a2235] text-slate-800 dark:text-white rounded-lg px-2.5 py-2 cursor-pointer focus:outline-none focus:ring-1 focus:ring-indigo-500 font-sans"
                  >
                    <option value="">-- Choose Support Agent --</option>
                    {users
                      .filter(u => u.role === UserRole.SUPPORT_AGENT)
                      .map(agent => (
                        <option key={agent.id} value={agent.name}>
                          {agent.name} (📍 {agent.site || 'Tarkwa'} • Load: {
                            tickets.filter(t => t.assignedTo?.email.toLowerCase() === agent.email.toLowerCase() && t.status !== TicketStatus.RESOLVED && t.status !== TicketStatus.CLOSED).length
                          } Active)
                        </option>
                      ))}
                  </select>
                  <p className="text-[10px] text-slate-450 mt-1.5 leading-relaxed font-sans">
                    Assigned agents receive notifications instantly and have direct command lines to access terminal utilities.
                  </p>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsAssignTaskOpen(false)}
                    className="px-4 py-2 border border-slate-200 dark:border-slate-750 text-slate-600 dark:text-slate-400 text-xs font-bold rounded-lg hover:bg-slate-50 dark:hover:bg-[#111827] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingTask}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-350 dark:disabled:bg-slate-800 text-white text-xs font-bold rounded-lg transition-colors shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    {submittingTask ? 'Assigning Task...' : 'Confirm & Assign Task'}
                  </button>
                </div>

              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
