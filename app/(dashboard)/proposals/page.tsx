"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  FileCheck,
  Plus,
  Search,
  Pencil,
  Trash2,
  DollarSign,
  X,
  FileText,
  Building2,
  CheckCircle2,
  StickyNote,
} from "lucide-react";
import {
  useProposals,
  useCreateProposal,
  useUpdateProposal,
  useDeleteProposal,
} from "@/app/hooks/useProposals";
import { useLeads } from "@/app/hooks/useLeads";
import { Button, Badge } from "@/app/components/ui";
import {
  UniversalModal,
  UniversalModalGrid,
  UniversalModalField,
} from "@/app/core/modal/UniversalModal";
import { EntityNotesModal } from "@/app/components/notes/EntityNotesModal";
import type { Proposal, ProposalScope, ProposalStatus, Lead } from "@/app/types";

const CURRENCIES = ["USD", "INR", "EUR", "GBP", "AED", "SGD", "CAD", "AUD"];

interface ProposalFormData {
  Value: number;
  Curency: string;
  Scope: ProposalScope;
  "Terms&Conditions": string;
  Status: ProposalStatus;
  AssociatedLeads: string;
}

const emptyProposalForm: ProposalFormData = {
  Value: 0,
  Curency: "USD",
  Scope: "Open",
  "Terms&Conditions": "",
  Status: "Active",
  AssociatedLeads: "",
};

export default function ProposalsPage() {
  const [search, setSearch] = useState("");
  const [scopeFilter, setScopeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProposal, setEditingProposal] = useState<Proposal | null>(null);
  const [formData, setFormData] = useState<ProposalFormData>(emptyProposalForm);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [notesTarget, setNotesTarget] = useState<Proposal | null>(null);

  const { data: proposalsData, isLoading } = useProposals({
    scope: scopeFilter || undefined,
    status: statusFilter || undefined,
  });
  const { data: leadsData } = useLeads();
  const createMutation = useCreateProposal();
  const updateMutation = useUpdateProposal();
  const deleteMutation = useDeleteProposal();

  const proposals = proposalsData?.data || [];
  const leads = leadsData?.data || [];

  const handleOpenCreate = () => {
    setEditingProposal(null);
    setFormData(emptyProposalForm);
    setModalOpen(true);
  };

  const handleOpenEdit = (prop: Proposal) => {
    setEditingProposal(prop);
    const leadId =
      typeof prop.AssociatedLeads === "object" && prop.AssociatedLeads
        ? (prop.AssociatedLeads as Lead)._id
        : String(prop.AssociatedLeads || prop.lead || "");

    setFormData({
      Value: prop.Value ?? prop.value ?? 0,
      Curency: prop.Curency || prop.currency || "USD",
      Scope: (prop.Scope || prop.scope || "Open") as ProposalScope,
      "Terms&Conditions": prop["Terms&Conditions"] || prop.TermsAndConditions || prop.termsAndConditions || "",
      Status: (prop.Status || prop.status || "Active") as ProposalStatus,
      AssociatedLeads: leadId,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingProposal) {
      await updateMutation.mutateAsync({
        id: editingProposal._id,
        data: formData as any,
      });
    } else {
      await createMutation.mutateAsync(formData as any);
    }
    setModalOpen(false);
  };

  const handleDelete = async (id: string) => {
    await deleteMutation.mutateAsync(id);
    setDeleteConfirmId(null);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Commercial Proposals</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Track deal value, currency, scope outcomes (Open, Won, Lost), and terms.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={handleOpenCreate} className="gap-1.5 self-start sm:self-auto">
          <Plus className="w-4 h-4" />
          Create Proposal
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="flex items-center gap-2.5">
          <select
            value={scopeFilter}
            onChange={(e) => setScopeFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-primary/20 text-slate-700 font-medium"
          >
            <option value="">All Scopes</option>
            <option value="Open">Open</option>
            <option value="Won">Won</option>
            <option value="Lost">Lost</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-primary/20 text-slate-700 font-medium"
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Negotiated">Negotiated</option>
          </select>
        </div>
      </div>

      {/* Proposals Table */}
      {isLoading ? (
        <div className="flex justify-center items-center py-16">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : proposals.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
          <FileCheck className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-semibold text-slate-800">No proposals found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {scopeFilter || statusFilter
              ? "No proposals match your selected filter."
              : "Create commercial proposals with value, currency, and terms for your leads."}
          </p>
          {!scopeFilter && !statusFilter && (
            <Button variant="outline" size="sm" onClick={handleOpenCreate} className="gap-1.5 mt-2">
              <Plus className="w-4 h-4" /> Create Proposal
            </Button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/70 border-b border-slate-100 text-slate-500 text-xs uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3 px-4">Deal Value</th>
                  <th className="py-3 px-4">Scope</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Associated Lead</th>
                  <th className="py-3 px-4">Terms & Conditions</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {proposals.map((prop) => {
                  const lead = typeof prop.AssociatedLeads === "object" ? prop.AssociatedLeads : null;
                  const value = prop.Value ?? prop.value ?? 0;
                  const currency = prop.Curency || prop.currency || "USD";
                  const scope = prop.Scope || prop.scope || "Open";
                  const status = prop.Status || prop.status || "Active";
                  const terms = prop["Terms&Conditions"] || prop.TermsAndConditions || prop.termsAndConditions || "";

                  return (
                    <tr key={prop._id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 text-base">
                          {currency} {Number(value).toLocaleString()}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-md font-semibold ${
                            scope === "Won"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60"
                              : scope === "Lost"
                              ? "bg-rose-50 text-rose-700 border border-rose-200/60"
                              : "bg-blue-50 text-blue-700 border border-blue-200/60"
                          }`}
                        >
                          {scope}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-md font-semibold ${
                            status === "Negotiated"
                              ? "bg-amber-50 text-amber-700 border border-amber-200/60"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {lead ? (
                          <Link
                            href={`/leads/${lead._id}`}
                            className="text-xs group block max-w-xs"
                            title="View Lead Details"
                          >
                            <span className="font-semibold text-slate-800 group-hover:text-primary transition-colors block truncate">
                              {lead.Title || lead.title}
                            </span>
                            <span className="text-slate-400 block">{lead.Stage}</span>
                          </Link>
                        ) : (
                          <span className="text-xs text-slate-400">Unlinked</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 max-w-xs truncate">
                        {terms || "—"}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setNotesTarget(prop)}
                            className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-md transition-colors cursor-pointer"
                            title="Attach or View Proposal Notes"
                          >
                            <StickyNote className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(prop)}
                            className="p-1.5 text-slate-400 hover:text-primary hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                            title="Edit Proposal"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirmId(prop._id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                            title="Delete Proposal"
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

      {/* Create / Edit Modal */}
      <UniversalModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        size="xl"
        icon={<FileCheck size={18} />}
        title={editingProposal ? "Edit Commercial Proposal" : "New Commercial Proposal"}
        subtitle="Specify proposal contract value, currency, scope, status, and terms & conditions."
        footer={
          <>
            <button
              type="button"
              disabled={createMutation.isPending || updateMutation.isPending}
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition shadow-2xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="proposal-modal-form"
              disabled={createMutation.isPending || updateMutation.isPending || formData.Value <= 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-6 py-2.5 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-50 transition shadow-md shadow-primary/20 cursor-pointer"
            >
              {createMutation.isPending || updateMutation.isPending
                ? "Saving..."
                : editingProposal
                ? "Save Changes"
                : "Create Proposal"}
            </button>
          </>
        }
      >
        <form id="proposal-modal-form" onSubmit={handleSubmit} className="space-y-4">
          <UniversalModalGrid cols={2} gap="gap-5">
            {/* Value */}
            <UniversalModalField label="Proposal Value" required colSpan={1}>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  placeholder="10000"
                  value={formData.Value || ""}
                  onChange={(e) => setFormData({ ...formData, Value: parseFloat(e.target.value) || 0 })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-4 pr-16 py-2.5 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-extrabold text-slate-400">
                  {formData.Curency}
                </span>
              </div>
            </UniversalModalField>

            {/* Currency */}
            <UniversalModalField label="Currency" required colSpan={1}>
              <select
                value={formData.Curency}
                onChange={(e) => setFormData({ ...formData, Curency: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </UniversalModalField>

            {/* Scope */}
            <UniversalModalField label="Proposal Scope" required colSpan={1}>
              <select
                value={formData.Scope}
                onChange={(e) => setFormData({ ...formData, Scope: e.target.value as ProposalScope })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              >
                <option value="Open">Open</option>
                <option value="Won">Won</option>
                <option value="Lost">Lost</option>
              </select>
            </UniversalModalField>

            {/* Status */}
            <UniversalModalField label="Negotiation Status" required colSpan={1}>
              <select
                value={formData.Status}
                onChange={(e) => setFormData({ ...formData, Status: e.target.value as ProposalStatus })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              >
                <option value="Active">Active</option>
                <option value="Negotiated">Negotiated</option>
              </select>
            </UniversalModalField>

            {/* Associated Lead */}
            <UniversalModalField label="Associated Lead" caption="Link deal to pipeline" colSpan="full">
              <select
                value={formData.AssociatedLeads}
                onChange={(e) => setFormData({ ...formData, AssociatedLeads: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              >
                <option value="">Select associated lead...</option>
                {leads.map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.Title} ({l.Stage})
                  </option>
                ))}
              </select>
            </UniversalModalField>

            {/* Terms and Conditions */}
            <UniversalModalField label="Terms & Conditions" colSpan="full">
              <textarea
                rows={4}
                placeholder="Commercial terms, payment milestones, scope deliverables, SLA guarantees..."
                value={formData["Terms&Conditions"]}
                onChange={(e) => setFormData({ ...formData, "Terms&Conditions": e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none resize-none"
              />
            </UniversalModalField>
          </UniversalModalGrid>
        </form>
      </UniversalModal>

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-2xs">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-semibold text-slate-900">Delete Proposal?</h3>
            <p className="text-xs text-slate-500">
              Are you sure you want to delete this proposal? The record will be soft-deleted.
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
      {/* Proposal Notes Modal */}
      {notesTarget && (
        <EntityNotesModal
          isOpen={Boolean(notesTarget)}
          onClose={() => setNotesTarget(null)}
          entityType="proposal"
          entityId={notesTarget._id}
          entityTitle={`Proposal ${notesTarget.Curency || "USD"} ${Number(notesTarget.Value || 0).toLocaleString()}`}
        />
      )}
    </div>
  );
}
