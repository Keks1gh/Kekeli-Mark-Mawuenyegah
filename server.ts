import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { TicketStatus, TicketPriority, TicketCategory, Ticket, UserRole, UserAccount } from './src/types';

dotenv.config();

const app = express();
const PORT = 3000;
const DATA_DIR = path.join(process.cwd(), 'data');
const TICKETS_FILE = path.join(DATA_DIR, 'tickets.json');

// Ensure database directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Generate an ID helper
const generateId = () => Math.random().toString(36).substring(2, 11);

// Initialize Gemini Client safely
const geminiApiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (geminiApiKey) {
  try {
    ai = new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log('Gemini AI Client successfully initialized.');
  } catch (error) {
    console.error('Error instantiating GoogleGenAI:', error);
  }
} else {
  console.warn('GEMINI_API_KEY is not defined. AI features will run in sandbox fallback mode.');
}

// Initial default tickets to populate the dashboard on first load
const INITIAL_TICKETS: Ticket[] = [
  {
    id: 'tkt-f83h2',
    title: 'VPN Connection fails with TLS Handshake Timeout',
    description: 'Unable to connect to the US-East server gateway. The client software halts during the "TLS handshake" process and displays error SEC_ERROR_TIMEOUT after 60 seconds of waiting. This is blocking remote access to production staging environments.',
    status: TicketStatus.OPEN,
    priority: TicketPriority.HIGH,
    category: TicketCategory.NETWORK,
    reporter: {
      name: 'Jane Doe',
      email: 'jane.doe@enterprise.io',
      department: 'Engineering'
    },
    assignedTo: {
      name: 'Sarah Jenkins',
      email: 'sarah.j@it.enterprise.io',
      role: 'Network Operations Lead'
    },
    createdAt: new Date(Date.now() - 3600000 * 48).toISOString(), // 2 days ago
    updatedAt: new Date(Date.now() - 3600000 * 24).toISOString(), // 1 day ago
    comments: [
      {
        id: 'c1',
        author: 'Jane Doe',
        role: 'user',
        content: 'I already tried reinstalling the Tunnelblick client but the problem persists on both home Wi-Fi and mobile hotspots.',
        createdAt: new Date(Date.now() - 3600000 * 47).toISOString()
      },
      {
        id: 'c2',
        author: 'Sarah Jenkins',
        role: 'agent',
        content: 'Hi Jane, we observed a routing table conflict on the US-East DNS node earlier. I have cleared the cache and reprovisioned the gateway. Could you try flushing your local DNS cache and connecting again?',
        createdAt: new Date(Date.now() - 3600000 * 24).toISOString()
      }
    ],
    activityLogs: [
      {
        id: 'l1',
        actor: 'Jane Doe',
        action: 'Created this ticket',
        timestamp: new Date(Date.now() - 3600000 * 48).toISOString()
      },
      {
        id: 'l2',
        actor: 'System',
        action: 'Assigned to Sarah Jenkins (Network Operations)',
        timestamp: new Date(Date.now() - 3600000 * 48).toISOString()
      },
      {
        id: 'l3',
        actor: 'Sarah Jenkins',
        action: 'Updated status from NEW to OPEN',
        timestamp: new Date(Date.now() - 3600000 * 24).toISOString()
      }
    ],
    aiAdvice: {
      summary: 'Failure to establish TLS handshake with US-East gateway indicating timeout routing error or security handshake protocol mismatch on local network client.',
      suggestedSteps: [
        'Flush local DNS cache and switch VPN protocol from UDP port 1194 to TCP port 443 to bypass potential ISP limits.',
        'Validate security certificates installed in VPN client keychain are up-to-date and not expired.',
        'Temp-disable local firewall/antivirus software to check for transport security interference.'
      ],
      potentialFix: 'Routing issues within your ISP configuration or out-of-date security configurations might inhibit high-port UDP VPN traffic. Switching the Tunnelblick profile to a TCP gateway configuration commonly bypasses cellular/residential transport blocks.',
      isAutoCategorized: true
    }
  },
  {
    id: 'tkt-kl34y',
    title: 'Blue Screen of Death (BSOD) after latest system update',
    description: 'Following the mandatory Windows update installed yesterday afternoon, my system crashes to a blue screen (BSOD) with error code SYSTEM_SERVICE_EXCEPTION (dxgkrnl.sys). It triggers roughly 10 minutes after booting, regardless of active software.',
    status: TicketStatus.IN_PROGRESS,
    priority: TicketPriority.CRITICAL,
    category: TicketCategory.HARDWARE,
    reporter: {
      name: 'Mark Chen',
      email: 'mark.chen@enterprise.io',
      department: 'DevOps'
    },
    assignedTo: {
      name: 'John Miller',
      email: 'john.m@it.enterprise.io',
      role: 'Desktop Support Technician'
    },
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString(), // 12 hrs ago
    updatedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    comments: [
      {
        id: 'c3',
        author: 'John Miller',
        role: 'agent',
        content: 'This crash points to the integrated graphics card driver conflicting with the security patch. I am looking up the correct rollback build numbers.',
        createdAt: new Date(Date.now() - 3600000 * 8).toISOString()
      }
    ],
    activityLogs: [
      {
        id: 'l4',
        actor: 'Mark Chen',
        action: 'Created this ticket',
        timestamp: new Date(Date.now() - 3600000 * 12).toISOString()
      },
      {
        id: 'l5',
        actor: 'System',
        action: 'Classified priority as CRITICAL due to BSOD impact',
        timestamp: new Date(Date.now() - 3600000 * 12).toISOString()
      },
      {
        id: 'l6',
        actor: 'John Miller',
        action: 'Assigned to self and set state to IN_PROGRESS',
        timestamp: new Date(Date.now() - 3600000 * 6).toISOString()
      }
    ],
    aiAdvice: {
      summary: 'System Service Exception crash involving graphics runtime driver (dxgkrnl.sys) occurring within regular cycles of standard startup.',
      suggestedSteps: [
        'Boot System in safe mode and use Device Manager to uninstall graphics drivers.',
        'Install direct driver builds from the manufacturer page bypassing standard Windows Update cache.',
        'Run SFC /scannow command in administrator command prompt to rectify disk-level corruption.'
      ],
      potentialFix: 'A graphic-subsystem kernel crash (dxgkrnl.sys) usually results from system update drivers failing to load correctly under updated kernel boundaries. Rolling back to standard OEM components fixes the conflict.',
      isAutoCategorized: true
    }
  },
  {
    id: 'tkt-v67r1',
    title: 'Figma Pro Team access authorization request',
    description: 'I need to be added to the Enterprise Figma team so I can collaborate on the dynamic UI mockups/designs for the main product redesign. My manager approved the seat allocation.',
    status: TicketStatus.RESOLVED,
    priority: TicketPriority.LOW,
    category: TicketCategory.ACCESS_ACCOUNT,
    reporter: {
      name: 'Arthur Pendelton',
      email: 'arthur.p@enterprise.io',
      department: 'Design'
    },
    assignedTo: {
      name: 'John Miller',
      email: 'john.m@it.enterprise.io',
      role: 'IT Administrator'
    },
    createdAt: new Date(Date.now() - 3600000 * 72).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    comments: [
      {
        id: 'c4',
        author: 'John Miller',
        role: 'system',
        content: 'License allocated. Arthur has been joined to group Figma-Enterprise-Design-Collaborators.',
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
      }
    ],
    activityLogs: [
      {
        id: 'l7',
        actor: 'Arthur Pendelton',
        action: 'Submitted licensing request',
        timestamp: new Date(Date.now() - 3600000 * 72).toISOString()
      },
      {
        id: 'l8',
        actor: 'John Miller',
        action: 'Approved ticket and completed user association and closed ticket',
        timestamp: new Date(Date.now() - 3600000 * 2).toISOString()
      }
    ]
  }
];

// Helper to load tickets
const loadTickets = (): Ticket[] => {
  if (!fs.existsSync(TICKETS_FILE)) {
    fs.writeFileSync(TICKETS_FILE, JSON.stringify(INITIAL_TICKETS, null, 2), 'utf-8');
    return INITIAL_TICKETS;
  }
  try {
    const raw = fs.readFileSync(TICKETS_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (error) {
    console.error('Failed reading tickets JSON, restoring defaults.', error);
    return INITIAL_TICKETS;
  }
};

// Helper to write tickets
const saveTickets = (tickets: Ticket[]) => {
  try {
    fs.writeFileSync(TICKETS_FILE, JSON.stringify(tickets, null, 2), 'utf-8');
  } catch (error) {
    console.error('Failed writing tickets JSON database.', error);
  }
};

const USERS_FILE = path.join(DATA_DIR, 'users.json');

const INITIAL_USERS: UserAccount[] = [
  {
    id: 'usr-admin-dummy',
    name: 'Dummy Admin',
    username: 'dummy_admin',
    email: 'dummy.admin@enterprise.io',
    role: UserRole.ADMIN,
    department: 'IT Security & Administration',
    site: 'Tarkwa'
  },
  {
    id: 'usr-manager-dummy',
    name: 'Dummy IT Manager',
    username: 'dummy_manager',
    email: 'dummy.manager@enterprise.io',
    role: UserRole.IT_MANAGER,
    department: 'IT Services Management',
    site: 'Tarkwa'
  },
  {
    id: 'usr-agent-dummy',
    name: 'Dummy Support Agent',
    username: 'dummy_agent',
    email: 'dummy.agent@enterprise.io',
    role: UserRole.SUPPORT_AGENT,
    department: 'L2 Service Desk',
    site: 'Tarkwa'
  },
  {
    id: 'usr-employee-dummy',
    name: 'Dummy Employee',
    username: 'dummy_employee',
    email: 'dummy.employee@enterprise.io',
    role: UserRole.EMPLOYEE,
    department: 'Human Resources',
    site: 'Tarkwa'
  },
  {
    id: 'usr-1',
    name: 'Alex Mercer',
    username: 'alex_mercer',
    email: 'alex.mercer@admin.enterprise.io',
    role: UserRole.ADMIN,
    department: 'IT Security & DevOps',
    site: 'Tarkwa'
  },
  {
    id: 'usr-2',
    name: 'Sarah Jenkins',
    username: 'sarah_j',
    email: 'sarah.j@it.enterprise.io',
    role: UserRole.IT_MANAGER,
    department: 'IT Infrastructure Management',
    site: 'Tarkwa'
  },
  {
    id: 'usr-3',
    name: 'John Miller',
    username: 'john_m',
    email: 'john.m@it.enterprise.io',
    role: UserRole.SUPPORT_AGENT,
    department: 'Technical Operations',
    site: 'Tarkwa'
  },
  {
    id: 'usr-4',
    name: 'David Croft',
    username: 'david_c',
    email: 'david.c@it.enterprise.io',
    role: UserRole.SUPPORT_AGENT,
    department: 'Cloud Authorization & Access',
    site: 'Tarkwa'
  },
  {
    id: 'usr-5',
    name: 'Jane Doe',
    username: 'jane_doe',
    email: 'jane.doe@enterprise.io',
    role: UserRole.EMPLOYEE,
    department: 'Engineering',
    site: 'Tarkwa'
  },
  {
    id: 'usr-6',
    name: 'Mark Chen',
    username: 'mark_chen',
    email: 'mark.chen@enterprise.io',
    role: UserRole.EMPLOYEE,
    department: 'Quality Assurance',
    site: 'Tarkwa'
  },
  {
    id: 'usr-7',
    name: 'Arthur Pendelton',
    username: 'arthur_p',
    email: 'arthur.p@enterprise.io',
    role: UserRole.EMPLOYEE,
    department: 'Design Studio',
    site: 'Tarkwa'
  }
];

const loadUsers = (): UserAccount[] => {
  if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(USERS_FILE, JSON.stringify(INITIAL_USERS, null, 2), 'utf-8');
    return INITIAL_USERS;
  }
  try {
    const raw = fs.readFileSync(USERS_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as UserAccount[];
    
    let modified = false;
    const migration = parsed.map(u => {
      const updated = { ...u };
      if (!updated.username) {
        updated.username = u.email ? u.email.split('@')[0] : `user_${u.id}`;
        modified = true;
      }
      if (!updated.site) {
        updated.site = 'Tarkwa';
        modified = true;
      }
      return updated;
    });

    if (modified) {
      fs.writeFileSync(USERS_FILE, JSON.stringify(migration, null, 2), 'utf-8');
    }
    return migration;
  } catch (error) {
    console.error('Failed reading users JSON, resorting to default seed.', error);
    return INITIAL_USERS;
  }
};

const saveUsers = (users: UserAccount[]) => {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf-8');
  } catch (error) {
    console.error('Failed writing users JSON database.', error);
  }
};

// Express Middlewares
app.use(express.json());

// Users CRUD Endpoints
app.get('/api/users', (req, res) => {
  const users = loadUsers();
  res.json(users);
});

app.post('/api/users', (req, res) => {
  try {
    const { name, username, email, role, department } = req.body;
    if (!name || (!username && !email) || !role) {
      return res.status(400).json({ error: 'Name, username, and role are required parameters.' });
    }

    const users = loadUsers();
    
    const finalUsername = (username || email.split('@')[0]).trim().replace(/\s+/g, '_');
    const finalEmail = (email || `${finalUsername}@enterprise.io`).toLowerCase();

    // Prevent duplicate emails
    if (users.some(u => u.email.toLowerCase() === finalEmail)) {
      return res.status(400).json({ error: 'User with this email already exists in the system.' });
    }

    const newUser: UserAccount = {
      id: `usr-${generateId()}`,
      name,
      username: finalUsername,
      email: finalEmail,
      role: role as UserRole,
      department: department || 'General',
      site: req.body.site || 'Tarkwa',
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    saveUsers(users);
    res.status(201).json(newUser);
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Failed to create user.' });
  }
});

app.delete('/api/users/:id', (req, res) => {
  try {
    const users = loadUsers();
    const filtered = users.filter(u => u.id !== req.params.id);
    if (filtered.length === users.length) {
      return res.status(404).json({ error: 'User not found.' });
    }
    saveUsers(filtered);
    res.json({ success: true, message: 'User deleted successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete user.' });
  }
});

// Update user site
app.patch('/api/users/:id/site', (req, res) => {
  try {
    const { site } = req.body;
    if (!site) {
      return res.status(400).json({ error: 'Site is a required input parameter.' });
    }
    const users = loadUsers();
    const index = users.findIndex(u => u.id === req.params.id);
    if (index !== -1) {
      users[index].site = site;
      saveUsers(users);
      return res.json(users[index]);
    }
    res.status(404).json({ error: 'User not found in roster.' });
  } catch (error) {
    console.error('Error in PATCH /api/users/:id/site:', error);
    res.status(500).json({ error: 'Failed to update user site.' });
  }
});

// Full update user API
app.put('/api/users/:id', (req, res) => {
  try {
    const { name, username, role, site, department } = req.body;
    const users = loadUsers();
    const index = users.findIndex(u => u.id === req.params.id);
    if (index !== -1) {
      if (name) users[index].name = name;
      if (username) users[index].username = username.trim().replace(/\s+/g, '_');
      if (role) users[index].role = role;
      if (site) users[index].site = site;
      if (department) users[index].department = department;
      
      saveUsers(users);
      return res.json(users[index]);
    }
    res.status(404).json({ error: 'User not found.' });
  } catch (error) {
    console.error('Error in PUT /api/users/:id:', error);
    res.status(500).json({ error: 'Failed to update user.' });
  }
});

// User directory reset
app.post('/api/users/reset', (req, res) => {
  try {
    saveUsers(INITIAL_USERS);
    res.json({ success: true, message: 'User database reset.' });
  } catch (err) {
    console.error('Error resetting users:', err);
    res.status(500).json({ error: 'Failed' });
  }
});

// API Endpoints: Ticket CRUD
app.get('/api/tickets', (req, res) => {
  const tickets = loadTickets();
  res.json(tickets);
});

app.post('/api/tickets', async (req, res) => {
  try {
    const { title, description, category, priority, reporterName, reporterEmail, reporterDept, site, autoEnrich, assignedName, assignedEmail, assignedRole } = req.body;

    if (!title || !description || !reporterName || !reporterEmail) {
      return res.status(400).json({ error: 'Missing required parameters to construct ticket.' });
    }

    const tickets = loadTickets();
    const newId = `tkt-${generateId()}`;

    // Base ticket details
    const newTicket: Ticket = {
      id: newId,
      title,
      description,
      status: assignedName && assignedName !== 'UNASSIGNED' ? TicketStatus.OPEN : TicketStatus.NEW,
      priority: priority || TicketPriority.MEDIUM,
      category: category || TicketCategory.OTHER,
      reporter: {
        name: reporterName,
        email: reporterEmail,
        department: reporterDept || 'General',
        site: site || 'Tarkwa'
      },
      site: site || 'Tarkwa',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      comments: [],
      activityLogs: [
        {
          id: generateId(),
          actor: reporterName,
          action: 'Created this ticket',
          timestamp: new Date().toISOString()
        }
      ]
    };

    if (assignedName && assignedName !== 'UNASSIGNED') {
      newTicket.assignedTo = {
        name: assignedName,
        email: assignedEmail || 'agent@it.enterprise.io',
        role: assignedRole || 'Support Agent Portal'
      };
      newTicket.activityLogs.push({
        id: generateId(),
        actor: reporterName,
        action: `Assigned task directly to ${assignedName}`,
        timestamp: new Date().toISOString()
      });
    }

    // If "autoEnrich" is true and Gemini is available we call it to optimize categorization, priority, and guidelines
    if (autoEnrich) {
      if (ai) {
        try {
          const prompt = `You are a Senior IT Help Desk Lead. Analyze this new ticket and provide classification recommendations and actionable self-help fixes.
Ticket Title: ${title}
Ticket Description: ${description}

Analyze the details and respond only in valid JSON format. JSON schema should be exactly:
{
  "suggestedCategory": "SOFTWARE" | "HARDWARE" | "NETWORK" | "ACCESS_ACCOUNT" | "SECURITY" | "OTHER",
  "suggestedPriority": "LOW" | "MEDIUM" | "HIGH" | "CRITICAL",
  "aiSummary": "A concise, single-sentence summary of what is broken",
  "suggestedSteps": ["precise advice line 1", "precise advice line 2", "precise advice line 3"],
  "potentialFix": "Detailed, highly friendly troubleshooting description explaining why this commonly occurs and potential command scripts to run."
}
Only output the JSON. Do not include markdown code block formats (like \`\`\`json) of any kind outside of the raw text response. Just output plain valid JSON text.`;

          const response = await ai.models.generateContent({
            model: 'gemini-3.5-flash',
            contents: prompt,
            config: {
              responseMimeType: 'application/json'
            }
          });

          const responseText = response.text ? response.text.trim() : '';
          console.log("Raw Gemini Enrich Response:", responseText);

          let parsed;
          if (responseText) {
            // strip potential markdown codeblocks if model returned any regardless of rules
            const sanitizedText = responseText.replace(/^```json\s*/, '').replace(/```$/, '').trim();
            parsed = JSON.parse(sanitizedText);
          }

          if (parsed) {
            if (Object.values(TicketCategory).includes(parsed.suggestedCategory)) {
              newTicket.category = parsed.suggestedCategory;
            }
            if (Object.values(TicketPriority).includes(parsed.suggestedPriority)) {
              newTicket.priority = parsed.suggestedPriority;
            }
            
            newTicket.aiAdvice = {
              summary: parsed.aiSummary || 'Analyzed ticket and found recurring pattern.',
              suggestedSteps: parsed.suggestedSteps || ['Check physical cable connections.', 'Reboot local desktop device.', 'Reach out to your department coordinator.'],
              potentialFix: parsed.potentialFix || 'Standard resolution routines applies.',
              isAutoCategorized: true
            };

            newTicket.activityLogs.push({
              id: generateId(),
              actor: 'AI Co-Pilot',
              action: `Auto-categorized as ${newTicket.category}, Priority: ${newTicket.priority}. Initial self-help advice generated.`,
              timestamp: new Date().toISOString()
            });
          }
        } catch (enrichError) {
          console.error("Failed executing Gemini ticket enrichment:", enrichError);
          // Fallback log
          newTicket.activityLogs.push({
            id: generateId(),
            actor: 'System',
            action: 'Self-help analysis skipped: Service temporarily unavailable.',
            timestamp: new Date().toISOString()
          });
        }
      } else {
        // AI Sandbox Fallback when API key is missing
        const simulatedCategories = [TicketCategory.SOFTWARE, TicketCategory.NETWORK, TicketCategory.ACCESS_ACCOUNT];
        const randomCategory = simulatedCategories[Math.floor(Math.random() * simulatedCategories.length)];
        
        newTicket.category = randomCategory;
        newTicket.aiAdvice = {
          summary: `[DEMO MODE] Sandbox analysis of: "${title}"`,
          suggestedSteps: [
            'Please configure a real GEMINI_API_KEY in Settings > Secrets to enable production AI optimizations!',
            'Verify all connection wires, power supply indicator LEDs, and proxy configurations.',
            'Try launching the app in Private/Incognito browser mode to evade cookie lockups.'
          ],
          potentialFix: 'This is a sandbox simulation recommendation. In production, Gemini automatically reads ticket description, allocates tags, maps priority parameters, and yields instant terminal recipes.',
          isAutoCategorized: true
        };
        newTicket.activityLogs.push({
          id: generateId(),
          actor: 'AI Co-Pilot (Demo Mode)',
          action: 'Generated sandbox tips (configure GEMINI_API_KEY for true AI models).',
          timestamp: new Date().toISOString()
        });
      }
    }

    tickets.unshift(newTicket);
    saveTickets(tickets);
    res.status(201).json(newTicket);
  } catch (err: any) {
    console.error('Error creating ticket:', err);
    res.status(500).json({ error: 'Internal server error during ticket creation.' });
  }
});

// Resets current database state back to initial system defaults
app.post('/api/tickets/reset', (req, res) => {
  try {
    saveTickets(INITIAL_TICKETS);
    res.json({ success: true, message: 'Database reset successfully completed.' });
  } catch (err) {
    console.error('Failed to reset help desk database:', err);
    res.status(500).json({ error: 'DB reset failure.' });
  }
});

// Update standard properties of ticket
app.put('/api/tickets/:id', (req, res) => {
  try {
    const { status, priority, category, assignedName, assignedEmail, assignedRole } = req.body;
    const tickets = loadTickets();
    const ticketIndex = tickets.findIndex(t => t.id === req.params.id);

    if (ticketIndex === -1) {
      return res.status(404).json({ error: 'Ticket not found.' });
    }

    const ticket = tickets[ticketIndex];
    const changes: string[] = [];

    if (status && status !== ticket.status) {
      changes.push(`Status changed from ${ticket.status} to ${status}`);
      ticket.status = status as TicketStatus;
    }

    if (priority && priority !== ticket.priority) {
      changes.push(`Priority changed from ${ticket.priority} to ${priority}`);
      ticket.priority = priority as TicketPriority;
    }

    if (category && category !== ticket.category) {
      changes.push(`Category changed from ${ticket.category} to ${category}`);
      ticket.category = category as TicketCategory;
    }

    if (req.body.hasOwnProperty('assignedName')) {
      if (assignedName === 'UNASSIGNED' || !assignedName) {
        if (ticket.assignedTo) {
          changes.push('Ticket unassigned');
          ticket.assignedTo = undefined;
        }
      } else {
        const oldAssignee = ticket.assignedTo?.name || 'Unassigned';
        if (oldAssignee !== assignedName) {
          changes.push(`Assigned to agent ${assignedName}`);
          ticket.assignedTo = {
            name: assignedName,
            email: assignedEmail || 'agent@it.enterprise.io',
            role: assignedRole || 'General Support Technician'
          };
        }
      }
    }

    if (changes.length > 0) {
      ticket.updatedAt = new Date().toISOString();
      changes.forEach(change => {
        ticket.activityLogs.push({
          id: generateId(),
          actor: 'Operator',
          action: change,
          timestamp: new Date().toISOString()
        });
      });

      tickets[ticketIndex] = ticket;
      saveTickets(tickets);
    }

    res.json(ticket);
  } catch (error) {
    console.error('Error updating ticket:', error);
    res.status(500).json({ error: 'Failed to update ticket details.' });
  }
});

// Delete ticket
app.delete('/api/tickets/:id', (req, res) => {
  try {
    const tickets = loadTickets();
    const filtered = tickets.filter(t => t.id !== req.params.id);
    if (filtered.length === tickets.length) {
      return res.status(404).json({ error: 'Ticket not found to delete.' });
    }
    saveTickets(filtered);
    res.json({ success: true, message: 'Ticket successfully unlisted.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete ticket.' });
  }
});

// Add comment to a ticket (Conversations feed)
app.post('/api/tickets/:id/comments', (req, res) => {
  try {
    const { author, content, role } = req.body;
    if (!author || !content) {
      return res.status(400).json({ error: 'Author and content required to add support reply.' });
    }

    const tickets = loadTickets();
    const ticketIndex = tickets.findIndex(t => t.id === req.params.id);

    if (ticketIndex === -1) {
      return res.status(404).json({ error: 'Ticket not found.' });
    }

    const ticket = tickets[ticketIndex];
    const newComment = {
      id: `comment-${generateId()}`,
      author,
      role: role || 'user',
      content,
      createdAt: new Date().toISOString()
    };

    ticket.comments.push(newComment);
    ticket.updatedAt = new Date().toISOString();
    
    ticket.activityLogs.push({
      id: generateId(),
      actor: author,
      action: `Added a support comment: "${content.substring(0, 40)}${content.length > 40 ? '...' : ''}"`,
      timestamp: new Date().toISOString()
    });

    tickets[ticketIndex] = ticket;
    saveTickets(tickets);

    res.status(201).json(ticket);
  } catch (error) {
    console.error('Error post comments:', error);
    res.status(500).json({ error: 'Internal failure appending support comment.' });
  }
});

// API Endpoint: Interactive AI IT troubleshooter session
// Takes the issue context and a chat history to formulate dynamic support instructions
app.post('/api/gemini/troubleshoot', async (req, res) => {
  try {
    const { ticketTitle, ticketDescription, ticketCategory, history, message } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Missing chat prompt for AI IT Specialist.' });
    }

    if (!ai) {
      // Sandbox fallback response if GEMINI_API_KEY is not configured
      const responseText = `[DEMO MODE: Gemini integration is active but requires a GEMINI_API_KEY configured in Settings > Secrets to connect real models.]

Hello! As an automated IT support agent, I analyzed your issue regarding "${ticketTitle || 'Unknown Issue'}".

Here are typical troubleshooting steps to consider:
1. Try performing terminal diagnostic checks (e.g., test system networking using \`ping -c 4 1.1.1.1\` or check DNS resolutions via \`nslookup google.com\`).
2. If this is hardware-related, ensure power links are set and run native diagnostics at system bios startup.
3. Keep this chat history active to consult live steps! For full operational answers, please activate the Gemini API key.`;
      
      return res.json({
        content: responseText,
        codeSnippet: {
          title: "Network ping verify command",
          language: "bash",
          code: "ping -c 4 1.1.1.1\nnslookup enterprise.io"
        }
      });
    }

    // Prepare history messages in standard text format
    const formattedHistory = history ? history.map((h: any) => `${h.role === 'user' ? 'User' : 'IT System Assistant'}: ${h.content}`).join('\n') : '';

    const systemPrompt = `You are a legendary IT Specialist and Senior Support Engineer inside an enterprise technical help desk. 
Your goal is to troubleshoot issues step-by-step with users. You deliver crisp, concise, accurate technical instructions and avoid corporate fluff. 
Always recommend valid terminal commands (Unix, macOS, or Windows CMD), file configurations, or diagnostic tools where applicable.

Ticket context:
- Title: ${ticketTitle || 'Standard General Troubleshooting Query'}
- Category: ${ticketCategory || 'General IT Support'}
- Description: ${ticketDescription || 'Inquiry regarding user workstation or setup issues.'}`;

    const promptText = `Previous Conversation Status:
${formattedHistory}

Latest User Request: "${message}"

Respond with appropriate IT advice. If you recommend commands, try to return them inside markdown code blocks (e.g. \`\`\`bash or \`\`\`powershell) so they can be parsed by the client. Provide helpful step-by-step instructions. Keep your message punchy and highly technical yet understandable.`;

    const result = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: promptText,
      config: {
        systemInstruction: systemPrompt
      }
    });

    const aiResponseText = result.text || 'Understood. Let me look at additional logs. Please explain what device system you are using.';
    
    // Extract a code snippet if one is included, to present it beautifully to the IT team
    let codeSnippet = undefined;
    const blockMatch = aiResponseText.match(/```(\w+)\n([\s\S]*?)```/);
    if (blockMatch) {
      codeSnippet = {
        language: blockMatch[1] || 'bash',
        code: blockMatch[2].trim(),
        title: "Recommended command script"
      };
    }

    res.json({
      content: aiResponseText,
      codeSnippet
    });
  } catch (error: any) {
    console.error('Error during AI troubleshooting command:', error);
    res.status(500).json({ error: 'AI models failed to resolve command. Try again later.' });
  }
});

// Vite Middleware Configuration for Dev / SPA serving in Production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('Mounting development Vite middlewares.');
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('Serving compiled static client-side application directories.');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Support ticketing server active at: http://localhost:${PORT}`);
    console.log(`Port is hardcoded on 3000 to match external routing ingress layers.`);
  });
}

startServer();
