"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  PhoneCall,
  Video,
  Plus,
  Search,
  Calendar,
  Clock,
  User,
  Trash2,
  Edit2,
  StickyNote,
  AlertCircle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  PhoneForwarded,
} from "lucide-react";
import {
  useCalls,
  useCreateCall,
  useUpdateCall,
  useDeleteCall,
  useMeetings,
  useCreateMeeting,
  useUpdateMeeting,
  useDeleteMeeting,
} from "@/app/hooks/useProductivity";
import { useActiveUsers } from "@/app/hooks/useAdmin";
import { useLeads } from "@/app/hooks/useLeads";
import {
  UniversalModal,
  UniversalModalGrid,
  UniversalModalField,
} from "@/app/core/modal/UniversalModal";
import { EntityNotesModal } from "@/app/components/notes/EntityNotesModal";
import type { Call, Meeting, Lead, User as UserType } from "@/app/types";

export default function ActivitiesPage() {
  const [activeTab, setActiveTab] = useState<"calls" | "meetings">("calls");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Data fetching
  const { data: callsData, isLoading: callsLoading } = useCalls({
    status: statusFilter !== "all" ? statusFilter : undefined,
  });
  const { data: meetingsData, isLoading: meetingsLoading } = useMeetings({
    status: statusFilter !== "all" ? statusFilter : undefined,
  });

  const { data: usersData } = useActiveUsers();
  const { data: leadsData } = useLeads();

  const users: UserType[] = usersData?.data ?? [];
  const leads: Lead[] = leadsData?.data ?? [];

  const rawCalls: Call[] = callsData?.data ?? [];
  const rawMeetings: Meeting[] = meetingsData?.data ?? [];

  // Filter by search
  const calls = useMemo(() => {
    if (!search.trim()) return rawCalls;
    const q = search.trim().toLowerCase();
    return rawCalls.filter((c) =>
      (c.Title || c.title || "").toLowerCase().includes(q) ||
      (c.Description || c.description || "").toLowerCase().includes(q)
    );
  }, [rawCalls, search]);

  const meetings = useMemo(() => {
    if (!search.trim()) return rawMeetings;
    const q = search.trim().toLowerCase();
    return rawMeetings.filter((m) =>
      (m.Title || m.title || "").toLowerCase().includes(q) ||
      (m.Description || m.description || "").toLowerCase().includes(q)
    );
  }, [rawMeetings, search]);

  // Mutations
  const createCall = useCreateCall();
  const updateCall = useUpdateCall();
  const deleteCall = useDeleteCall();

  const createMeeting = useCreateMeeting();
  const updateMeeting = useUpdateMeeting();
  const deleteMeeting = useDeleteMeeting();

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<{ type: "calls" | "meetings"; item: any } | null>(null);
  const [notesTarget, setNotesTarget] = useState<{ type: "calls" | "meetings"; item: any } | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    Title: "",
    Description: "",
    AssignedTo: "",
    AssociatedLeads: "",
    Status: "Scheduled",
    DateTime: "",
  });
  const [formError, setFormError] = useState("");

  const openCreateModal = () => {
    setEditingItem(null);
    const now = new Date();
    now.setHours(now.getHours() + 1, 0, 0, 0);
    setFormData({
      Title: "",
      Description: "",
      AssignedTo: users[0]?._id || "",
      AssociatedLeads: "",
      Status: "Scheduled",
      DateTime: now.toISOString().slice(0, 16),
    });
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (item: any, type: "calls" | "meetings") => {
    setEditingItem({ type, item });
    const assignedId = typeof item.AssignedTo === "object" ? item.AssignedTo?._id : item.AssignedTo;
    const leadId = typeof item.AssociatedLeads === "object" ? item.AssociatedLeads?._id : item.AssociatedLeads;
    const dateVal = item.DateTime || item.dateTime;

    setFormData({
      Title: item.Title || item.title || "",
      Description: item.Description || item.description || "",
      AssignedTo: assignedId || "",
      AssociatedLeads: leadId || "",
      Status: item.Status || item.status || "Scheduled",
      DateTime: dateVal ? new Date(dateVal).toISOString().slice(0, 16) : "",
    });
    setFormError("");
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.Title.trim()) {
      setFormError("Title is required");
      return;
    }
    setFormError("");

    const payload = {
      Title: formData.Title.trim(),
      Description: formData.Description.trim(),
      AssignedTo: formData.AssignedTo || undefined,
      AssociatedLeads: formData.AssociatedLeads || undefined,
      Status: formData.Status as any,
      DateTime: formData.DateTime ? new Date(formData.DateTime).toISOString() : new Date().toISOString(),
    };

    try {
      if (activeTab === "calls") {
        if (editingItem?.type === "calls") {
          await updateCall.mutateAsync({ id: editingItem.item._id, data: payload });
        } else {
          await createCall.mutateAsync(payload);
        }
      } else {
        if (editingItem?.type === "meetings") {
          await updateMeeting.mutateAsync({ id: editingItem.item._id, data: payload });
        } else {
          await createMeeting.mutateAsync(payload);
        }
      }
      setIsModalOpen(false);
    } catch (err: any) {
      setFormError(err?.response?.data?.message || `Failed to save ${activeTab === "calls" ? "call" : "meeting"}`);
    }
  };

  const handleDelete = async (item: any, type: "calls" | "meetings") => {
    const label = type === "calls" ? "Call" : "Meeting";
    if (!window.confirm(`Delete ${label} "${item.Title || item.title}"?`)) return;
    try {
      if (type === "calls") {
        await deleteCall.mutateAsync(item._id);
      } else {
        await deleteMeeting.mutateAsync(item._id);
      }
    } catch (err: any) {
      alert(err?.response?.data?.message || `Failed to delete ${label}`);
    }
  };

  const handleStatusChange = async (item: any, newStatus: string, type: "calls" | "meetings") => {
    try {
      if (type === "calls") {
        await updateCall.mutateAsync({ id: item._id, data: { Status: newStatus as any } });
      } else {
        await updateMeeting.mutateAsync({ id: item._id, data: { Status: newStatus as any } });
      }
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to update status");
    }
  };

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case "Completed":
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200"><CheckCircle2 size={11} /> Completed</span>;
      case "Scheduled":
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200"><Clock size={11} /> Scheduled</span>;
      case "Missed":
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200"><HelpCircle size={11} /> Missed</span>;
      case "Cancelled":
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200"><XCircle size={11} /> Cancelled</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600">{status}</span>;
    }
  };

  const currentLoading = activeTab === "calls" ? callsLoading : meetingsLoading;
  const currentItems = activeTab === "calls" ? calls : meetings;

  return (
    <div className="space-y-5 animate-fade-in pb-12">
      {/* Top Banner */}
      <header className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            {activeTab === "calls" ? <PhoneCall size={20} /> : <Video size={20} />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                Customer Engagements & Touchpoints
              </span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Activities · {activeTab === "calls" ? "Phone Calls" : "Meetings & Demos"}
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Track customer call logs, scheduled video meetings, and follow-ups.
            </p>
          </div>
        </div>

        <div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-primary text-white hover:bg-primary-hover transition-colors shadow-2xs cursor-pointer"
          >
            <Plus size={15} /> {activeTab === "calls" ? "Log Call" : "Schedule Meeting"}
          </button>
        </div>
      </header>

      {/* View Switcher Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 bg-white p-2 px-3 rounded-xl shadow-2xs">
        <button
          type="button"
          onClick={() => {
            setActiveTab("calls");
            setStatusFilter("all");
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            activeTab === "calls"
              ? "bg-primary text-white shadow-2xs"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          <PhoneCall size={14} /> Calls ({rawCalls.length})
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("meetings");
            setStatusFilter("all");
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            activeTab === "meetings"
              ? "bg-primary text-white shadow-2xs"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          <Video size={14} /> Meetings ({rawMeetings.length})
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
        {/* Search */}
        <div className="md:col-span-8 relative">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder={`Search ${activeTab} by title or description...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-slate-900 placeholder:text-slate-400"
          />
        </div>

        {/* Status Filter */}
        <div className="md:col-span-4">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label={`Filter ${activeTab} by status`}
            className="w-full py-2 px-3 text-xs rounded-lg border border-slate-200 bg-white font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary"
          >
            <option value="all">All Statuses</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Completed">Completed</option>
            {activeTab === "calls" && <option value="Missed">Missed</option>}
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {currentLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-slate-500 font-medium">Loading {activeTab}...</p>
          </div>
        ) : currentItems.length === 0 ? (
          <div className="p-12 text-center">
            {activeTab === "calls" ? (
              <PhoneCall size={32} className="mx-auto text-slate-300 mb-2" />
            ) : (
              <Video size={32} className="mx-auto text-slate-300 mb-2" />
            )}
            <h3 className="text-sm font-semibold text-slate-900">
              No {activeTab === "calls" ? "Calls" : "Meetings"} Recorded
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
              No items match your filter. Log a new {activeTab === "calls" ? "call" : "meeting"} to start tracking.
            </p>
            <button
              onClick={openCreateModal}
              className="mt-3.5 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-primary text-white hover:bg-primary-hover shadow-2xs cursor-pointer"
            >
              <Plus size={13} /> {activeTab === "calls" ? "Log Call" : "Schedule Meeting"}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Subject & Details</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Assigned To</th>
                  <th className="py-3 px-4">Associated Lead</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {currentItems.map((item: any) => {
                  const assigned = typeof item.AssignedTo === "object" ? item.AssignedTo : users.find((u) => u._id === item.AssignedTo);
                  const lead = typeof item.AssociatedLeads === "object" ? item.AssociatedLeads : leads.find((l) => l._id === item.AssociatedLeads);
                  const currentStatus = item.Status || item.status || "Scheduled";
                  const dateVal = item.DateTime || item.dateTime;

                  return (
                    <tr key={item._id} className="hover:bg-slate-50/70 transition-colors group">
                      {/* Title & Description */}
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-semibold text-slate-900 text-xs">
                          {item.Title || item.title}
                        </div>
                        {(item.Description || item.description) && (
                          <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                            {item.Description || item.description}
                          </p>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="relative inline-block">
                          <select
                            value={currentStatus}
                            onChange={(e) => handleStatusChange(item, e.target.value, activeTab)}
                            aria-label={`Change ${activeTab === "calls" ? "call" : "meeting"} status`}
                            className="bg-transparent text-xs font-semibold rounded px-2 py-0.5 border border-slate-200 hover:border-slate-300 focus:outline-hidden cursor-pointer"
                          >
                            <option value="Scheduled">Scheduled</option>
                            <option value="Completed">Completed</option>
                            {activeTab === "calls" && <option value="Missed">Missed</option>}
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </div>
                      </td>

                      {/* Assigned To */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {assigned ? (
                          <div className="flex items-center gap-1.5">
                            <div className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-[10px]">
                              {assigned.name?.charAt(0).toUpperCase()}
                            </div>
                            <span className="font-medium text-slate-800">{assigned.name}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Unassigned</span>
                        )}
                      </td>

                      {/* Associated Lead */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {lead ? (
                          <Link
                            href={`/leads/${lead._id}`}
                            className="font-medium text-primary hover:underline bg-primary/5 hover:bg-primary/10 px-2 py-0.5 rounded border border-primary/20 transition-colors inline-block"
                            title="View Lead Details"
                          >
                            {lead.Title || lead.title}
                          </Link>
                        ) : (
                          <span className="text-slate-400 italic">None</span>
                        )}
                      </td>

                      {/* DateTime */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {dateVal ? (
                          <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                            <Clock size={12} className="text-slate-400" />
                            <span>
                              {new Date(dateVal).toLocaleString(undefined, {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Not set</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setNotesTarget({ type: activeTab, item })}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                          title="Attach or View Notes"
                        >
                          <StickyNote size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item, activeTab)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                          title={`Edit ${activeTab === "calls" ? "Call" : "Meeting"}`}
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item, activeTab)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title={`Delete ${activeTab === "calls" ? "Call" : "Meeting"}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <UniversalModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        size="xl"
        icon={activeTab === "calls" ? <PhoneCall size={18} /> : <Video size={18} />}
        title={editingItem ? `Edit ${activeTab === "calls" ? "Call" : "Meeting"}` : `Log New ${activeTab === "calls" ? "Call" : "Meeting"}`}
        subtitle={`Enter touchpoint details and timeline for this ${activeTab === "calls" ? "call" : "meeting"}.`}
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition shadow-2xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="activity-modal-form"
              disabled={createCall.isPending || updateCall.isPending || createMeeting.isPending || updateMeeting.isPending || !formData.Title.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-6 py-2.5 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-50 transition shadow-md shadow-primary/20 cursor-pointer"
            >
              {editingItem ? "Update" : "Save"}
            </button>
          </>
        }
      >
        <form id="activity-modal-form" onSubmit={handleSubmit} className="space-y-4">
          <UniversalModalGrid cols={2} gap="gap-4">
            {/* Title */}
            <UniversalModalField label="Subject / Title" required colSpan="full">
              <input
                required
                type="text"
                value={formData.Title}
                onChange={(e) => setFormData({ ...formData, Title: e.target.value })}
                placeholder={activeTab === "calls" ? "e.g., Intro discovery call with CTO" : "e.g., Solution Architecture Demo"}
                className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />
            </UniversalModalField>

            {/* Description */}
            <UniversalModalField label="Notes / Agenda" colSpan="full">
              <textarea
                rows={3}
                value={formData.Description}
                onChange={(e) => setFormData({ ...formData, Description: e.target.value })}
                placeholder="Key talking points, client feedback, or next steps discussed..."
                className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none resize-none"
              />
            </UniversalModalField>

            {/* Assigned To */}
            <UniversalModalField label="Host / Assigned Member" colSpan={1}>
              <select
                value={formData.AssignedTo}
                onChange={(e) => setFormData({ ...formData, AssignedTo: e.target.value })}
                className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </UniversalModalField>

            {/* Associated Lead */}
            <UniversalModalField label="Associated Lead" colSpan={1}>
              <select
                value={formData.AssociatedLeads}
                onChange={(e) => setFormData({ ...formData, AssociatedLeads: e.target.value })}
                className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              >
                <option value="">None</option>
                {leads.map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.Title || l.title}
                  </option>
                ))}
              </select>
            </UniversalModalField>

            {/* Status */}
            <UniversalModalField label="Status" required colSpan={1}>
              <select
                value={formData.Status}
                onChange={(e) => setFormData({ ...formData, Status: e.target.value })}
                className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              >
                <option value="Scheduled">Scheduled</option>
                <option value="Completed">Completed</option>
                {activeTab === "calls" && <option value="Missed">Missed</option>}
                <option value="Cancelled">Cancelled</option>
              </select>
            </UniversalModalField>

            {/* Date & Time */}
            <UniversalModalField label="Scheduled Date & Time" required colSpan={1}>
              <input
                required
                type="datetime-local"
                value={formData.DateTime}
                onChange={(e) => setFormData({ ...formData, DateTime: e.target.value })}
                className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />
            </UniversalModalField>

            {/* Form Error */}
            {formError && (
              <div className="col-span-full p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle size={14} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}
          </UniversalModalGrid>
        </form>
      </UniversalModal>

      {/* Notes Attachment Modal */}
      {notesTarget && (
        <EntityNotesModal
          isOpen={Boolean(notesTarget)}
          onClose={() => setNotesTarget(null)}
          entityType={notesTarget.type}
          entityId={notesTarget.item._id}
          entityTitle={notesTarget.item.Title || notesTarget.item.title || notesTarget.type}
        />
      )}
    </div>
  );
}
