"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  User,
  Phone,
  Mail,
  Calendar,
  Layers,
  FileCheck,
  CheckSquare,
  PhoneCall,
  Video,
  Plus,
  StickyNote,
  Clock,
  Sparkles,
  ExternalLink,
  Edit2,
  Trash2,
  Users,
  Briefcase,
  Globe,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Tag,
  RefreshCw,
  XCircle,
  Check,
  DollarSign,
  UserPlus,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useLead,
  useUpdateLead,
  useLeadTimeline,
  LEADS_KEY,
  type LeadTimelineItem,
} from "@/app/hooks/useLeads";
import {
  useTasks,
  useCreateTask,
  useUpdateTask,
  useDeleteTask,
  useCalls,
  useCreateCall,
  useUpdateCall,
  useDeleteCall,
  useMeetings,
  useCreateMeeting,
  useUpdateMeeting,
  useDeleteMeeting,
  TASKS_KEY,
  CALLS_KEY,
  MEETINGS_KEY,
} from "@/app/hooks/useProductivity";
import {
  useProposals,
  useCreateProposal,
  useUpdateProposal,
  useDeleteProposal,
  PROPOSALS_KEY,
} from "@/app/hooks/useProposals";
import {
  useCreateContact,
  useUpdateContact,
  CONTACTS_KEY,
} from "@/app/hooks/useContacts";
import {
  useCreateCompany,
  useUpdateCompany,
  COMPANIES_KEY,
} from "@/app/hooks/useCompanies";
import { useActiveUsers } from "@/app/hooks/useAdmin";
import {
  UniversalModal,
  UniversalModalGrid,
  UniversalModalField,
} from "@/app/core/modal/UniversalModal";
import { EntityNotesModal } from "@/app/components/notes/EntityNotesModal";
import { LeadCreationWizardModal } from "@/app/components/leads/LeadCreationWizardModal";
import { COUNTRIES, CALLING_CODES } from "@/app/lib/geoData";
import type {
  Lead,
  Contact,
  Company,
  Task,
  Call,
  Meeting,
  Proposal,
  User as UserType,
  ProposalScope,
  ProposalStatus,
} from "@/app/types";

const STAGES = [
  "New",
  "Discovery Call Scheduled",
  "Requirement Gathering",
  "Proposal Sent",
  "Negotiation",
  "Won",
  "Lost",
];

const CURRENCIES = ["USD", "INR", "EUR", "GBP", "AED", "SGD", "CAD", "AUD"];

type NoteTargetType =
  | "tasks"
  | "calls"
  | "meetings"
  | "company"
  | "leads"
  | "contacts"
  | "proposal";

interface NoteTargetState {
  type: NoteTargetType;
  id: string;
  title: string;
}

export default function LeadDetailPage() {
  const params = useParams<{ id: string }>();
  const leadId = params.id;
  const qc = useQueryClient();

  // Primary Lead Query & Mutation
  const { data: leadData, isLoading, error, refetch: refetchLead } = useLead(leadId);
  const updateLead = useUpdateLead();

  // Timeline Touchpoint Query
  const { data: timelineData, isLoading: timelineLoading, refetch: refetchTimeline } =
    useLeadTimeline(leadId);

  // Users for assignees
  const { data: usersData } = useActiveUsers();
  const users: UserType[] = usersData?.data ?? [];

  // Related Entities Data Queries
  const { data: proposalsData } = useProposals({ leadId });
  const { data: tasksData } = useTasks();
  const { data: callsData } = useCalls({ leadId });
  const { data: meetingsData } = useMeetings({ leadId });

  // Entity Mutations
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const createCall = useCreateCall();
  const updateCall = useUpdateCall();
  const deleteCall = useDeleteCall();

  const createMeeting = useCreateMeeting();
  const updateMeeting = useUpdateMeeting();
  const deleteMeeting = useDeleteMeeting();

  const createProposal = useCreateProposal();
  const updateProposal = useUpdateProposal();
  const deleteProposal = useDeleteProposal();

  const createContact = useCreateContact();
  const updateContact = useUpdateContact();

  const createCompany = useCreateCompany();
  const updateCompany = useUpdateCompany();

  // Active Tab State in Right Section
  const [activeTab, setActiveTab] = useState<
    "timeline" | "tasks" | "activities" | "proposals"
  >("timeline");
  const [activitySubTab, setActivitySubTab] = useState<"calls" | "meetings">("calls");
  const [timelineFilter, setTimelineFilter] = useState<string>("all");

  // Dynamic Unified Notes Modal Target
  const [noteTarget, setNoteTarget] = useState<NoteTargetState | null>(null);

  // Edit Lead Wizard Modal State
  const [isEditLeadOpen, setIsEditLeadOpen] = useState(false);

  // Task In-Page Modal State
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskForm, setTaskForm] = useState({
    Title: "",
    Description: "",
    AssignedTo: "",
    Priority: "Medium" as "Low" | "Medium" | "High",
    Status: "Pending" as "Pending" | "In Progress" | "Completed" | "Cancelled",
    DueDate: "",
  });

  // Call In-Page Modal State
  const [callModalOpen, setCallModalOpen] = useState(false);
  const [editingCall, setEditingCall] = useState<Call | null>(null);
  const [callForm, setCallForm] = useState({
    Title: "",
    Description: "",
    AssignedTo: "",
    Status: "Scheduled" as "Scheduled" | "Completed" | "Missed" | "Cancelled",
    DateTime: "",
  });

  // Meeting In-Page Modal State
  const [meetingModalOpen, setMeetingModalOpen] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null);
  const [meetingForm, setMeetingForm] = useState({
    Title: "",
    Description: "",
    AssignedTo: "",
    Status: "Scheduled" as "Scheduled" | "Completed" | "Cancelled",
    DateTime: "",
  });

  // Proposal In-Page Modal State
  const [proposalModalOpen, setProposalModalOpen] = useState(false);
  const [editingProposal, setEditingProposal] = useState<Proposal | null>(null);
  const [proposalForm, setProposalForm] = useState({
    Value: 0,
    Curency: "USD",
    Scope: "Open" as ProposalScope,
    TermsAndConditions: "",
    Status: "Active" as ProposalStatus,
  });

  // Company In-Page Modal State
  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [companyForm, setCompanyForm] = useState({
    Name: "",
    Reagion: "North America",
    Country: "",
    Industry: "",
    EmployeeStrength: "11-50",
    Description: "",
  });

  // Contact In-Page Modal State (Primary Contact or Stakeholder)
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [contactModalMode, setContactModalMode] = useState<
    "edit-primary" | "add-stakeholder" | "edit-stakeholder"
  >("add-stakeholder");
  const [editingContactId, setEditingContactId] = useState<string | null>(null);
  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    callingCode: "+1",
    PhoneNumber: "",
    Designation: "",
    Description: "",
  });

  // Unpack Lead Data
  const lead: Lead | undefined = leadData?.data;
  const company: Company | undefined =
    typeof lead?.LeadCompany === "object" ? (lead.LeadCompany as Company) : undefined;
  const primaryContact: Contact | undefined =
    typeof lead?.LeadContact === "object" ? (lead.LeadContact as Contact) : undefined;
  const associatedContacts: Contact[] = useMemo(() => {
    if (!lead?.AssociatedContacts || !Array.isArray(lead.AssociatedContacts)) return [];
    return lead.AssociatedContacts.filter(
      (c): c is Contact => typeof c === "object" && c !== null
    );
  }, [lead?.AssociatedContacts]);

  // Related Sub-Collections
  const proposals: Proposal[] = proposalsData?.data ?? [];
  const allTasks: Task[] = tasksData?.data ?? [];
  const leadTasks = useMemo(() => {
    return allTasks.filter((t) => {
      const aid =
        typeof t.AssociatedLeads === "object" ? t.AssociatedLeads?._id : t.AssociatedLeads;
      return aid === leadId;
    });
  }, [allTasks, leadId]);
  const calls: Call[] = callsData?.data ?? [];
  const meetings: Meeting[] = meetingsData?.data ?? [];
  const timelineItems: LeadTimelineItem[] = timelineData?.data ?? [];

  // Filtered Timeline
  const filteredTimeline = useMemo(() => {
    if (timelineFilter === "all") return timelineItems;
    if (timelineFilter === "activities") {
      return timelineItems.filter((i) => i.category === "call" || i.category === "meeting");
    }
    return timelineItems.filter((i) => i.category === timelineFilter);
  }, [timelineItems, timelineFilter]);

  // Stage change handler
  const handleStageChange = async (newStage: string) => {
    if (!lead) return;
    try {
      await updateLead.mutateAsync({
        id: lead._id,
        data: { Stage: newStage as any },
      });
      void refetchTimeline();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to update stage");
    }
  };

  // Invalidate all related queries
  const refreshAll = () => {
    qc.invalidateQueries({ queryKey: LEADS_KEY });
    qc.invalidateQueries({ queryKey: TASKS_KEY });
    qc.invalidateQueries({ queryKey: CALLS_KEY });
    qc.invalidateQueries({ queryKey: MEETINGS_KEY });
    qc.invalidateQueries({ queryKey: PROPOSALS_KEY });
    qc.invalidateQueries({ queryKey: CONTACTS_KEY });
    qc.invalidateQueries({ queryKey: COMPANIES_KEY });
    void refetchLead();
    void refetchTimeline();
  };

  // Task Handlers
  const openCreateTask = () => {
    setEditingTask(null);
    setTaskForm({
      Title: "",
      Description: "",
      AssignedTo: users[0]?._id || "",
      Priority: "Medium",
      Status: "Pending",
      DueDate: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
    });
    setTaskModalOpen(true);
  };

  const openEditTask = (t: Task) => {
    setEditingTask(t);
    const assignedId =
      typeof t.AssignedTo === "object" && t.AssignedTo
        ? (t.AssignedTo as any)._id
        : String(t.AssignedTo || "");
    setTaskForm({
      Title: t.Title || t.title || "",
      Description: t.Description || t.description || "",
      AssignedTo: assignedId,
      Priority: (t.Priority || t.priority || "Medium") as any,
      Status: (t.Status || t.status || "Pending") as any,
      DueDate: t.DueDate ? new Date(t.DueDate).toISOString().slice(0, 10) : "",
    });
    setTaskModalOpen(true);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.Title.trim()) return;
    try {
      if (editingTask) {
        await updateTask.mutateAsync({
          id: editingTask._id,
          data: {
            ...taskForm,
            AssociatedLeads: leadId as any,
          },
        });
      } else {
        await createTask.mutateAsync({
          ...taskForm,
          AssociatedLeads: leadId as any,
        });
      }
      setTaskModalOpen(false);
      refreshAll();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to save task");
    }
  };

  const handleDeleteTask = async (id: string) => {
    if (!window.confirm("Delete this task?")) return;
    try {
      await deleteTask.mutateAsync(id);
      refreshAll();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to delete task");
    }
  };

  // Call Handlers
  const openCreateCall = () => {
    setEditingCall(null);
    setCallForm({
      Title: "",
      Description: "",
      AssignedTo: users[0]?._id || "",
      Status: "Scheduled",
      DateTime: new Date().toISOString().slice(0, 16),
    });
    setCallModalOpen(true);
  };

  const openEditCall = (c: Call) => {
    setEditingCall(c);
    const assignedId =
      typeof c.AssignedTo === "object" && c.AssignedTo
        ? (c.AssignedTo as any)._id
        : String(c.AssignedTo || "");
    setCallForm({
      Title: c.Title || c.title || "",
      Description: c.Description || c.description || "",
      AssignedTo: assignedId,
      Status: (c.Status || c.status || "Scheduled") as any,
      DateTime: c.DateTime
        ? new Date(c.DateTime).toISOString().slice(0, 16)
        : new Date().toISOString().slice(0, 16),
    });
    setCallModalOpen(true);
  };

  const handleSaveCall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!callForm.Title.trim()) return;
    try {
      if (editingCall) {
        await updateCall.mutateAsync({
          id: editingCall._id,
          data: {
            ...callForm,
            AssociatedLeads: leadId as any,
          },
        });
      } else {
        await createCall.mutateAsync({
          ...callForm,
          AssociatedLeads: leadId as any,
        });
      }
      setCallModalOpen(false);
      refreshAll();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to save call");
    }
  };

  const handleDeleteCall = async (id: string) => {
    if (!window.confirm("Delete this call record?")) return;
    try {
      await deleteCall.mutateAsync(id);
      refreshAll();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to delete call");
    }
  };

  // Meeting Handlers
  const openCreateMeeting = () => {
    setEditingMeeting(null);
    setMeetingForm({
      Title: "",
      Description: "",
      AssignedTo: users[0]?._id || "",
      Status: "Scheduled",
      DateTime: new Date().toISOString().slice(0, 16),
    });
    setMeetingModalOpen(true);
  };

  const openEditMeeting = (m: Meeting) => {
    setEditingMeeting(m);
    const assignedId =
      typeof m.AssignedTo === "object" && m.AssignedTo
        ? (m.AssignedTo as any)._id
        : String(m.AssignedTo || "");
    setMeetingForm({
      Title: m.Title || m.title || "",
      Description: m.Description || m.description || "",
      AssignedTo: assignedId,
      Status: (m.Status || m.status || "Scheduled") as any,
      DateTime: m.DateTime
        ? new Date(m.DateTime).toISOString().slice(0, 16)
        : new Date().toISOString().slice(0, 16),
    });
    setMeetingModalOpen(true);
  };

  const handleSaveMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetingForm.Title.trim()) return;
    try {
      if (editingMeeting) {
        await updateMeeting.mutateAsync({
          id: editingMeeting._id,
          data: {
            ...meetingForm,
            AssociatedLeads: leadId as any,
          },
        });
      } else {
        await createMeeting.mutateAsync({
          ...meetingForm,
          AssociatedLeads: leadId as any,
        });
      }
      setMeetingModalOpen(false);
      refreshAll();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to save meeting");
    }
  };

  const handleDeleteMeeting = async (id: string) => {
    if (!window.confirm("Delete this scheduled meeting?")) return;
    try {
      await deleteMeeting.mutateAsync(id);
      refreshAll();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to delete meeting");
    }
  };

  // Proposal Handlers
  const openCreateProposal = () => {
    setEditingProposal(null);
    setProposalForm({
      Value: 5000,
      Curency: "USD",
      Scope: "Open",
      TermsAndConditions: "Standard 30-day payment term upon milestone completion.",
      Status: "Active",
    });
    setProposalModalOpen(true);
  };

  const openEditProposal = (p: Proposal) => {
    setEditingProposal(p);
    setProposalForm({
      Value: p.Value ?? p.value ?? 0,
      Curency: p.Curency || p.currency || "USD",
      Scope: (p.Scope || p.scope || "Open") as any,
      TermsAndConditions:
        p.TermsAndConditions || (p as any)["Terms&Conditions"] || (p as any).termsAndConditions || "",
      Status: (p.Status || p.status || "Active") as any,
    });
    setProposalModalOpen(true);
  };

  const handleSaveProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingProposal) {
        await updateProposal.mutateAsync({
          id: editingProposal._id,
          data: {
            ...proposalForm,
            AssociatedLeads: leadId as any,
          },
        });
      } else {
        await createProposal.mutateAsync({
          ...proposalForm,
          AssociatedLeads: leadId as any,
        });
      }
      setProposalModalOpen(false);
      refreshAll();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to save proposal");
    }
  };

  const handleDeleteProposal = async (id: string) => {
    if (!window.confirm("Delete this commercial proposal?")) return;
    try {
      await deleteProposal.mutateAsync(id);
      refreshAll();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to delete proposal");
    }
  };

  // Company Handlers
  const openEditCompany = () => {
    if (company) {
      setCompanyForm({
        Name: company.Name || "",
        Reagion: company.Reagion || "North America",
        Country: company.Country || "",
        Industry: company.Industry || "",
        EmployeeStrength: company.EmployeeStrength || "11-50",
        Description: company.Description || "",
      });
    } else {
      setCompanyForm({
        Name: "",
        Reagion: "North America",
        Country: "",
        Industry: "",
        EmployeeStrength: "11-50",
        Description: "",
      });
    }
    setCompanyModalOpen(true);
  };

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyForm.Name.trim()) return;
    try {
      if (company && company._id) {
        await updateCompany.mutateAsync({
          id: company._id,
          data: companyForm,
        });
      } else {
        const res = await createCompany.mutateAsync(companyForm);
        const createdComp = res.data.data;
        if (createdComp?._id && lead) {
          await updateLead.mutateAsync({
            id: lead._id,
            data: { LeadCompany: createdComp._id as any },
          });
        }
      }
      setCompanyModalOpen(false);
      refreshAll();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to save company");
    }
  };

  // Contact Handlers
  const openEditPrimaryContact = () => {
    if (!primaryContact) return;
    setContactModalMode("edit-primary");
    setEditingContactId(primaryContact._id);
    setContactForm({
      name: primaryContact.name || "",
      email: primaryContact.email || "",
      callingCode: primaryContact.callingCode || "+1",
      PhoneNumber: primaryContact.PhoneNumber || primaryContact.phone || "",
      Designation: primaryContact.Designation || primaryContact.designation || "",
      Description: primaryContact.Description || primaryContact.description || "",
    });
    setContactModalOpen(true);
  };

  const openAddStakeholder = () => {
    setContactModalMode("add-stakeholder");
    setEditingContactId(null);
    setContactForm({
      name: "",
      email: "",
      callingCode: "+1",
      PhoneNumber: "",
      Designation: "",
      Description: "",
    });
    setContactModalOpen(true);
  };

  const openEditStakeholder = (c: Contact) => {
    setContactModalMode("edit-stakeholder");
    setEditingContactId(c._id);
    setContactForm({
      name: c.name || "",
      email: c.email || "",
      callingCode: c.callingCode || "+1",
      PhoneNumber: c.PhoneNumber || c.phone || "",
      Designation: c.Designation || c.designation || "",
      Description: c.Description || c.description || "",
    });
    setContactModalOpen(true);
  };

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim()) return;
    try {
      const companyId = company?._id || null;
      if (contactModalMode === "edit-primary" && editingContactId) {
        await updateContact.mutateAsync({
          id: editingContactId,
          data: {
            ...contactForm,
            AssociatedCompany: companyId as any,
          },
        });
      } else if (contactModalMode === "edit-stakeholder" && editingContactId) {
        await updateContact.mutateAsync({
          id: editingContactId,
          data: {
            ...contactForm,
            AssociatedCompany: companyId as any,
          },
        });
      } else {
        // Add new stakeholder contact and link to lead's AssociatedContacts
        const res = await createContact.mutateAsync({
          ...contactForm,
          AssociatedCompany: companyId as any,
        });
        const newContact = res.data.data;
        if (newContact?._id && lead) {
          const currentIds = (lead.AssociatedContacts || []).map((ac: any) =>
            typeof ac === "object" ? ac._id : ac
          );
          if (!currentIds.includes(newContact._id)) {
            await updateLead.mutateAsync({
              id: lead._id,
              data: {
                AssociatedContacts: [...currentIds, newContact._id] as any,
              },
            });
          }
        }
      }
      setContactModalOpen(false);
      refreshAll();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to save contact");
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1440px] animate-pulse space-y-5 pb-12">
        <div className="h-14 w-96 rounded-xl bg-slate-200" />
        <div className="grid gap-6 xl:grid-cols-[1.2fr_1.8fr]">
          <div className="space-y-4">
            <div className="h-64 rounded-xl bg-slate-100" />
            <div className="h-48 rounded-xl bg-slate-100" />
            <div className="h-56 rounded-xl bg-slate-100" />
          </div>
          <div className="h-[650px] rounded-xl bg-slate-100" />
        </div>
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500 border border-rose-200">
          <Building2 size={26} />
        </span>
        <h1 className="mt-4 text-lg font-bold text-slate-900">
          {error ? "Could not load lead" : "Lead not found"}
        </h1>
        <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
          This record may have been soft-deleted or you do not have permission to access it.
        </p>
        <Link
          href="/leads"
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-primary rounded-xl shadow-2xs hover:bg-primary/90 transition"
        >
          <ArrowLeft size={14} /> Back to Leads
        </Link>
      </div>
    );
  }

  const currentStage = lead.Stage || lead.stage || "New";
  const leadType = lead.LeadType || lead.leadType || "InBound";
  const discoverySource = lead.DsicoverySource || lead.discoverySource || "Direct";
  const assignedUser: UserType | undefined =
    typeof lead.AssignedTo === "object" ? (lead.AssignedTo as UserType) : undefined;

  return (
    <div className="space-y-6 animate-fade-in pb-16">
      {/* ── Top Header Bar ────────────────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-start sm:items-center gap-3">
          <Link
            href="/leads"
            className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition shadow-2xs shrink-0"
            title="Back to leads list"
          >
            <ArrowLeft size={16} />
          </Link>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-primary">
                Lead Record
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                  leadType === "InBound"
                    ? "bg-purple-50 text-purple-700 border-purple-200"
                    : "bg-amber-50 text-amber-700 border-amber-200"
                }`}
              >
                {leadType}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                {discoverySource}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 mt-1">
              {lead.Title || lead.title}
            </h1>
          </div>
        </div>

        {/* Global Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Refresh */}
          <button
            type="button"
            onClick={refreshAll}
            className="p-2 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-2xs cursor-pointer"
            title="Refresh lead data"
          >
            <RefreshCw size={15} />
          </button>

          {/* Quick Lead Note */}
          <button
            type="button"
            onClick={() =>
              setNoteTarget({
                type: "leads",
                id: lead._id,
                title: lead.Title || lead.title || "Lead",
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition shadow-2xs cursor-pointer"
          >
            <StickyNote size={14} className="text-amber-500" /> Lead Notes
          </button>

          {/* Edit Lead Button */}
          <button
            type="button"
            onClick={() => setIsEditLeadOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition shadow-2xs cursor-pointer"
          >
            <Edit2 size={13} className="text-primary" /> Edit Lead
          </button>

          {/* Stage Selector */}
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 shadow-2xs">
            <span className="text-[11px] font-bold text-slate-500">Stage:</span>
            <select
              value={currentStage}
              onChange={(e) => handleStageChange(e.target.value)}
              className="bg-transparent text-xs font-bold text-primary focus:outline-hidden cursor-pointer"
            >
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ── Two-Column High Productivity Layout ────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ── Left Column: Lead Info, Company & Contacts (5 cols) ────── */}
        <div className="lg:col-span-5 space-y-5">
          {/* 1. Lead Details Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <Building2 size={15} className="text-primary" /> Lead Details
              </h3>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setNoteTarget({
                      type: "leads",
                      id: lead._id,
                      title: lead.Title || "Lead",
                    })
                  }
                  className="p-1.5 text-slate-500 hover:text-amber-600 rounded-lg hover:bg-amber-50 transition cursor-pointer"
                  title="Lead Notes"
                >
                  <StickyNote size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditLeadOpen(true)}
                  className="p-1.5 text-slate-500 hover:text-primary rounded-lg hover:bg-primary/5 transition cursor-pointer"
                  title="Edit Lead"
                >
                  <Edit2 size={13} />
                </button>
              </div>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Description
                </span>
                <p className="mt-1 text-slate-700 leading-relaxed font-medium">
                  {lead.Description || lead.description || (
                    <span className="text-slate-400 italic">No description provided.</span>
                  )}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-slate-100">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Discovery Source
                  </span>
                  <p className="font-bold text-slate-800 mt-0.5">{discoverySource}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Lead Type
                  </span>
                  <p className="font-bold text-slate-800 mt-0.5">{leadType}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-slate-100">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Assigned Rep
                  </span>
                  <p className="font-bold text-slate-800 mt-0.5">
                    {assignedUser?.name || "Unassigned"}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Current Stage
                  </span>
                  <p className="font-bold text-primary mt-0.5">{currentStage}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Created
                  </span>
                  <p className="font-medium text-slate-700 mt-0.5">
                    {new Date(lead.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Last Touch
                  </span>
                  <p className="font-medium text-slate-700 mt-0.5">
                    {new Date(lead.updatedAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Company Details Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <Briefcase size={15} className="text-primary" /> Company Details
              </h3>
              <div className="flex items-center gap-1">
                {company && (
                  <button
                    type="button"
                    onClick={() =>
                      setNoteTarget({
                        type: "company",
                        id: company._id,
                        title: company.Name || "Company",
                      })
                    }
                    className="p-1.5 text-slate-500 hover:text-amber-600 rounded-lg hover:bg-amber-50 transition cursor-pointer"
                    title="Company Notes"
                  >
                    <StickyNote size={13} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={openEditCompany}
                  className="p-1.5 text-slate-500 hover:text-primary rounded-lg hover:bg-primary/5 transition cursor-pointer"
                  title={company ? "Edit Company" : "Link Company"}
                >
                  <Edit2 size={13} />
                </button>
              </div>
            </div>

            {company ? (
              <div className="space-y-3.5 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Organization Name
                  </span>
                  <h4 className="font-bold text-slate-900 text-sm mt-0.5">{company.Name}</h4>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-slate-100">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Region / Country
                    </span>
                    <p className="font-semibold text-slate-800 mt-0.5 flex items-center gap-1">
                      <MapPin size={12} className="text-slate-400 shrink-0" />
                      {company.Reagion || "Global"}{" "}
                      {company.Country ? `· ${company.Country}` : ""}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Industry
                    </span>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {company.Industry || "Technology"}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-slate-100">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Employee Strength
                    </span>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {company.EmployeeStrength || "11-50 employees"}
                    </p>
                  </div>
                </div>

                {company.Description && (
                  <div className="pt-2.5 border-t border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Overview
                    </span>
                    <p className="text-slate-600 mt-0.5 leading-relaxed font-medium">
                      {company.Description}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-6 text-center text-slate-400 text-xs space-y-2">
                <p>No company attached to this lead record yet.</p>
                <button
                  type="button"
                  onClick={openEditCompany}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-primary bg-primary/5 hover:bg-primary/10 rounded-xl transition cursor-pointer"
                >
                  <Plus size={13} /> Link / Add Company
                </button>
              </div>
            )}
          </div>

          {/* 3. Primary Contact Person */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <User size={15} className="text-primary" /> Key Primary Contact
              </h3>
              {primaryContact && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setNoteTarget({
                        type: "contacts",
                        id: primaryContact._id,
                        title: primaryContact.name,
                      })
                    }
                    className="p-1.5 text-slate-500 hover:text-amber-600 rounded-lg hover:bg-amber-50 transition cursor-pointer"
                    title="Contact Notes"
                  >
                    <StickyNote size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={openEditPrimaryContact}
                    className="p-1.5 text-slate-500 hover:text-primary rounded-lg hover:bg-primary/5 transition cursor-pointer"
                    title="Edit Contact"
                  >
                    <Edit2 size={13} />
                  </button>
                </div>
              )}
            </div>

            {primaryContact ? (
              <div className="space-y-3 text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 text-primary font-black flex items-center justify-center text-base shrink-0">
                    {primaryContact.name?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{primaryContact.name}</h4>
                    <p className="text-[11px] text-slate-500 font-semibold">
                      {primaryContact.Designation || primaryContact.designation || "Representative"}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100 text-slate-600">
                  {primaryContact.email && (
                    <div className="flex items-center gap-2">
                      <Mail size={13} className="text-slate-400 shrink-0" />
                      <a
                        href={`mailto:${primaryContact.email}`}
                        className="text-primary hover:underline font-semibold"
                      >
                        {primaryContact.email}
                      </a>
                    </div>
                  )}

                  {(primaryContact.PhoneNumber || primaryContact.phone) && (
                    <div className="flex items-center gap-2">
                      <Phone size={13} className="text-slate-400 shrink-0" />
                      <a
                        href={`tel:${primaryContact.callingCode || ""}${
                          primaryContact.PhoneNumber || primaryContact.phone
                        }`}
                        className="font-semibold text-slate-700 hover:text-primary"
                      >
                        {primaryContact.callingCode ? `${primaryContact.callingCode} ` : ""}
                        {primaryContact.PhoneNumber || primaryContact.phone}
                      </a>
                    </div>
                  )}

                  {(primaryContact.Description || primaryContact.description) && (
                    <p className="text-[11px] text-slate-500 pt-1 leading-relaxed">
                      {primaryContact.Description || primaryContact.description}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-slate-400 text-xs space-y-2">
                <p>No primary contact linked to this lead.</p>
                <button
                  type="button"
                  onClick={() => setIsEditLeadOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-primary bg-primary/5 hover:bg-primary/10 rounded-xl transition cursor-pointer"
                >
                  <Plus size={13} /> Assign Contact in Wizard
                </button>
              </div>
            )}
          </div>

          {/* 4. Associated Stakeholders Contacts */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Users size={15} className="text-primary" />
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-900">
                  Stakeholders ({associatedContacts.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={openAddStakeholder}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline cursor-pointer"
              >
                <UserPlus size={12} /> Add Contact
              </button>
            </div>

            {associatedContacts.length === 0 ? (
              <div className="py-6 text-center text-slate-400 text-xs">
                No additional stakeholder contacts mapped.
              </div>
            ) : (
              <div className="space-y-3">
                {associatedContacts.map((sc) => (
                  <div
                    key={sc._id}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{sc.name}</span>
                        {sc.Designation && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-white border border-slate-200 text-slate-600">
                            {sc.Designation}
                          </span>
                        )}
                      </div>
                      {sc.email && (
                        <p className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Mail size={11} className="text-slate-400" /> {sc.email}
                        </p>
                      )}
                      {(sc.PhoneNumber || sc.phone) && (
                        <p className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Phone size={11} className="text-slate-400" />
                          {sc.callingCode ? `${sc.callingCode} ` : ""}
                          {sc.PhoneNumber || sc.phone}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setNoteTarget({
                            type: "contacts",
                            id: sc._id,
                            title: sc.name,
                          })
                        }
                        className="p-1.5 text-slate-500 hover:text-amber-600 rounded-lg hover:bg-white transition cursor-pointer"
                        title="Stakeholder Notes"
                      >
                        <StickyNote size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditStakeholder(sc)}
                        className="p-1.5 text-slate-500 hover:text-primary rounded-lg hover:bg-white transition cursor-pointer"
                        title="Edit Stakeholder"
                      >
                        <Edit2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Right Column: Timelines, Tasks, Activities, Proposals (7 cols) ── */}
        <div className="lg:col-span-7 space-y-4">
          {/* Main Activity Tab Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white p-2.5 rounded-2xl shadow-2xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveTab("timeline")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                  activeTab === "timeline"
                    ? "bg-primary text-white shadow-2xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Clock size={13} /> Timelines ({timelineItems.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("tasks")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                  activeTab === "tasks"
                    ? "bg-primary text-white shadow-2xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <CheckSquare size={13} /> Tasks ({leadTasks.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("activities")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                  activeTab === "activities"
                    ? "bg-primary text-white shadow-2xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <PhoneCall size={13} /> Activities ({calls.length + meetings.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("proposals")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                  activeTab === "proposals"
                    ? "bg-primary text-white shadow-2xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <FileCheck size={13} /> Proposals ({proposals.length})
              </button>
            </div>

            {/* In-Page Quick Creation Triggers */}
            <div className="flex items-center gap-1">
              {activeTab === "tasks" && (
                <button
                  type="button"
                  onClick={openCreateTask}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-xl bg-primary text-white hover:bg-primary/90 transition shadow-2xs cursor-pointer"
                >
                  <Plus size={13} /> Add Task
                </button>
              )}
              {activeTab === "activities" && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={openCreateCall}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-xl bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 transition shadow-2xs cursor-pointer"
                  >
                    <Plus size={12} /> Log Call
                  </button>
                  <button
                    type="button"
                    onClick={openCreateMeeting}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-xl bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition shadow-2xs cursor-pointer"
                  >
                    <Plus size={12} /> Schedule Meeting
                  </button>
                </div>
              )}
              {activeTab === "proposals" && (
                <button
                  type="button"
                  onClick={openCreateProposal}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-xl bg-primary text-white hover:bg-primary/90 transition shadow-2xs cursor-pointer"
                >
                  <Plus size={13} /> Create Proposal
                </button>
              )}
            </div>
          </div>

          {/* Tab Content Box */}
          <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-2xs min-h-[500px]">
            {/* ── TAB 1: Timelines ────────────────────────────────────── */}
            {activeTab === "timeline" && (
              <div className="space-y-4">
                {/* Timeline Filter Pills */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-1">
                    {[
                      { id: "all", label: "All Events" },
                      { id: "activities", label: "Calls & Meetings" },
                      { id: "task", label: "Tasks" },
                      { id: "proposal", label: "Proposals" },
                      { id: "note", label: "Notes" },
                      { id: "audit", label: "Audits" },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setTimelineFilter(f.id)}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors cursor-pointer ${
                          timelineFilter === f.id
                            ? "bg-slate-900 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <span className="text-[11px] font-bold text-slate-400">
                    {filteredTimeline.length} events
                  </span>
                </div>

                {filteredTimeline.length === 0 ? (
                  <div className="py-16 text-center text-xs text-slate-400">
                    No timeline events found for this filter.
                  </div>
                ) : (
                  <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                    {filteredTimeline.map((item) => {
                      const isCall = item.category === "call";
                      const isMeeting = item.category === "meeting";
                      const isTask = item.category === "task";
                      const isProposal = item.category === "proposal";
                      const isNote = item.category === "note";
                      const isLead = item.category === "lead";

                      return (
                        <div key={item.id} className="relative group">
                          {/* Dot / Icon Node */}
                          <span
                            className={`absolute -left-[27px] top-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white shadow-2xs ${
                              isCall
                                ? "bg-purple-600 text-white"
                                : isMeeting
                                ? "bg-blue-600 text-white"
                                : isTask
                                ? "bg-emerald-600 text-white"
                                : isProposal
                                ? "bg-amber-600 text-white"
                                : isNote
                                ? "bg-orange-500 text-white"
                                : isLead
                                ? "bg-primary text-white"
                                : "bg-slate-500 text-white"
                            }`}
                          >
                            {isCall ? (
                              <PhoneCall size={11} />
                            ) : isMeeting ? (
                              <Video size={11} />
                            ) : isTask ? (
                              <CheckSquare size={11} />
                            ) : isProposal ? (
                              <DollarSign size={11} />
                            ) : isNote ? (
                              <StickyNote size={11} />
                            ) : (
                              <Sparkles size={11} />
                            )}
                          </span>

                          {/* Event Card */}
                          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:shadow-xs transition space-y-1.5 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold text-slate-900">{item.title}</span>
                              <div className="flex items-center gap-2">
                                {item.status && (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white border border-slate-200 text-slate-700">
                                    {item.status}
                                  </span>
                                )}
                                <span className="text-[10px] text-slate-400 font-medium">
                                  {new Date(item.timestamp).toLocaleString(undefined, {
                                    month: "short",
                                    day: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                              </div>
                            </div>

                            {item.description && (
                              <p className="text-slate-600 leading-relaxed font-medium">
                                {item.description}
                              </p>
                            )}

                            <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[10px] text-slate-400">
                              <span>By: {item.actor || "System"}</span>

                              {/* Interactive Notes Trigger on Timeline Cards */}
                              {item.refId && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const entityType: NoteTargetType = isCall
                                      ? "calls"
                                      : isMeeting
                                      ? "meetings"
                                      : isTask
                                      ? "tasks"
                                      : isProposal
                                      ? "proposal"
                                      : "leads";
                                    setNoteTarget({
                                      type: entityType,
                                      id: item.refId!,
                                      title: item.title,
                                    });
                                  }}
                                  className="inline-flex items-center gap-1 font-bold text-amber-600 hover:underline cursor-pointer"
                                >
                                  <StickyNote size={11} /> Notes
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ── TAB 2: Tasks ────────────────────────────────────────── */}
            {activeTab === "tasks" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-900">
                    Tasks Assigned ({leadTasks.length})
                  </span>
                  <button
                    type="button"
                    onClick={openCreateTask}
                    className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer"
                  >
                    <Plus size={13} /> Add Task
                  </button>
                </div>

                {leadTasks.length === 0 ? (
                  <div className="py-16 text-center text-xs text-slate-400 space-y-2">
                    <p>No active tasks assigned to this lead.</p>
                    <button
                      type="button"
                      onClick={openCreateTask}
                      className="px-3 py-1.5 text-xs font-bold bg-primary text-white rounded-xl shadow-2xs hover:bg-primary/90 cursor-pointer"
                    >
                      Create First Task
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {leadTasks.map((t) => {
                      const isDone = (t.Status || t.status) === "Completed";
                      const priority = t.Priority || t.priority || "Medium";
                      return (
                        <div
                          key={t._id}
                          className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <h5
                                className={`font-bold text-sm ${
                                  isDone ? "line-through text-slate-400" : "text-slate-900"
                                }`}
                              >
                                {t.Title || t.title}
                              </h5>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  priority === "High"
                                    ? "bg-rose-50 text-rose-700 border border-rose-200"
                                    : priority === "Medium"
                                    ? "bg-amber-50 text-amber-700 border border-amber-200"
                                    : "bg-slate-100 text-slate-700 border border-slate-200"
                                }`}
                              >
                                {priority}
                              </span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white border border-slate-200 text-slate-700">
                                {t.Status || t.status}
                              </span>
                            </div>

                            {t.Description && (
                              <p className="text-slate-600 leading-relaxed font-medium">
                                {t.Description}
                              </p>
                            )}

                            <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-1">
                              {t.DueDate && (
                                <span className="flex items-center gap-1 font-semibold text-slate-600">
                                  <Calendar size={12} className="text-slate-400" /> Due:{" "}
                                  {new Date(t.DueDate).toLocaleDateString()}
                                </span>
                              )}
                              <span>
                                Assignee:{" "}
                                {(t.AssignedTo as any)?.name || "Unassigned"}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setNoteTarget({
                                  type: "tasks",
                                  id: t._id,
                                  title: t.Title || "Task",
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition cursor-pointer"
                            >
                              <StickyNote size={12} /> Notes
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditTask(t)}
                              className="p-1.5 text-slate-500 hover:text-primary rounded-lg hover:bg-slate-100 transition cursor-pointer"
                              title="Edit Task"
                            >
                              <Edit2 size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTask(t._id)}
                              className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                              title="Delete Task"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ── TAB 3: Activities (Calls & Meetings) ─────────────────── */}
            {activeTab === "activities" && (
              <div className="space-y-4">
                {/* Sub-Tabs: Calls vs Meetings */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActivitySubTab("calls")}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer ${
                        activitySubTab === "calls"
                          ? "bg-purple-100 text-purple-800"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      Calls ({calls.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivitySubTab("meetings")}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer ${
                        activitySubTab === "meetings"
                          ? "bg-blue-100 text-blue-800"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      Meetings ({meetings.length})
                    </button>
                  </div>

                  <div>
                    {activitySubTab === "calls" ? (
                      <button
                        type="button"
                        onClick={openCreateCall}
                        className="inline-flex items-center gap-1 text-xs font-bold text-purple-700 hover:underline cursor-pointer"
                      >
                        <Plus size={13} /> Log Call
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={openCreateMeeting}
                        className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline cursor-pointer"
                      >
                        <Plus size={13} /> Schedule Meeting
                      </button>
                    )}
                  </div>
                </div>

                {/* Calls SubTab List */}
                {activitySubTab === "calls" && (
                  <div>
                    {calls.length === 0 ? (
                      <div className="py-16 text-center text-xs text-slate-400 space-y-2">
                        <p>No call logs recorded for this lead yet.</p>
                        <button
                          type="button"
                          onClick={openCreateCall}
                          className="px-3 py-1.5 text-xs font-bold bg-purple-600 text-white rounded-xl shadow-2xs hover:bg-purple-700 cursor-pointer"
                        >
                          Log First Call
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {calls.map((c) => (
                          <div
                            key={c._id}
                            className="p-4 rounded-xl border border-slate-200 bg-purple-50/20 hover:bg-white transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-sm text-slate-900">
                                  {c.Title || c.title}
                                </span>
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white border border-slate-200 text-purple-700">
                                  {c.Status || c.status}
                                </span>
                              </div>
                              {c.Description && (
                                <p className="text-slate-600 leading-relaxed font-medium">
                                  {c.Description}
                                </p>
                              )}
                              <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-1">
                                <span className="flex items-center gap-1">
                                  <Clock size={12} className="text-slate-400" />
                                  {new Date(
                                    c.DateTime || c.dateTime || c.createdAt
                                  ).toLocaleString(undefined, {
                                    month: "short",
                                    day: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                                <span>
                                  Agent: {(c.AssignedTo as any)?.name || "Unassigned"}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setNoteTarget({
                                    type: "calls",
                                    id: c._id,
                                    title: c.Title || "Call",
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition cursor-pointer"
                              >
                                <StickyNote size={12} /> Notes
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditCall(c)}
                                className="p-1.5 text-slate-500 hover:text-purple-600 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                                title="Edit Call"
                              >
                                <Edit2 size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCall(c._id)}
                                className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                                title="Delete Call"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Meetings SubTab List */}
                {activitySubTab === "meetings" && (
                  <div>
                    {meetings.length === 0 ? (
                      <div className="py-16 text-center text-xs text-slate-400 space-y-2">
                        <p>No meetings scheduled for this lead yet.</p>
                        <button
                          type="button"
                          onClick={openCreateMeeting}
                          className="px-3 py-1.5 text-xs font-bold bg-blue-600 text-white rounded-xl shadow-2xs hover:bg-blue-700 cursor-pointer"
                        >
                          Schedule First Meeting
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {meetings.map((m) => (
                          <div
                            key={m._id}
                            className="p-4 rounded-xl border border-slate-200 bg-blue-50/20 hover:bg-white transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-sm text-slate-900">
                                  {m.Title || m.title}
                                </span>
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white border border-slate-200 text-blue-700">
                                  {m.Status || m.status}
                                </span>
                              </div>
                              {m.Description && (
                                <p className="text-slate-600 leading-relaxed font-medium">
                                  {m.Description}
                                </p>
                              )}
                              <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-1">
                                <span className="flex items-center gap-1">
                                  <Calendar size={12} className="text-slate-400" />
                                  {new Date(
                                    m.DateTime || m.dateTime || m.createdAt
                                  ).toLocaleString(undefined, {
                                    month: "short",
                                    day: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                                <span>
                                  Host: {(m.AssignedTo as any)?.name || "Unassigned"}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setNoteTarget({
                                    type: "meetings",
                                    id: m._id,
                                    title: m.Title || "Meeting",
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition cursor-pointer"
                              >
                                <StickyNote size={12} /> Notes
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditMeeting(m)}
                                className="p-1.5 text-slate-500 hover:text-blue-600 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                                title="Edit Meeting"
                              >
                                <Edit2 size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteMeeting(m._id)}
                                className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                                title="Delete Meeting"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ── TAB 4: Proposals ────────────────────────────────────── */}
            {activeTab === "proposals" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-900">
                    Commercial Proposals ({proposals.length})
                  </span>
                  <button
                    type="button"
                    onClick={openCreateProposal}
                    className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer"
                  >
                    <Plus size={13} /> Create Proposal
                  </button>
                </div>

                {proposals.length === 0 ? (
                  <div className="py-16 text-center text-xs text-slate-400 space-y-2">
                    <p>No proposals generated for this lead yet.</p>
                    <button
                      type="button"
                      onClick={openCreateProposal}
                      className="px-3 py-1.5 text-xs font-bold bg-primary text-white rounded-xl shadow-2xs hover:bg-primary/90 cursor-pointer"
                    >
                      Create First Proposal
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {proposals.map((prop) => {
                      const scope = prop.Scope || prop.scope || "Open";
                      return (
                        <div
                          key={prop._id}
                          className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-black text-slate-900 text-base">
                                {prop.Curency || prop.currency || "USD"}{" "}
                                {Number(prop.Value || prop.value || 0).toLocaleString()}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                                  scope === "Won"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : scope === "Lost"
                                    ? "bg-rose-50 text-rose-700 border-rose-200"
                                    : "bg-blue-50 text-blue-700 border-blue-200"
                                }`}
                              >
                                Scope: {scope}
                              </span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white border border-slate-200 text-slate-700">
                                {prop.Status || prop.status}
                              </span>
                            </div>

                            <p className="text-[11px] text-slate-500">
                              Terms:{" "}
                              {prop.TermsAndConditions ||
                                (prop as any)["Terms&Conditions"] ||
                                "Standard commercial terms"}
                            </p>

                            <p className="text-[10px] text-slate-400">
                              Issued: {new Date(prop.createdAt).toLocaleDateString()}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setNoteTarget({
                                  type: "proposal",
                                  id: prop._id,
                                  title: `Proposal ${prop.Curency || "USD"} ${Number(
                                    prop.Value || 0
                                  ).toLocaleString()}`,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition cursor-pointer"
                            >
                              <StickyNote size={12} /> Notes
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditProposal(prop)}
                              className="p-1.5 text-slate-500 hover:text-primary rounded-lg hover:bg-slate-100 transition cursor-pointer"
                              title="Edit Proposal"
                            >
                              <Edit2 size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProposal(prop._id)}
                              className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                              title="Delete Proposal"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── MODALS SECTION ────────────────────────────────────────────── */}

      {/* 1. Edit Lead Wizard Modal */}
      <LeadCreationWizardModal
        isOpen={isEditLeadOpen}
        onClose={() => setIsEditLeadOpen(false)}
        editingLead={lead}
        onSuccess={() => {
          setIsEditLeadOpen(false);
          refreshAll();
        }}
      />

      {/* 2. Task Modal (In-Page Create/Edit) */}
      <UniversalModal
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        size="lg"
        icon={<CheckSquare size={18} />}
        title={editingTask ? "Edit Associated Task" : "Create Task for Lead"}
        subtitle={`Lead: ${lead.Title || lead.title}`}
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <button
              type="button"
              onClick={() => setTaskModalOpen(false)}
              className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveTask}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-primary text-white hover:bg-primary/90 transition shadow-2xs cursor-pointer"
            >
              {editingTask ? "Save Task" : "Create Task"}
            </button>
          </div>
        }
      >
        <form onSubmit={handleSaveTask} className="space-y-4">
          <UniversalModalField label="Task Title" required>
            <input
              type="text"
              required
              value={taskForm.Title}
              onChange={(e) => setTaskForm({ ...taskForm, Title: e.target.value })}
              placeholder="e.g. Prepare tailored cybersecurity pitch deck"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
            />
          </UniversalModalField>

          <UniversalModalField label="Task Description">
            <textarea
              rows={3}
              value={taskForm.Description}
              onChange={(e) => setTaskForm({ ...taskForm, Description: e.target.value })}
              placeholder="Provide context and requirements..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
            />
          </UniversalModalField>

          <UniversalModalGrid cols={3}>
            <UniversalModalField label="Priority">
              <select
                value={taskForm.Priority}
                onChange={(e) => setTaskForm({ ...taskForm, Priority: e.target.value as any })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </UniversalModalField>

            <UniversalModalField label="Status">
              <select
                value={taskForm.Status}
                onChange={(e) => setTaskForm({ ...taskForm, Status: e.target.value as any })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </UniversalModalField>

            <UniversalModalField label="Due Date">
              <input
                type="date"
                value={taskForm.DueDate}
                onChange={(e) => setTaskForm({ ...taskForm, DueDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              />
            </UniversalModalField>
          </UniversalModalGrid>

          <UniversalModalField label="Assign To Representative">
            <select
              value={taskForm.AssignedTo}
              onChange={(e) => setTaskForm({ ...taskForm, AssignedTo: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
            >
              <option value="">Select Assignee</option>
              {users.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name} ({u.email})
                </option>
              ))}
            </select>
          </UniversalModalField>
        </form>
      </UniversalModal>

      {/* 3. Call Modal (In-Page Log/Edit) */}
      <UniversalModal
        isOpen={callModalOpen}
        onClose={() => setCallModalOpen(false)}
        size="lg"
        icon={<PhoneCall size={18} />}
        title={editingCall ? "Edit Call Record" : "Log Call with Lead"}
        subtitle={`Lead: ${lead.Title || lead.title}`}
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <button
              type="button"
              onClick={() => setCallModalOpen(false)}
              className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveCall}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-primary text-white hover:bg-primary/90 transition shadow-2xs cursor-pointer"
            >
              {editingCall ? "Save Call" : "Log Call"}
            </button>
          </div>
        }
      >
        <form onSubmit={handleSaveCall} className="space-y-4">
          <UniversalModalField label="Call Subject / Title" required>
            <input
              type="text"
              required
              value={callForm.Title}
              onChange={(e) => setCallForm({ ...callForm, Title: e.target.value })}
              placeholder="e.g. Discovery call on compliance needs"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
            />
          </UniversalModalField>

          <UniversalModalField label="Call Notes & Discussion">
            <textarea
              rows={3}
              value={callForm.Description}
              onChange={(e) => setCallForm({ ...callForm, Description: e.target.value })}
              placeholder="Key discussion points, objections, next steps..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
            />
          </UniversalModalField>

          <UniversalModalGrid cols={2}>
            <UniversalModalField label="Call Status">
              <select
                value={callForm.Status}
                onChange={(e) => setCallForm({ ...callForm, Status: e.target.value as any })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              >
                <option value="Scheduled">Scheduled</option>
                <option value="Completed">Completed</option>
                <option value="Missed">Missed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </UniversalModalField>

            <UniversalModalField label="Date & Time">
              <input
                type="datetime-local"
                value={callForm.DateTime}
                onChange={(e) => setCallForm({ ...callForm, DateTime: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              />
            </UniversalModalField>
          </UniversalModalGrid>

          <UniversalModalField label="Calling Agent">
            <select
              value={callForm.AssignedTo}
              onChange={(e) => setCallForm({ ...callForm, AssignedTo: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
            >
              <option value="">Select Agent</option>
              {users.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name} ({u.email})
                </option>
              ))}
            </select>
          </UniversalModalField>
        </form>
      </UniversalModal>

      {/* 4. Meeting Modal (In-Page Schedule/Edit) */}
      <UniversalModal
        isOpen={meetingModalOpen}
        onClose={() => setMeetingModalOpen(false)}
        size="lg"
        icon={<Video size={18} />}
        title={editingMeeting ? "Edit Meeting" : "Schedule Meeting with Lead"}
        subtitle={`Lead: ${lead.Title || lead.title}`}
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <button
              type="button"
              onClick={() => setMeetingModalOpen(false)}
              className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveMeeting}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-primary text-white hover:bg-primary/90 transition shadow-2xs cursor-pointer"
            >
              {editingMeeting ? "Save Meeting" : "Schedule Meeting"}
            </button>
          </div>
        }
      >
        <form onSubmit={handleSaveMeeting} className="space-y-4">
          <UniversalModalField label="Meeting Agenda / Title" required>
            <input
              type="text"
              required
              value={meetingForm.Title}
              onChange={(e) => setMeetingForm({ ...meetingForm, Title: e.target.value })}
              placeholder="e.g. Executive Architecture Walkthrough"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
            />
          </UniversalModalField>

          <UniversalModalField label="Meeting Details & Agenda">
            <textarea
              rows={3}
              value={meetingForm.Description}
              onChange={(e) => setMeetingForm({ ...meetingForm, Description: e.target.value })}
              placeholder="Agenda, video conference link, attendees..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
            />
          </UniversalModalField>

          <UniversalModalGrid cols={2}>
            <UniversalModalField label="Meeting Status">
              <select
                value={meetingForm.Status}
                onChange={(e) => setMeetingForm({ ...meetingForm, Status: e.target.value as any })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              >
                <option value="Scheduled">Scheduled</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </UniversalModalField>

            <UniversalModalField label="Scheduled Date & Time">
              <input
                type="datetime-local"
                value={meetingForm.DateTime}
                onChange={(e) => setMeetingForm({ ...meetingForm, DateTime: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              />
            </UniversalModalField>
          </UniversalModalGrid>

          <UniversalModalField label="Host Representative">
            <select
              value={meetingForm.AssignedTo}
              onChange={(e) => setMeetingForm({ ...meetingForm, AssignedTo: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
            >
              <option value="">Select Host</option>
              {users.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name} ({u.email})
                </option>
              ))}
            </select>
          </UniversalModalField>
        </form>
      </UniversalModal>

      {/* 5. Proposal Modal (In-Page Create/Edit) */}
      <UniversalModal
        isOpen={proposalModalOpen}
        onClose={() => setProposalModalOpen(false)}
        size="lg"
        icon={<FileCheck size={18} />}
        title={editingProposal ? "Edit Commercial Proposal" : "Create Commercial Proposal"}
        subtitle={`Lead: ${lead.Title || lead.title}`}
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <button
              type="button"
              onClick={() => setProposalModalOpen(false)}
              className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveProposal}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-primary text-white hover:bg-primary/90 transition shadow-2xs cursor-pointer"
            >
              {editingProposal ? "Save Proposal" : "Generate Proposal"}
            </button>
          </div>
        }
      >
        <form onSubmit={handleSaveProposal} className="space-y-4">
          <UniversalModalGrid cols={2}>
            <UniversalModalField label="Proposal Value" required>
              <input
                type="number"
                min="0"
                step="100"
                required
                value={proposalForm.Value}
                onChange={(e) =>
                  setProposalForm({ ...proposalForm, Value: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              />
            </UniversalModalField>

            <UniversalModalField label="Currency">
              <select
                value={proposalForm.Curency}
                onChange={(e) => setProposalForm({ ...proposalForm, Curency: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </UniversalModalField>
          </UniversalModalGrid>

          <UniversalModalGrid cols={2}>
            <UniversalModalField label="Proposal Scope">
              <select
                value={proposalForm.Scope}
                onChange={(e) => setProposalForm({ ...proposalForm, Scope: e.target.value as any })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              >
                <option value="Open">Open</option>
                <option value="Won">Won</option>
                <option value="Lost">Lost</option>
              </select>
            </UniversalModalField>

            <UniversalModalField label="Contract Status">
              <select
                value={proposalForm.Status}
                onChange={(e) =>
                  setProposalForm({ ...proposalForm, Status: e.target.value as any })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              >
                <option value="Active">Active</option>
                <option value="Negotiated">Negotiated</option>
              </select>
            </UniversalModalField>
          </UniversalModalGrid>

          <UniversalModalField label="Terms and Conditions">
            <textarea
              rows={3}
              value={proposalForm.TermsAndConditions}
              onChange={(e) =>
                setProposalForm({ ...proposalForm, TermsAndConditions: e.target.value })
              }
              placeholder="Payment terms, validity period, deliverable scopes..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
            />
          </UniversalModalField>
        </form>
      </UniversalModal>

      {/* 6. Company Modal (In-Page Create/Edit) */}
      <UniversalModal
        isOpen={companyModalOpen}
        onClose={() => setCompanyModalOpen(false)}
        size="lg"
        icon={<Briefcase size={18} />}
        title={company ? "Edit Company Information" : "Create & Link Company"}
        subtitle={`Linked with: ${lead.Title || lead.title}`}
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <button
              type="button"
              onClick={() => setCompanyModalOpen(false)}
              className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveCompany}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-primary text-white hover:bg-primary/90 transition shadow-2xs cursor-pointer"
            >
              {company ? "Save Company" : "Link Company"}
            </button>
          </div>
        }
      >
        <form onSubmit={handleSaveCompany} className="space-y-4">
          <UniversalModalField label="Company Name" required>
            <input
              type="text"
              required
              value={companyForm.Name}
              onChange={(e) => setCompanyForm({ ...companyForm, Name: e.target.value })}
              placeholder="e.g. Acme Cybersecurity Corp"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
            />
          </UniversalModalField>

          <UniversalModalGrid cols={2}>
            <UniversalModalField label="Region">
              <select
                value={companyForm.Reagion}
                onChange={(e) => setCompanyForm({ ...companyForm, Reagion: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              >
                <option value="North America">North America</option>
                <option value="Europe">Europe</option>
                <option value="Asia Pacific">Asia Pacific</option>
                <option value="Middle East">Middle East</option>
                <option value="Latin America">Latin America</option>
                <option value="Africa">Africa</option>
              </select>
            </UniversalModalField>

            <UniversalModalField label="Country">
              <select
                value={companyForm.Country}
                onChange={(e) => setCompanyForm({ ...companyForm, Country: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              >
                <option value="">Select Country</option>
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </UniversalModalField>
          </UniversalModalGrid>

          <UniversalModalGrid cols={2}>
            <UniversalModalField label="Industry">
              <input
                type="text"
                value={companyForm.Industry}
                onChange={(e) => setCompanyForm({ ...companyForm, Industry: e.target.value })}
                placeholder="e.g. Financial Services"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              />
            </UniversalModalField>

            <UniversalModalField label="Employee Strength">
              <select
                value={companyForm.EmployeeStrength}
                onChange={(e) =>
                  setCompanyForm({ ...companyForm, EmployeeStrength: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              >
                <option value="1-10">1-10 employees</option>
                <option value="11-50">11-50 employees</option>
                <option value="51-200">51-200 employees</option>
                <option value="201-500">201-500 employees</option>
                <option value="501-1000">501-1000 employees</option>
                <option value="1000+">1000+ enterprise</option>
              </select>
            </UniversalModalField>
          </UniversalModalGrid>

          <UniversalModalField label="Company Description">
            <textarea
              rows={3}
              value={companyForm.Description}
              onChange={(e) => setCompanyForm({ ...companyForm, Description: e.target.value })}
              placeholder="Enterprise overview, business domain..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
            />
          </UniversalModalField>
        </form>
      </UniversalModal>

      {/* 7. Contact Modal (In-Page Add/Edit Primary or Stakeholder) */}
      <UniversalModal
        isOpen={contactModalOpen}
        onClose={() => setContactModalOpen(false)}
        size="lg"
        icon={<User size={18} />}
        title={
          contactModalMode === "edit-primary"
            ? "Edit Primary Contact"
            : contactModalMode === "edit-stakeholder"
            ? "Edit Stakeholder Contact"
            : "Add Stakeholder Contact"
        }
        subtitle={`Associated Company: ${company?.Name || "None"}`}
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <button
              type="button"
              onClick={() => setContactModalOpen(false)}
              className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveContact}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-primary text-white hover:bg-primary/90 transition shadow-2xs cursor-pointer"
            >
              Save Contact
            </button>
          </div>
        }
      >
        <form onSubmit={handleSaveContact} className="space-y-4">
          <UniversalModalGrid cols={2}>
            <UniversalModalField label="Full Name" required>
              <input
                type="text"
                required
                value={contactForm.name}
                onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                placeholder="e.g. Jane Doe"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              />
            </UniversalModalField>

            <UniversalModalField label="Designation / Role">
              <input
                type="text"
                value={contactForm.Designation}
                onChange={(e) => setContactForm({ ...contactForm, Designation: e.target.value })}
                placeholder="e.g. Chief Information Security Officer"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              />
            </UniversalModalField>
          </UniversalModalGrid>

          <UniversalModalField label="Business Email Address">
            <input
              type="email"
              value={contactForm.email}
              onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
              placeholder="e.g. jane.doe@company.com"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
            />
          </UniversalModalField>

          <UniversalModalGrid cols={2}>
            <UniversalModalField label="Country Calling Code">
              <select
                value={contactForm.callingCode}
                onChange={(e) => setContactForm({ ...contactForm, callingCode: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              >
                {CALLING_CODES.map((c) => (
                  <option key={`${c.code}-${c.country}`} value={c.code}>
                    {c.flag} {c.code} ({c.country})
                  </option>
                ))}
              </select>
            </UniversalModalField>

            <UniversalModalField label="Phone Number">
              <input
                type="tel"
                value={contactForm.PhoneNumber}
                onChange={(e) => setContactForm({ ...contactForm, PhoneNumber: e.target.value })}
                placeholder="e.g. 555-0199"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              />
            </UniversalModalField>
          </UniversalModalGrid>

          <UniversalModalField label="Contact Background / Notes">
            <textarea
              rows={3}
              value={contactForm.Description}
              onChange={(e) => setContactForm({ ...contactForm, Description: e.target.value })}
              placeholder="Stakeholder influence, preferences, touchpoint notes..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
            />
          </UniversalModalField>
        </form>
      </UniversalModal>

      {/* 8. Unified Entity Notes Modal (tasks, calls, meetings, company, leads, contacts, proposal) */}
      {noteTarget && (
        <EntityNotesModal
          isOpen={Boolean(noteTarget)}
          onClose={() => {
            setNoteTarget(null);
            refreshAll();
          }}
          entityType={noteTarget.type}
          entityId={noteTarget.id}
          entityTitle={noteTarget.title}
        />
      )}
    </div>
  );
}
