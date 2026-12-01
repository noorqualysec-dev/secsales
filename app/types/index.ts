// TypeScript interfaces matching the updated backend schema exactly

// ── Roles ──────────────────────────────────────────────────────────────────────
export type UserRole = "Admin" | "Manager" | "Sales-Rep";

// Common audit & lifecycle fields on all tables
export interface BaseAuditEntity {
  isActive: boolean;
  isDelete: boolean;
  createdBy?: User | string | null;
  updatedBy?: User | string | null;
  deletedBy?: User | string | null;
  createdAt: string;
  updatedAt: string;
}

// ── 1. Users ───────────────────────────────────────────────────────────────────
export interface User extends BaseAuditEntity {
  _id: string;
  id?: string;
  name: string;
  email: string;
  role: UserRole;
}

// ── 2. Contacts ────────────────────────────────────────────────────────────────
// Schema: name, email, callingCode, PhoneNumber, Designation, Description
export interface Contact extends BaseAuditEntity {
  _id: string;
  id?: string;
  name: string;
  email?: string;
  callingCode?: string;
  PhoneNumber?: string;
  phone?: string;
  Designation?: string;
  designation?: string;
  Description?: string;
  description?: string;
  AssociatedCompany?: Company | string | null;
  associatedCompany?: Company | string | null;
}

// ── 3. Company ─────────────────────────────────────────────────────────────────
// Schema: Name, Reagion, Country, Industry, EmployeeStrength, Description
export interface Company extends BaseAuditEntity {
  _id: string;
  id?: string;
  Name: string;
  name?: string;
  Reagion?: string;
  region?: string;
  Country?: string;
  country?: string;
  Industry?: string;
  industry?: string;
  EmployeeStrength?: string;
  employeeStrength?: string;
  Description?: string;
  description?: string;
}

// ── 4. Leads ───────────────────────────────────────────────────────────────────
// Schema: Title, Description, DsicoverySource, LeadType(InBound, OutBound), Stage, LeadContact(Id from contact table), LeadCompany, AssociatedContacts
export type LeadType = "InBound" | "OutBound";

export interface Lead extends BaseAuditEntity {
  _id: string;
  id?: string;
  Title: string;
  title?: string;
  Description?: string;
  description?: string;
  DsicoverySource?: string;
  discoverySource?: string;
  LeadType: LeadType;
  leadType?: LeadType;
  Stage: string;
  stage?: string;
  LeadContact?: Contact | string | null;
  leadContact?: Contact | string | null;
  LeadCompany?: Company | string | null;
  leadCompany?: Company | string | null;
  AssociatedContacts?: (Contact | string)[];
  associatedContacts?: (Contact | string)[];
  AssignedTo?: User | string | null;
  assignedTo?: User | string | null;
}

// ── 5. Tasks ───────────────────────────────────────────────────────────────────
// Schema: Title, Description, AssignedTo, AssociatedLeads, Priority, Status, DueDate
export type TaskPriority = "High" | "Medium" | "Low";
export type TaskStatus = "Pending" | "In Progress" | "Completed" | "Cancelled";

export interface Task extends BaseAuditEntity {
  _id: string;
  id?: string;
  Title: string;
  title?: string;
  Description?: string;
  description?: string;
  AssignedTo?: User | string | null;
  assignedTo?: User | string | null;
  AssociatedLeads?: Lead | string | null;
  associatedLeads?: Lead | string | null;
  Priority: TaskPriority;
  priority?: TaskPriority;
  Status: TaskStatus;
  status?: TaskStatus;
  DueDate?: string | null;
  dueDate?: string | null;
}

// ── 6. Calls ───────────────────────────────────────────────────────────────────
// Schema: Title, Description, AssignedTo, AssociatedLeads, Status, DateTime
export type CallStatus = "Scheduled" | "Completed" | "Missed" | "Cancelled";

export interface Call extends BaseAuditEntity {
  _id: string;
  id?: string;
  Title: string;
  title?: string;
  Description?: string;
  description?: string;
  AssignedTo?: User | string | null;
  assignedTo?: User | string | null;
  AssociatedLeads?: Lead | string | null;
  associatedLeads?: Lead | string | null;
  Status: CallStatus;
  status?: CallStatus;
  DateTime: string;
  dateTime?: string;
}

// ── 7. Meetings ────────────────────────────────────────────────────────────────
// Schema: Title, Description, AssignedTo, AssociatedLeads, Status, DateTime
export type MeetingStatus = "Scheduled" | "Completed" | "Cancelled";

export interface Meeting extends BaseAuditEntity {
  _id: string;
  id?: string;
  Title: string;
  title?: string;
  Description?: string;
  description?: string;
  AssignedTo?: User | string | null;
  assignedTo?: User | string | null;
  AssociatedLeads?: Lead | string | null;
  associatedLeads?: Lead | string | null;
  Status: MeetingStatus;
  status?: MeetingStatus;
  DateTime: string;
  dateTime?: string;
}

// ── 8. Proposal ────────────────────────────────────────────────────────────────
// Schema: Value, Curency, Scope(Open, Won, Lost), Terms&Conditions, Status(Active, Negotiated)
export type ProposalScope = "Open" | "Won" | "Lost";
export type ProposalStatus = "Active" | "Negotiated";

export interface Proposal extends BaseAuditEntity {
  _id: string;
  id?: string;
  Value: number;
  value?: number;
  Curency: string;
  currency?: string;
  Scope: ProposalScope;
  scope?: ProposalScope;
  TermsAndConditions?: string;
  "Terms&Conditions"?: string;
  termsAndConditions?: string;
  Status: ProposalStatus;
  status?: ProposalStatus;
  AssociatedLeads?: Lead | string | null;
  associatedLeads?: Lead | string | null;
  lead?: Lead | string | null;
}

// ── 9. Notes ───────────────────────────────────────────────────────────────────
// Schema: Title, Description, Type(all the above tables), Id(id of the above tables)
export type NoteType =
  | "tasks"
  | "calls"
  | "meetings"
  | "company"
  | "leads"
  | "contacts"
  | "proposal";

export interface Note extends BaseAuditEntity {
  _id: string;
  id?: string;
  Title: string;
  title?: string;
  Description?: string;
  description?: string;
  Type: NoteType;
  type?: NoteType;
  Id: string;
  targetId?: string;
}

// ── 10. Audit Log ──────────────────────────────────────────────────────────────
export interface AuditLogItem {
  _id: string;
  entityType: string;
  entityId: string;
  eventType: string;
  actorId?: string;
  actorName?: string;
  actorEmail?: string;
  actorRole?: string;
  ipAddress?: string;
  changes?: Array<{ field: string; before?: unknown; after?: unknown }>;
  note?: string;
  occurredAt: string;
}

// ── Dashboard Aggregated Stats ─────────────────────────────────────────────────
export interface DashboardStats {
  summary: {
    totalLeads: number;
    totalProposals: number;
    totalTasks: number;
    totalCalls: number;
    totalMeetings: number;
    totalCompanies: number;
    totalContacts: number;
    totalPipelineValue: number;
    totalWonValue: number;
  };
  leadsByStage: Record<string, number>;
  leadsByType: Record<string, number>;
  proposalsByScope: Record<string, { count: number; totalValue: number }>;
  tasksByStatus: Record<string, number>;
  callsByStatus: Record<string, number>;
  meetingsByStatus: Record<string, number>;
  recentLeads: Lead[];
  recentTasks: Task[];
  recentCalls: Call[];
  recentMeetings: Meeting[];
}

// API Response generic wrapper
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  count?: number;
  message?: string;
}

export interface NotificationItem {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type?: string;
  read: boolean;
  link?: string;
  createdAt: string;
}

export interface NotificationsResponse {
  success: boolean;
  data: NotificationItem[];
  unreadCount: number;
}

