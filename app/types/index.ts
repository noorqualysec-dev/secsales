// TypeScript interfaces matching backend MongoDB models exactly

export interface User {
  _id: string;
  id?: string;
  name: string;
  email: string;
  role: "admin" | "sales_rep" | "manager";
  isActive: boolean;
  createdAt?: string | number;
  updatedAt?: string | number;
}

export type LeadStatus =
  | "Lead Captured"
  | "Discovery Call Scheduled"
  | "Requirement Gathering"
  | "Proposal Sent"
  | "Negotiation";

export type LeadPipelineStatus =
  | "Lead Captured"
  | "Discovery Call Scheduled"
  | "Requirement Gathering"
  | "Proposal Sent"
  | "Negotiation";

export type LeadStatusBucket = LeadPipelineStatus | "Won" | "Lost";

export type LeadSource =
  | "website"
  | "email_marketing"
  | "linkedin"
  | "referral"
  | "events"
  | "recurring"
  | "partnership"
  | "offline_source"
  | "other";

export type LeadRegion =
  | "India"
  | "Middle-East"
  | "Europe"
  | "Africa"
  | "North-America"
  | "SouthEast-Asia"
  | "Australia"
  | "South-America";

export type LeadOutcome = "open" | "won" | "lost" | "cancelled";

export interface TimelineEvent {
  event: string;
  status?: string;
  previousStatus?: string;
  outcome?: LeadOutcome;
  remark?: string;
  reason?: string;
  performedBy: User | string;
  timestamp: string;
}

export interface LeadContact {
  id: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  email: string;
  phone?: string;
  phoneCountryCode?: string;
  designation?: string;
  department?: string;
  isPrimary?: boolean;
  isDecisionMaker?: boolean;
  isInfluencer?: boolean;
  isTechnicalContact?: boolean;
  isBillingContact?: boolean;
  linkedinUrl?: string;
  notes?: string;
  source?: string;
  addedAt: number;
  updatedAt: number;
  addedBy: string;
  lastContactedAt?: number;
  nextFollowUpAt?: number;
  contactStatus?: "active" | "inactive" | "unresponsive" | "left_company";
  preferredChannel?: "email" | "phone" | "whatsapp" | "linkedin";
  employmentStage?: "current" | "joining_soon" | "newly_joined";
  joinedOn?: number;
}

export interface CompanyInsights {
  hiringSignal?: string;
  recentTrigger?: string;
  nextOpportunity?: string;
  accountNotes?: string;
}

export interface Company {
  _id: string;
  name: string;
  region?: LeadRegion;
  country?: string;
  industry?: string;
  employeeStrength?: string;
  description?: string;
  createdBy?: User | string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Contact {
  _id: string;
  companyId?: string | Company;
  name: string;
  email: string;
  phoneCountryCode?: string;
  phone?: string;
  designation?: string;
  description?: string;
  isPrimary?: boolean;
  createdBy?: User | string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Lead {
  _id: string;
  title?: string;
  description?: string;
  discoverySource?: string;
  leadType?: "inbound" | "outbound";
  stage?: LeadStatus;
  companyId?: Company | string;
  primaryContactId?: Contact | string;
  stakeholderIds?: (Contact | string)[];

  firstName?: string;
  lastName?: string;
  email?: string;
  designation?: string;
  employeeStrength?: string;
  phone?: string;
  phoneCountryCode?: string;
  company?: string;
  country?: string;
  region?: LeadRegion;
  industry?: string;
  status: LeadStatus;
  outcome?: LeadOutcome;
  lostAtStatus?: LeadStatus;
  wonAtStatus?: LeadStatus;
  closedAt?: number;
  lostReason?: string;
  wonReason?: string;
  cancellationReason?: string;
  wasEverWon?: boolean;
  latestRemark?: string;
  source: LeadSource;
  assignedTo?: User | string;
  createdBy: User | string;
  timeline: TimelineEvent[];
  closingDate?: number;
  dealValue?: number;
  createdAt: string;
  updatedAt: string;
  contacts?: LeadContact[];
  companyInsights?: CompanyInsights;
}

export interface CompanySummary {
  key: string;
  name: string;
  industry?: string;
  country?: string;
  employeeStrength?: string;
  leadCount: number;
  memberCount: number;
  openOpportunities: number;
  lastUpdatedAt: number;
  owners: Array<{ _id: string; name: string }>;
}

export interface CompanyMember {
  contactId: string;
  leadId: string;
  fullName: string;
  firstName: string;
  lastName: string;
  email: string;
  designation?: string;
  department?: string;
  phone?: string;
  phoneCountryCode?: string;
  status?: string;
  source?: string;
  type: "lead" | "contact";
  preferredChannel?: string;
  employmentStage?: string;
  joinedOn?: number;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface CompanyDetails {
  key: string;
  name: string;
  industry?: string;
  country?: string;
  employeeStrength?: string;
  companyInsights?: CompanyInsights;
  leads: Lead[];
  members: CompanyMember[];
}

export type ProposalStatus = "active" | "revised";

export interface ProposalRevision {
  _id?: string;
  revisionNumber: number;
  value?: number;
  currency?: string;
  testingScope?: string[];
  scope?: string[];
  commercialTerms?: string;
  status?: "revised" | string;
  preparedBy?: User | string;
  createdAt?: string;
}

export interface Proposal {
  _id: string;
  lead?: Lead | string;
  leadId?: Lead | string;
  createdBy?: User | string;
  value?: number;
  currency?: string;
  testingScope?: string[];
  commercialTerms?: string;
  status: ProposalStatus;
  currentRevisionNumber?: number;
  revisions?: ProposalRevision[];
  createdAt: string;
  updatedAt: string;
}


export type TaskStatus =
  | "Pending"
  | "In Progress"
  | "Completed"
  | "Waiting on someone"
  | "On Hold"
  | "Cancelled"
  | "Deferred";

export type TaskPriority = "Low" | "Medium" | "High";

export type TaskSource = "self" | "admin" | "system";

export interface Task {
  id: string;
  subject: string;
  description?: string;
  dueDate: number;
  status: TaskStatus;
  priority: TaskPriority;
  assignedTo: string[];
  assignedBy?: string;
  createdBy: string;
  source: TaskSource;
  isRead?: boolean;
  leadId?: string | null;
  leadName?: string;
  company?: string;
  assignedToName?: string;
  assignedToNames?: string[];
  assignedToUsers?: Array<{ _id: string; name?: string; email?: string; role?: User["role"] }>;
  assignedByName?: string;
  createdByName?: string;
  completedAt?: number | null;
  completedBy?: string | null;
  completionRemark?: string | null;
  createdAt: number;
  updatedAt: number;
}

export type MeetingStatus =
  | "Scheduled"
  | "Pending"
  | "In Progress"
  | "Completed"
  | "On Hold"
  | "Cancelled";

export interface Meeting {
  _id?: string;
  id?: string;
  subject?: string;
  title?: string;
  description?: string;
  agenda?: string;
  location?: string;
  meetingMode?: "google_meet" | "zoom" | "phone" | "in_person" | "other";
  startTime?: number | string;
  endTime?: number | string;
  from?: number | string;
  to?: number | string;
  status?: MeetingStatus;
  leadId?: string;
  leadName?: string;
  company?: string;
  meetLink?: string | null;
  googleEventLink?: string;
  assignedTo?: string;
  assignedToName?: string;
  createdBy?: string;
  attendees?: Array<{ email: string; name?: string; type?: "sales_rep" | "lead" | "external" }>;
}

// API response shape from backend
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  count?: number;
  message?: string;
}

export interface Notification {
  _id: string;
  type: string;
  title: string;
  message: string;
  leadId?: string;
  read: boolean;
  createdAt: number;
  readAt?: number | null;
}

export interface NotificationsResponse {
  success: boolean;
  count: number;
  unreadCount: number;
  data: Notification[];
  message?: string;
}

// Per-user aggregated performance stats (computed client-side)
export interface UserPerformanceStats {
  userId: string;
  totalLeads: number;
  openDeals: number;       // non-Won/Lost
  wonDeals: number;
  lostDeals: number;
  leadsByStatus: Record<LeadStatusBucket, number>;
  pipelineValue: number;   // sum of dealValue on open leads
  revenue: number;         // sum of dealValue on Won leads
  totalProposals: number;
  acceptedProposals: number;
  acceptanceRate: number;  // 0-100
  proposalValue: number;   // sum of value on Accepted proposals
}
