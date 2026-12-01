"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Kanban as KanbanIcon,
  Plus,
  Search,
  Eye,
  StickyNote,
  Pencil,
  Trash2,
  PhoneCall,
  Video,
  CheckSquare,
  FileCheck,
  Building2,
  User,
  Users,
  GripVertical,
  Clock,
  Calendar,
  DollarSign,
  Sparkles,
  MapPin,
  Check,
} from "lucide-react";
import { useLeads, useUpdateLead, useDeleteLead } from "@/app/hooks/useLeads";
import {
  useCreateTask,
  useCreateCall,
  useCreateMeeting,
} from "@/app/hooks/useProductivity";
import { useCreateProposal } from "@/app/hooks/useProposals";
import { useActiveUsers } from "@/app/hooks/useAdmin";
import {
  UniversalModal,
  UniversalModalGrid,
  UniversalModalField,
} from "@/app/core/modal/UniversalModal";
import { LeadCreationWizardModal } from "@/app/components/leads/LeadCreationWizardModal";
import { EntityNotesModal } from "@/app/components/notes/EntityNotesModal";
import type { Lead, Contact, Company, User as UserType, ProposalScope, ProposalStatus } from "@/app/types";

const STAGES = [
  "New",
  "Discovery Call Scheduled",
  "Requirement Gathering",
  "Proposal Sent",
  "Negotiation",
  "Won",
  "Lost",
] as const;

export default function KanbanPage() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  // Lead Wizard state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [initialStageForCreate, setInitialStageForCreate] = useState<string>("New");

  // Drag and Drop state
  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<string | null>(null);

  // Quick In-Page Notes modal state
  const [notesTarget, setNotesTarget] = useState<Lead | null>(null);

  // Quick In-Page Activity / Task / Proposal Modals target
  const [activeLeadForAction, setActiveLeadForAction] = useState<Lead | null>(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [callModalOpen, setCallModalOpen] = useState(false);
  const [meetingModalOpen, setMeetingModalOpen] = useState(false);
  const [proposalModalOpen, setProposalModalOpen] = useState(false);
  const [deleteConfirmLead, setDeleteConfirmLead] = useState<Lead | null>(null);

  // Quick Task Form
  const [taskForm, setTaskForm] = useState({
    Title: "",
    Description: "",
    AssignedTo: "",
    Priority: "Medium" as "Low" | "Medium" | "High",
    Status: "Pending" as "Pending" | "In Progress" | "Completed" | "Cancelled",
    DueDate: "",
  });

  // Quick Call Form
  const [callForm, setCallForm] = useState({
    Title: "",
    Description: "",
    AssignedTo: "",
    Status: "Scheduled" as "Scheduled" | "Completed" | "Missed" | "Cancelled",
    DateTime: "",
  });

  // Quick Meeting Form
  const [meetingForm, setMeetingForm] = useState({
    Title: "",
    Description: "",
    AssignedTo: "",
    Status: "Scheduled" as "Scheduled" | "Completed" | "Cancelled",
    DateTime: "",
  });

  // Quick Proposal Form
  const [proposalForm, setProposalForm] = useState({
    Value: 5000,
    Curency: "USD",
    Scope: "Open" as ProposalScope,
    TermsAndConditions: "Standard commercial 30-day terms.",
    Status: "Active" as ProposalStatus,
  });

  // Queries & Mutations
  const { data: leadsData, isLoading, refetch } = useLeads();
  const updateMutation = useUpdateLead();
  const deleteMutation = useDeleteLead();
  const createTaskMutation = useCreateTask();
  const createCallMutation = useCreateCall();
  const createMeetingMutation = useCreateMeeting();
  const createProposalMutation = useCreateProposal();

  const { data: usersData } = useActiveUsers();
  const users: UserType[] = usersData?.data ?? [];

  const allLeads = leadsData?.data || [];

  // Filtered Leads
  const filteredLeads = useMemo(() => {
    return allLeads.filter((lead) => {
      if (typeFilter && lead.LeadType !== typeFilter) return false;
      if (search.trim()) {
        const query = search.toLowerCase();
        const titleMatch = lead.Title?.toLowerCase().includes(query);
        const descMatch = lead.Description?.toLowerCase().includes(query);
        const contactMatch =
          typeof lead.LeadContact === "object" &&
          (lead.LeadContact as Contact)?.name?.toLowerCase().includes(query);
        const companyMatch =
          typeof lead.LeadCompany === "object" &&
          (lead.LeadCompany as Company)?.Name?.toLowerCase().includes(query);
        return titleMatch || descMatch || contactMatch || companyMatch;
      }
      return true;
    });
  }, [allLeads, search, typeFilter]);

  // Group by Stage
  const leadsByStage = useMemo(() => {
    const map: Record<string, Lead[]> = {};
    STAGES.forEach((st) => (map[st] = []));
    filteredLeads.forEach((lead) => {
      const stage = lead.Stage || "New";
      if (!map[stage]) map[stage] = [];
      map[stage].push(lead);
    });
    return map;
  }, [filteredLeads]);

  // Stage change handler
  const handleStageChange = async (leadId: string, newStage: string) => {
    try {
      await updateMutation.mutateAsync({
        id: leadId,
        data: { Stage: newStage as any },
      });
      void refetch();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to update stage");
    }
  };

  // Drag and Drop Handlers
  const handleDragStart = (e: React.DragEvent, leadId: string) => {
    setDraggedLeadId(leadId);
    e.dataTransfer.setData("text/plain", leadId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragEnd = () => {
    setDraggedLeadId(null);
    setDragOverStage(null);
  };

  const handleDragOver = (e: React.DragEvent, stage: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverStage !== stage) {
      setDragOverStage(stage);
    }
  };

  const handleDragLeave = (e: React.DragEvent, stage: string) => {
    if (dragOverStage === stage) {
      setDragOverStage(null);
    }
  };

  const handleDrop = async (e: React.DragEvent, targetStage: string) => {
    e.preventDefault();
    setDragOverStage(null);
    const leadId = e.dataTransfer.getData("text/plain") || draggedLeadId;
    setDraggedLeadId(null);
    if (!leadId) return;

    const targetLead = allLeads.find((l) => l._id === leadId);
    if (!targetLead || targetLead.Stage === targetStage) return;

    await handleStageChange(leadId, targetStage);
  };

  // Lead Wizard triggers
  const handleOpenCreate = (stage: string = "New") => {
    setEditingLead(null);
    setInitialStageForCreate(stage);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (lead: Lead) => {
    setEditingLead(lead);
    setInitialStageForCreate(lead.Stage || "New");
    setIsModalOpen(true);
  };

  // Quick Action Triggers
  const openTaskModal = (lead: Lead) => {
    setActiveLeadForAction(lead);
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

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLeadForAction || !taskForm.Title.trim()) return;
    try {
      await createTaskMutation.mutateAsync({
        ...taskForm,
        AssociatedLeads: activeLeadForAction._id as any,
      });
      setTaskModalOpen(false);
      void refetch();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to create task");
    }
  };

  const openCallModal = (lead: Lead) => {
    setActiveLeadForAction(lead);
    setCallForm({
      Title: "",
      Description: "",
      AssignedTo: users[0]?._id || "",
      Status: "Scheduled",
      DateTime: new Date().toISOString().slice(0, 16),
    });
    setCallModalOpen(true);
  };

  const handleSaveCall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLeadForAction || !callForm.Title.trim()) return;
    try {
      await createCallMutation.mutateAsync({
        ...callForm,
        AssociatedLeads: activeLeadForAction._id as any,
      });
      setCallModalOpen(false);
      void refetch();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to log call");
    }
  };

  const openMeetingModal = (lead: Lead) => {
    setActiveLeadForAction(lead);
    setMeetingForm({
      Title: "",
      Description: "",
      AssignedTo: users[0]?._id || "",
      Status: "Scheduled",
      DateTime: new Date().toISOString().slice(0, 16),
    });
    setMeetingModalOpen(true);
  };

  const handleSaveMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLeadForAction || !meetingForm.Title.trim()) return;
    try {
      await createMeetingMutation.mutateAsync({
        ...meetingForm,
        AssociatedLeads: activeLeadForAction._id as any,
      });
      setMeetingModalOpen(false);
      void refetch();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to schedule meeting");
    }
  };

  const openProposalModal = (lead: Lead) => {
    setActiveLeadForAction(lead);
    setProposalForm({
      Value: 5000,
      Curency: "USD",
      Scope: "Open",
      TermsAndConditions: "Standard 30-day payment milestone terms.",
      Status: "Active",
    });
    setProposalModalOpen(true);
  };

  const handleSaveProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLeadForAction) return;
    try {
      await createProposalMutation.mutateAsync({
        ...proposalForm,
        AssociatedLeads: activeLeadForAction._id as any,
      });
      setProposalModalOpen(false);
      void refetch();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to create proposal");
    }
  };

  const handleDeleteLead = async () => {
    if (!deleteConfirmLead) return;
    try {
      await deleteMutation.mutateAsync(deleteConfirmLead._id);
      setDeleteConfirmLead(null);
      void refetch();
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to delete lead");
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 space-y-4">
      {/* Top Filter and Actions Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs shrink-0">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary-light border border-primary/20 flex items-center justify-center text-primary">
              <KanbanIcon size={16} />
            </div>
            Lead Pipeline Kanban
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Drag and drop deals between stages or perform activities directly on cards.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by deal, company, contact..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 w-52 sm:w-72 font-medium"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 text-slate-700 font-semibold cursor-pointer"
          >
            <option value="">All Lead Types</option>
            <option value="InBound">InBound Only</option>
            <option value="OutBound">OutBound Only</option>
          </select>

          <button
            type="button"
            onClick={() => handleOpenCreate("New")}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-primary text-white hover:bg-primary/90 transition shadow-2xs cursor-pointer"
          >
            <Plus size={14} /> Add Lead
          </button>
        </div>
      </div>

      {/* Kanban Board Columns Container */}
      <div className="flex-1 min-h-0 overflow-x-auto overflow-y-hidden pb-3 custom-scrollbar">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="w-9 h-9 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="flex gap-4 h-full min-w-max pb-1 pl-1 pr-6">
            {STAGES.map((stage) => {
              const leads = leadsByStage[stage] || [];
              const isWon = stage === "Won";
              const isLost = stage === "Lost";
              const isOver = dragOverStage === stage;

              return (
                <div
                  key={stage}
                  onDragOver={(e) => handleDragOver(e, stage)}
                  onDragLeave={(e) => handleDragLeave(e, stage)}
                  onDrop={(e) => handleDrop(e, stage)}
                  className={`w-80 rounded-2xl flex flex-col max-h-full overflow-hidden shrink-0 shadow-2xs transition-all ${
                    isOver
                      ? "ring-2 ring-primary border-primary bg-primary/5"
                      : "bg-slate-100/80 border border-slate-200/90"
                  }`}
                >
                  {/* Column Header with Stage Metrics & Quick Add */}
                  <div className="px-3.5 py-3 border-b border-slate-200/70 bg-white/90 backdrop-blur-xs flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          isWon ? "bg-emerald-500" : isLost ? "bg-rose-500" : "bg-primary"
                        }`}
                      />
                      <span className="font-bold text-xs text-slate-800 tracking-tight">
                        {stage}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                        {leads.length}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenCreate(stage)}
                      className="p-1 text-slate-400 hover:text-primary hover:bg-slate-100 rounded-lg transition cursor-pointer"
                      title={`Add lead to ${stage}`}
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  {/* Cards List Drop Area */}
                  <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
                    {/* Visual Dropzone Indicator when dragging over */}
                    {isOver && (
                      <div className="p-3 rounded-xl border-2 border-dashed border-primary/50 bg-primary/10 text-center text-xs font-bold text-primary animate-pulse">
                        Drop deal here to update stage
                      </div>
                    )}

                    {leads.length === 0 && !isOver ? (
                      <div className="py-12 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl m-1">
                        No leads in {stage}
                      </div>
                    ) : (
                      leads.map((lead) => {
                        const contact =
                          typeof lead.LeadContact === "object" ? (lead.LeadContact as Contact) : null;
                        const company =
                          typeof lead.LeadCompany === "object" ? (lead.LeadCompany as Company) : null;
                        const stakeholderCount = Array.isArray(lead.AssociatedContacts)
                          ? lead.AssociatedContacts.length
                          : 0;
                        const isDragging = draggedLeadId === lead._id;

                        return (
                          <div
                            key={lead._id}
                            draggable={true}
                            onDragStart={(e) => handleDragStart(e, lead._id)}
                            onDragEnd={handleDragEnd}
                            className={`p-3.5 bg-white border rounded-xl shadow-2xs hover:shadow-md transition-all space-y-2.5 cursor-grab active:cursor-grabbing group ${
                              isDragging
                                ? "opacity-30 border-dashed border-primary scale-[0.98]"
                                : "border-slate-200/90 hover:border-primary/40"
                            }`}
                          >
                            {/* Card Top: Drag Handle, Title & Type */}
                            <div className="flex items-start justify-between gap-1.5">
                              <div className="flex items-start gap-1 min-w-0">
                                <GripVertical
                                  size={14}
                                  className="text-slate-300 group-hover:text-slate-500 shrink-0 mt-0.5"
                                />
                                <Link
                                  href={`/leads/${lead._id}`}
                                  className="font-bold text-xs text-slate-900 leading-snug hover:text-primary transition-colors flex items-center gap-1 group/title truncate"
                                  title="View full lead record"
                                >
                                  <span className="truncate">{lead.Title}</span>
                                  <Eye className="w-3 h-3 text-slate-400 opacity-0 group-hover/title:opacity-100 transition-opacity shrink-0" />
                                </Link>
                              </div>

                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                                  lead.LeadType === "InBound"
                                    ? "bg-purple-50 text-purple-700 border border-purple-200/60"
                                    : "bg-amber-50 text-amber-700 border border-amber-200/60"
                                }`}
                              >
                                {lead.LeadType}
                              </span>
                            </div>

                            {/* Company Information */}
                            {company && (
                              <div className="text-[11px] text-slate-700 font-semibold flex items-center gap-1.5 pl-4">
                                <Building2 className="w-3 h-3 text-primary shrink-0" />
                                <span className="truncate">{company.Name}</span>
                                {company.Country && (
                                  <span className="text-[10px] font-normal text-slate-400">
                                    ({company.Country})
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Description snippet */}
                            {lead.Description && (
                              <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed pl-4">
                                {lead.Description}
                              </p>
                            )}

                            {/* Contact & Stakeholders Footer */}
                            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600 pl-1">
                              {contact ? (
                                <div className="flex items-center gap-1.5 truncate max-w-[160px]">
                                  <User className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span className="font-medium truncate">{contact.name}</span>
                                </div>
                              ) : (
                                <span className="text-slate-400 text-[10px]">No primary contact</span>
                              )}

                              {stakeholderCount > 0 && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-full">
                                  <Users size={10} className="text-slate-400" />
                                  +{stakeholderCount}
                                </span>
                              )}
                            </div>

                            {/* Dedicated Stage Move Dropdown Row (Full width, zero truncation) */}
                            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider shrink-0">
                                Stage:
                              </span>
                              <select
                                value={lead.Stage}
                                onChange={(e) => handleStageChange(lead._id, e.target.value)}
                                className="flex-1 text-[11px] bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1 text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer transition"
                                title="Move deal stage"
                              >
                                {STAGES.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {/* Quick Activities & Action Toolbar Row */}
                            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-slate-400 px-0.5">
                              <Link
                                href={`/leads/${lead._id}`}
                                className="p-1 rounded-md text-slate-400 hover:text-primary hover:bg-slate-100 transition"
                                title="View Lead Details Page"
                              >
                                <Eye size={14} />
                              </Link>

                              <button
                                type="button"
                                onClick={() => setNotesTarget(lead)}
                                className="p-1 rounded-md text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                                title="Lead Notes"
                              >
                                <StickyNote size={14} />
                              </button>

                              <button
                                type="button"
                                onClick={() => openCallModal(lead)}
                                className="p-1 rounded-md text-slate-400 hover:text-purple-600 hover:bg-purple-50 transition cursor-pointer"
                                title="Log Call"
                              >
                                <PhoneCall size={14} />
                              </button>

                              <button
                                type="button"
                                onClick={() => openMeetingModal(lead)}
                                className="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                                title="Schedule Meeting"
                              >
                                <Video size={14} />
                              </button>

                              <button
                                type="button"
                                onClick={() => openTaskModal(lead)}
                                className="p-1 rounded-md text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition cursor-pointer"
                                title="Add Task"
                              >
                                <CheckSquare size={14} />
                              </button>

                              <button
                                type="button"
                                onClick={() => openProposalModal(lead)}
                                className="p-1 rounded-md text-slate-400 hover:text-amber-700 hover:bg-amber-50 transition cursor-pointer"
                                title="Create Proposal"
                              >
                                <FileCheck size={14} />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenEdit(lead)}
                                className="p-1 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
                                title="Edit Lead in Wizard"
                              >
                                <Pencil size={14} />
                              </button>

                              <button
                                type="button"
                                onClick={() => setDeleteConfirmLead(lead)}
                                className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                                title="Delete Lead"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── MODALS SECTION ────────────────────────────────────────────── */}

      {/* 1. Lead Creation / Edit Wizard Modal */}
      <LeadCreationWizardModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingLead={editingLead}
        initialStage={initialStageForCreate}
        onSuccess={() => {
          setIsModalOpen(false);
          void refetch();
        }}
      />

      {/* 2. Lead Notes Modal */}
      {notesTarget && (
        <EntityNotesModal
          isOpen={Boolean(notesTarget)}
          onClose={() => setNotesTarget(null)}
          entityType="leads"
          entityId={notesTarget._id}
          entityTitle={notesTarget.Title || (notesTarget as any).title || "Lead"}
        />
      )}

      {/* 3. Quick Task Modal */}
      {activeLeadForAction && (
        <UniversalModal
          isOpen={taskModalOpen}
          onClose={() => setTaskModalOpen(false)}
          size="lg"
          icon={<CheckSquare size={18} />}
          title="Add Task for Lead"
          subtitle={`Lead: ${activeLeadForAction.Title || activeLeadForAction.title}`}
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
                Create Task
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
                placeholder="e.g. Follow up on custom API specifications"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              />
            </UniversalModalField>

            <UniversalModalField label="Task Description">
              <textarea
                rows={3}
                value={taskForm.Description}
                onChange={(e) => setTaskForm({ ...taskForm, Description: e.target.value })}
                placeholder="Actionable instructions, deadlines, deliverables..."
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

            <UniversalModalField label="Assignee">
              <select
                value={taskForm.AssignedTo}
                onChange={(e) => setTaskForm({ ...taskForm, AssignedTo: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              >
                <option value="">Select Representative</option>
                {users.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
            </UniversalModalField>
          </form>
        </UniversalModal>
      )}

      {/* 4. Quick Call Modal */}
      {activeLeadForAction && (
        <UniversalModal
          isOpen={callModalOpen}
          onClose={() => setCallModalOpen(false)}
          size="lg"
          icon={<PhoneCall size={18} />}
          title="Log Call with Lead"
          subtitle={`Lead: ${activeLeadForAction.Title || activeLeadForAction.title}`}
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
                Save Call
              </button>
            </div>
          }
        >
          <form onSubmit={handleSaveCall} className="space-y-4">
            <UniversalModalField label="Call Subject" required>
              <input
                type="text"
                required
                value={callForm.Title}
                onChange={(e) => setCallForm({ ...callForm, Title: e.target.value })}
                placeholder="e.g. Discovery touchpoint on compliance scope"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              />
            </UniversalModalField>

            <UniversalModalField label="Call Discussion Notes">
              <textarea
                rows={3}
                value={callForm.Description}
                onChange={(e) => setCallForm({ ...callForm, Description: e.target.value })}
                placeholder="Key takeaway, feedback, next steps agreed..."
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
          </form>
        </UniversalModal>
      )}

      {/* 5. Quick Meeting Modal */}
      {activeLeadForAction && (
        <UniversalModal
          isOpen={meetingModalOpen}
          onClose={() => setMeetingModalOpen(false)}
          size="lg"
          icon={<Video size={18} />}
          title="Schedule Meeting with Lead"
          subtitle={`Lead: ${activeLeadForAction.Title || activeLeadForAction.title}`}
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
                Schedule Meeting
              </button>
            </div>
          }
        >
          <form onSubmit={handleSaveMeeting} className="space-y-4">
            <UniversalModalField label="Meeting Agenda / Subject" required>
              <input
                type="text"
                required
                value={meetingForm.Title}
                onChange={(e) => setMeetingForm({ ...meetingForm, Title: e.target.value })}
                placeholder="e.g. Solution architecture deep-dive"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              />
            </UniversalModalField>

            <UniversalModalField label="Agenda and Conference Details">
              <textarea
                rows={3}
                value={meetingForm.Description}
                onChange={(e) => setMeetingForm({ ...meetingForm, Description: e.target.value })}
                placeholder="Google Meet / Zoom link, agenda items..."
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

              <UniversalModalField label="Date & Time">
                <input
                  type="datetime-local"
                  value={meetingForm.DateTime}
                  onChange={(e) => setMeetingForm({ ...meetingForm, DateTime: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
                />
              </UniversalModalField>
            </UniversalModalGrid>
          </form>
        </UniversalModal>
      )}

      {/* 6. Quick Proposal Modal */}
      {activeLeadForAction && (
        <UniversalModal
          isOpen={proposalModalOpen}
          onClose={() => setProposalModalOpen(false)}
          size="lg"
          icon={<FileCheck size={18} />}
          title="Create Commercial Proposal"
          subtitle={`Lead: ${activeLeadForAction.Title || activeLeadForAction.title}`}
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
                Generate Proposal
              </button>
            </div>
          }
        >
          <form onSubmit={handleSaveProposal} className="space-y-4">
            <UniversalModalGrid cols={2}>
              <UniversalModalField label="Contract Value" required>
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
                  {["USD", "INR", "EUR", "GBP", "AED", "SGD", "CAD", "AUD"].map((c) => (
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

              <UniversalModalField label="Status">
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
                placeholder="Payment terms, valid period..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-primary focus:outline-hidden"
              />
            </UniversalModalField>
          </form>
        </UniversalModal>
      )}

      {/* 7. Delete Confirmation Dialog */}
      {deleteConfirmLead && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-2xs">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-bold text-slate-900 text-sm">Delete Lead?</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Are you sure you want to delete{" "}
              <strong className="text-slate-700">
                {deleteConfirmLead.Title || (deleteConfirmLead as any).title}
              </strong>
              ? This record will be soft-deleted.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmLead(null)}
                className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteLead}
                className="px-3.5 py-1.5 text-xs font-bold rounded-xl bg-rose-600 text-white hover:bg-rose-700 transition cursor-pointer"
              >
                Delete Deal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
