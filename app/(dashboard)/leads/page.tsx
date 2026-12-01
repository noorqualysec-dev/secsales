"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Database,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Mail,
  Phone,
  Briefcase,
  Building2,
  Kanban,
  User,
  Users,
  Filter,
  Eye,
  StickyNote,
} from "lucide-react";
import { useLeads, useCreateLead, useUpdateLead, useDeleteLead } from "@/app/hooks/useLeads";
import { useContactsList } from "@/app/hooks/useContacts";
import { Button, Badge } from "@/app/components/ui";
import { LeadCreationWizardModal } from "@/app/components/leads/LeadCreationWizardModal";
import { EntityNotesModal } from "@/app/components/notes/EntityNotesModal";
import type { Lead, Contact, Company, LeadType } from "@/app/types";

const STAGE_OPTIONS = [
  "New",
  "Discovery Call Scheduled",
  "Requirement Gathering",
  "Proposal Sent",
  "Negotiation",
  "Won",
  "Lost",
];

const DISCOVERY_SOURCES = [
  "Website",
  "LinkedIn",
  "Referral",
  "Cold Email",
  "Inbound Inquiry",
  "Event / Conference",
  "Partnership",
  "Other",
];

interface LeadFormData {
  Title: string;
  Description: string;
  DsicoverySource: string;
  LeadType: LeadType;
  Stage: string;
  LeadContact: string;
}

const emptyLeadForm: LeadFormData = {
  Title: "",
  Description: "",
  DsicoverySource: "Website",
  LeadType: "InBound",
  Stage: "New",
  LeadContact: "",
};

export default function LeadsPage() {
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [formData, setFormData] = useState<LeadFormData>(emptyLeadForm);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [notesTarget, setNotesTarget] = useState<Lead | null>(null);

  const { data: leadsData, isLoading } = useLeads({
    stage: stageFilter || undefined,
    leadType: typeFilter || undefined,
    search: search || undefined,
  });
  const { data: contactsData } = useContactsList();
  const createMutation = useCreateLead();
  const updateMutation = useUpdateLead();
  const deleteMutation = useDeleteLead();

  const leads = leadsData?.data || [];
  const contacts = contactsData?.data || [];

  const handleOpenCreate = () => {
    setEditingLead(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (lead: Lead) => {
    setEditingLead(lead);
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    await deleteMutation.mutateAsync(id);
    setDeleteConfirmId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">All Leads</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Pipeline leads with associated contacts, discovery sources, and stages.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link href="/kanban">
            <Button variant="outline" size="sm" className="gap-1.5">
              <Kanban className="w-4 h-4 text-slate-500" />
              Kanban Board
            </Button>
          </Link>
          <Button variant="primary" size="sm" onClick={handleOpenCreate} className="gap-1.5">
            <Plus className="w-4 h-4" />
            Add Lead
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search leads by title, description, or source..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-primary/20 text-slate-700 font-medium"
          >
            <option value="">All Stages</option>
            {STAGE_OPTIONS.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-primary/20 text-slate-700 font-medium"
          >
            <option value="">All Types</option>
            <option value="InBound">InBound</option>
            <option value="OutBound">OutBound</option>
          </select>
        </div>
      </div>

      {/* Leads Table */}
      {isLoading ? (
        <div className="flex justify-center items-center py-16">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : leads.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
          <Database className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-semibold text-slate-800">No leads found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {search || stageFilter || typeFilter
              ? "No leads match your current search and filter criteria."
              : "Capture your first lead to start tracking your sales pipeline."}
          </p>
          {!search && !stageFilter && !typeFilter && (
            <Button variant="outline" size="sm" onClick={handleOpenCreate} className="gap-1.5 mt-2">
              <Plus className="w-4 h-4" /> Add Lead
            </Button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/70 border-b border-slate-100 text-slate-500 text-xs uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3 px-4">Title & Details</th>
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Primary Contact</th>
                  <th className="py-3 px-4">Stakeholders</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4">Discovery Source</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leads.map((lead) => {
                  const contact = typeof lead.LeadContact === "object" ? (lead.LeadContact as Contact) : null;
                  const company = typeof lead.LeadCompany === "object" ? (lead.LeadCompany as Company) : null;
                  const stakeholderCount = Array.isArray(lead.AssociatedContacts) ? lead.AssociatedContacts.length : 0;

                  return (
                    <tr key={lead._id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 px-4">
                        <Link
                          href={`/leads/${lead._id}`}
                          className="font-bold text-slate-800 hover:text-primary transition-colors inline-flex items-center gap-1.5 group"
                        >
                          <span>{lead.Title}</span>
                          <Eye className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </Link>
                        {lead.Description && (
                          <div className="text-xs text-slate-500 max-w-xs truncate mt-0.5">
                            {lead.Description}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {company ? (
                          <div>
                            <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                              <Building2 className="w-3.5 h-3.5 text-slate-400" />
                              {company.Name}
                            </span>
                            {company.Country && (
                              <span className="text-[10px] text-slate-400 block ml-5">
                                {company.Country} {company.Industry ? `• ${company.Industry}` : ""}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {contact ? (
                          <div>
                            <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                              <User className="w-3.5 h-3.5 text-slate-400" />
                              {contact.name}
                            </span>
                            {contact.Designation && (
                              <span className="text-[10px] text-slate-500 block ml-5 truncate">
                                {contact.Designation}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">No contact linked</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {stakeholderCount > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold border border-slate-200">
                            <Users className="w-3 h-3 text-slate-400" />
                            {stakeholderCount} contact{stakeholderCount > 1 ? "s" : ""}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-md font-semibold ${
                            lead.LeadType === "InBound"
                              ? "bg-blue-50 text-blue-700 border border-blue-200/60"
                              : "bg-purple-50 text-purple-700 border border-purple-200/60"
                          }`}
                        >
                          {lead.LeadType}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-xs px-2.5 py-0.5 rounded-md font-semibold bg-slate-100 text-slate-700">
                          {lead.Stage}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 font-medium">
                        {lead.DsicoverySource || "—"}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/leads/${lead._id}`}
                            className="p-1.5 text-slate-500 hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                            title="View Lead Details"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setNotesTarget(lead)}
                            className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                            title="Attach or View Lead Notes"
                          >
                            <StickyNote className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(lead)}
                            className="p-1.5 text-slate-400 hover:text-primary hover:bg-slate-100 rounded-lg transition-colors"
                            title="Edit Lead Record"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirmId(lead._id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Delete Lead"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4-Step Lead Creation / Edit Workflow Wizard */}
      <LeadCreationWizardModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        editingLead={editingLead}
      />

      {/* Lead Notes Modal */}
      {notesTarget && (
        <EntityNotesModal
          isOpen={Boolean(notesTarget)}
          onClose={() => setNotesTarget(null)}
          entityType="leads"
          entityId={notesTarget._id}
          entityTitle={notesTarget.Title || (notesTarget as any).title || "Lead"}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-2xs">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-semibold text-slate-900">Delete Lead?</h3>
            <p className="text-xs text-slate-500">
              Are you sure you want to delete this lead? This will soft-delete the record according to audit log policy.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setDeleteConfirmId(null)}>
                Cancel
              </Button>
              <Button variant="danger" size="sm" onClick={() => handleDelete(deleteConfirmId)}>
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
